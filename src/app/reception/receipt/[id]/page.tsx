import { notFound } from "next/navigation";
import { DashboardShell } from "@/components/DashboardShell";
import { ReceiptView } from "@/components/ReceiptView";
import { requireSession } from "@/lib/auth/session";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ReceiptPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ wa?: string }>;
}) {
  const user = await requireSession(["reception"]);
  const { id } = await params;
  const { wa } = await searchParams;
  const visit = await db.getVisit(id);
  if (!visit) notFound();

  return (
    <DashboardShell
      user={user}
      title="Receipt"
      nav={[
        { href: "/reception", label: "New Visit" },
        { href: "/reception/patients", label: "Patient List" },
        { href: `/reception/receipt/${id}`, label: "Receipt" },
      ]}
    >
      <ReceiptView visit={visit} whatsappStatus={wa ?? null} />
    </DashboardShell>
  );
}
