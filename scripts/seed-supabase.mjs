/**
 * Seeds Supabase with default admin/reception users and starter catalog.
 * Usage:
 *   node --env-file=.env.local scripts/seed-supabase.mjs
 */
import { createClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const sb = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function ensureUser(username, password, role, displayName, doctorId = null) {
  const { data: existing } = await sb
    .from("app_users")
    .select("id")
    .eq("username", username)
    .maybeSingle();
  if (existing) {
    console.log(`User ${username} already exists`);
    return;
  }
  const password_hash = await bcrypt.hash(password, 10);
  const { error } = await sb.from("app_users").insert({
    username,
    password_hash,
    role,
    display_name: displayName,
    doctor_id: doctorId,
  });
  if (error) throw error;
  console.log(`Created ${role} user: ${username}`);
}

async function main() {
  await ensureUser("admin", "admin123", "admin", "Clinic Admin");
  await ensureUser("reception", "reception123", "reception", "Front Desk");

  // Procedures are imported category-wise from the Admin rate list PDF — not seeded here.

  const { count: pCount } = await sb
    .from("products")
    .select("*", { count: "exact", head: true });
  if (!pCount) {
    const { error } = await sb.from("products").insert([
      { name: "Vitamin C Serum", quantity: 24, buy_price: 1200, sell_price: 2500 },
      { name: "SPF 50 Sunscreen", quantity: 8, buy_price: 800, sell_price: 1800 },
      { name: "Hydrating Face Mask", quantity: 3, buy_price: 400, sell_price: 950 },
      { name: "Lip Care Kit", quantity: 15, buy_price: 600, sell_price: 1400 },
    ]);
    if (error) throw error;
    console.log("Seeded products");
  }

  console.log("Done. Change default passwords after first login.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
