import { DashboardShell } from "@/components/DashboardShell";
import { DoctorPatients } from "@/components/DoctorPatients";
import { requireSession } from "@/lib/auth/session";
import { db } from "@/lib/db";

export default async function DoctorPage() {
  const user = await requireSession(["doctor"]);
  if (!user.doctorId) {
    throw new Error("Doctor account is not linked to a doctor profile.");
  }

  const visits = await db.listVisits({
    doctorId: user.doctorId,
    filter: { preset: "all" },
  });

  return (
    <DashboardShell
      user={user}
      title="Doctor Portal"
      nav={[{ href: "/doctor", label: "My Patients" }]}
    >
      <DoctorPatients visits={visits} />
    </DashboardShell>
  );
}
