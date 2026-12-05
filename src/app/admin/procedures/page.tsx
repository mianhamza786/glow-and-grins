import { DashboardShell } from "@/components/DashboardShell";
import { ProceduresManager } from "@/components/ProceduresManager";
import { requireSession } from "@/lib/auth/session";
import { db } from "@/lib/db";

const nav = [
  { href: "/admin", label: "Records" },
  { href: "/admin/procedures", label: "Procedures" },
  { href: "/admin/rate-list", label: "Rate List" },
  { href: "/admin/doctors", label: "Doctors" },
  { href: "/admin/inventory", label: "Inventory" },
];

export default async function ProceduresPage() {
  const user = await requireSession(["admin"]);
  const procedures = await db.listProcedures();

  return (
    <DashboardShell user={user} title="Admin Dashboard" nav={nav}>
      <ProceduresManager procedures={procedures} />
    </DashboardShell>
  );
}
