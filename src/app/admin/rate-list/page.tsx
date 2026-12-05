import { DashboardShell } from "@/components/DashboardShell";
import { RateListUpload } from "@/components/RateListUpload";
import { requireSession } from "@/lib/auth/session";

const nav = [
  { href: "/admin", label: "Records" },
  { href: "/admin/procedures", label: "Procedures" },
  { href: "/admin/rate-list", label: "Rate List" },
  { href: "/admin/doctors", label: "Doctors" },
  { href: "/admin/inventory", label: "Inventory" },
];

export default async function RateListPage() {
  const user = await requireSession(["admin"]);

  return (
    <DashboardShell user={user} title="Admin Dashboard" nav={nav}>
      <RateListUpload />
    </DashboardShell>
  );
}
