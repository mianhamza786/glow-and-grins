import type { VisitWithDetails } from "@/lib/db/types";
import { formatCurrency, formatDateTime } from "@/lib/utils";

/** Normalize Pakistan / international phone numbers to WhatsApp E.164 digits (no +). */
export function normalizeWhatsAppPhone(raw: string): string | null {
  let digits = raw.replace(/\D/g, "");
  if (!digits) return null;

  if (digits.startsWith("00")) digits = digits.slice(2);

  // Local PK mobile: 03XXXXXXXXX → 923XXXXXXXXX
  if (digits.startsWith("0") && digits.length === 11) {
    digits = `92${digits.slice(1)}`;
  }

  // 10-digit mobile without leading 0: 3XXXXXXXXX → 923XXXXXXXXX
  if (digits.length === 10 && digits.startsWith("3")) {
    digits = `92${digits}`;
  }

  // Already 923XXXXXXXXX
  if (digits.startsWith("92") && digits.length >= 12) {
    return digits;
  }

  // Other international numbers with country code (min 10 digits)
  if (digits.length >= 10 && digits.length <= 15) {
    return digits;
  }

  return null;
}

function appBaseUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  if (fromEnv) return fromEnv;
  return "https://adminglowngrins.spinbox.games";
}

export function buildReceiptWhatsAppMessage(visit: VisitWithDetails): string {
  const discountPercent =
    visit.originalAmount > 0
      ? Math.round((visit.discount / visit.originalAmount) * 10000) / 100
      : 0;

  const products =
    visit.products.length > 0
      ? visit.products
          .map((p) => `• ${p.productName} x${p.quantity} — ${formatCurrency(p.lineTotal)}`)
          .join("\n")
      : "• None";

  const link = `${appBaseUrl()}/r/${visit.id}`;

  return [
    `*Glow & Grins* — Official Receipt`,
    ``,
    `Receipt #: ${visit.receiptNumber}`,
    `Date: ${formatDateTime(visit.visitDate)}`,
    `Patient: ${visit.patient.name}`,
    `Doctor: ${visit.doctor.name}`,
    `Procedure: ${visit.procedureName}`,
    ``,
    `Products:`,
    products,
    ``,
    `Amount: ${formatCurrency(visit.originalAmount)}`,
    discountPercent > 0
      ? `Discount (${discountPercent}%): -${formatCurrency(visit.discount)}`
      : `Discount: ${formatCurrency(0)}`,
    `*Total Paid: ${formatCurrency(visit.totalPaid)}*`,
    ``,
    `View receipt: ${link}`,
    ``,
    `Thank you for choosing Glow & Grins.`,
  ].join("\n");
}

export type WhatsAppSendResult =
  | { ok: true; to: string }
  | { ok: false; reason: string; skipped?: boolean };

/**
 * Sends a WhatsApp text via Meta Cloud API.
 * Requires WHATSAPP_ACCESS_TOKEN + WHATSAPP_PHONE_NUMBER_ID.
 * Set WHATSAPP_ENABLED=false to disable without removing keys.
 */
export async function sendWhatsAppText(
  toPhone: string,
  body: string
): Promise<WhatsAppSendResult> {
  if (process.env.WHATSAPP_ENABLED === "false") {
    return { ok: false, reason: "WhatsApp disabled", skipped: true };
  }

  const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const version = process.env.WHATSAPP_API_VERSION?.trim() || "v21.0";

  if (!token || !phoneNumberId) {
    return {
      ok: false,
      reason: "WhatsApp not configured (missing token or phone number id)",
      skipped: true,
    };
  }

  const to = normalizeWhatsAppPhone(toPhone);
  if (!to) {
    return { ok: false, reason: "Invalid patient phone number" };
  }

  const url = `https://graph.facebook.com/${version}/${phoneNumberId}/messages`;

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { preview_url: true, body },
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      error?: { message?: string };
      messages?: unknown[];
    };

    if (!res.ok) {
      return {
        ok: false,
        reason: data.error?.message || `WhatsApp API error (${res.status})`,
      };
    }

    return { ok: true, to };
  } catch (e) {
    return {
      ok: false,
      reason: e instanceof Error ? e.message : "WhatsApp request failed",
    };
  }
}

export async function sendVisitReceiptWhatsApp(
  visit: VisitWithDetails
): Promise<WhatsAppSendResult> {
  const phone = visit.patient.phone;
  if (!phone?.trim()) {
    return { ok: false, reason: "Patient has no phone number" };
  }
  return sendWhatsAppText(phone, buildReceiptWhatsAppMessage(visit));
}
