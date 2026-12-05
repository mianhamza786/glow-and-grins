import { DashboardShell } from "@/components/DashboardShell";
import { DoctorsManager } from "@/components/DoctorsManager";
import { requireSession } from "@/lib/auth/session";
import { db } from "@/lib/db";

const nav = [
  { href: "/admin", label: "Records" },
  { href: "/admin/procedures", label: "Procedures" },
  { href: "/admin/rate-list", label: "Rate List" },
  { href: "/admin/doctors", label: "Doctors" },
  { href: "/admin/inventory", label: "Inventory" },
];

export default async function DoctorsPage() {
  const user = await requireSession(["admin"]);
  const doctors = await db.listDoctors();

  return (
    <DashboardShell user={user} title="Admin Dashboard" nav={nav}>
      <DoctorsManager doctors={doctors} />
    </DashboardShell>
  );
}
