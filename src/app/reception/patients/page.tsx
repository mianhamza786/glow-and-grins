import { DashboardShell } from "@/components/DashboardShell";
import { ReceptionPatientsList } from "@/components/ReceptionPatientsList";
import { requireSession } from "@/lib/auth/session";
import { db } from "@/lib/db";

const nav = [
  { href: "/reception", label: "New Visit" },
  { href: "/reception/patients", label: "Patient List" },
];

export default async function ReceptionPatientsPage() {
  const user = await requireSession(["reception"]);
  const patients = await db.listPatients();

  return (
    <DashboardShell user={user} title="Reception Dashboard" nav={nav}>
      <ReceptionPatientsList patients={patients} />
    </DashboardShell>
  );
}
