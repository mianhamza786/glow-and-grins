import { AdminRecords } from "@/components/AdminRecords";
import { DashboardShell } from "@/components/DashboardShell";
import { requireSession } from "@/lib/auth/session";
import { db } from "@/lib/db";

const nav = [
  { href: "/admin", label: "Records" },
  { href: "/admin/procedures", label: "Procedures" },
  { href: "/admin/rate-list", label: "Rate List" },
  { href: "/admin/doctors", label: "Doctors" },
  { href: "/admin/inventory", label: "Inventory" },
];

export default async function AdminPage() {
  const user = await requireSession(["admin"]);
  const [visits, stats] = await Promise.all([
    db.listVisits({ filter: { preset: "all" } }),
    db.getAdminStats({ preset: "all" }),
  ]);

  return (
    <DashboardShell user={user} title="Admin Dashboard" nav={nav}>
      <AdminRecords initialVisits={visits} initialStats={stats} />
    </DashboardShell>
  );
}
