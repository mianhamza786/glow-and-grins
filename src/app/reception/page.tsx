import { DashboardShell } from "@/components/DashboardShell";
import { PatientVisitForm } from "@/components/PatientVisitForm";
import { requireSession } from "@/lib/auth/session";
import { db } from "@/lib/db";

export default async function ReceptionPage() {
  const user = await requireSession(["reception"]);
  const [doctors, procedures, products, patients] = await Promise.all([
    db.listDoctors(),
    db.listProcedures(),
    db.listProducts(),
    db.listPatients(),
  ]);

  return (
    <DashboardShell
      user={user}
      title="Reception Dashboard"
      nav={[
        { href: "/reception", label: "New Visit" },
        { href: "/reception/patients", label: "Patient List" },
      ]}
    >
      <PatientVisitForm
        doctors={doctors}
        procedures={procedures}
        products={products}
        patients={patients}
      />
    </DashboardShell>
  );
}
