"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import type { UserRole } from "@/lib/db/types";
import { clearSession, setSession } from "./session";

const DASHBOARD: Record<UserRole, string> = {
  admin: "/admin",
  reception: "/reception",
  doctor: "/doctor",
};

export async function loginAction(
  role: UserRole,
  formData: FormData
): Promise<{ error?: string }> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!username || !password) {
    return { error: "Username and password are required." };
  }

  const user = await db.authenticate(username, password);
  if (!user || user.role !== role) {
    return { error: "Invalid credentials for this portal." };
  }

  await setSession(user);
  redirect(DASHBOARD[role]);
}

export async function logoutAction(): Promise<void> {
  await clearSession();
  redirect("/");
}
