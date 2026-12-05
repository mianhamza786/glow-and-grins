import { notFound } from "next/navigation";
import { ReceiptView } from "@/components/ReceiptView";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Public receipt link for WhatsApp (no login required). */
export default async function PublicReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const visit = await db.getVisit(id);
  if (!visit) notFound();

  return (
    <main className="min-h-screen px-4 py-8">
      <ReceiptView visit={visit} publicView />
    </main>
  );
}
