import { DashboardShell } from "@/components/DashboardShell";
import { InventoryManager } from "@/components/InventoryManager";
import { requireSession } from "@/lib/auth/session";
import { db } from "@/lib/db";

const nav = [
  { href: "/admin", label: "Records" },
  { href: "/admin/procedures", label: "Procedures" },
  { href: "/admin/rate-list", label: "Rate List" },
  { href: "/admin/doctors", label: "Doctors" },
  { href: "/admin/inventory", label: "Inventory" },
];

export default async function InventoryPage() {
  const user = await requireSession(["admin"]);
  const [products, stats] = await Promise.all([db.listProducts(), db.getInventoryStats()]);

  return (
    <DashboardShell user={user} title="Admin Dashboard" nav={nav}>
      <InventoryManager products={products} stats={stats} />
    </DashboardShell>
  );
}
