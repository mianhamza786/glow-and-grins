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
  const [patients, visits] = await Promise.all([
    db.listPatients(),
    db.listVisits({ filter: { preset: "all" } }),
  ]);

  return (
    <DashboardShell user={user} title="Reception Dashboard" nav={nav}>
      <ReceptionPatientsList patients={patients} visits={visits} />
    </DashboardShell>
  );
}
