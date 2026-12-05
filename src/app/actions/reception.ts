"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { sendVisitReceiptWhatsApp } from "@/lib/whatsapp";

export async function saveVisitAction(formData: FormData): Promise<{ error?: string }> {
  await requireSession(["reception"]);

  const mode = String(formData.get("mode") ?? "new");
  const patientId = String(formData.get("patientId") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const cnic = String(formData.get("cnic") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const doctorId = String(formData.get("doctorId") ?? "");
  const procedureId = String(formData.get("procedureId") ?? "");
  const discountPercent = Number(formData.get("discountPercent") ?? 0);

  const productIds = formData.getAll("productId").map(String);
  const quantities = formData.getAll("productQty").map((q) => Number(q));

  if (!doctorId || !procedureId) {
    return { error: "Procedure and doctor are required." };
  }

  if (mode === "returning") {
    if (!patientId) {
      return { error: "Search and select an existing patient first." };
    }
  } else if (!name || !phone) {
    return { error: "Patient name and phone are required for new registration." };
  }

  const products = productIds
    .map((productId, i) => ({ productId, quantity: quantities[i] || 0 }))
    .filter((p) => p.productId && p.quantity > 0);

  try {
    const visit = await db.createVisit({
      patientId: mode === "returning" ? patientId : undefined,
      patient:
        mode === "returning"
          ? undefined
          : { name, phone, cnic, address },
      doctorId,
      procedureId,
      discountPercent: Number.isFinite(discountPercent)
        ? Math.min(100, Math.max(0, discountPercent))
        : 0,
      products,
    });
    revalidatePath("/reception/patients");
    revalidatePath("/reception");

    const wa = await sendVisitReceiptWhatsApp(visit);
    const waParam = wa.ok
      ? "sent"
      : wa.skipped
        ? "skipped"
        : encodeURIComponent(wa.reason.slice(0, 120));

    redirect(`/reception/receipt/${visit.id}?wa=${waParam}`);
  } catch (e) {
    if (e && typeof e === "object" && "digest" in e) throw e; // Next.js redirect
    return { error: e instanceof Error ? e.message : "Failed to save visit." };
  }
}

export async function updatePatientAction(
  formData: FormData
): Promise<{ error?: string; ok?: boolean }> {
  await requireSession(["reception"]);

  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const cnic = String(formData.get("cnic") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();

  if (!id || !name || !phone) {
    return { error: "Patient name and phone are required." };
  }

  try {
    await db.updatePatient(id, { name, phone, cnic, address });
    revalidatePath("/reception/patients");
    return { ok: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Failed to update patient." };
  }
}
