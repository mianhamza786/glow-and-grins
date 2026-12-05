"use client";

import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui";
import type { VisitWithDetails } from "@/lib/db/types";
import { formatCurrency, formatDateTime } from "@/lib/utils";

export function ReceiptView({
  visit,
  publicView = false,
  whatsappStatus,
}: {
  visit: VisitWithDetails;
  publicView?: boolean;
  whatsappStatus?: string | null;
}) {
  const discountPercent =
    visit.originalAmount > 0
      ? Math.round((visit.discount / visit.originalAmount) * 10000) / 100
      : 0;

  return (
    <div className="mx-auto max-w-2xl">
      {!publicView ? (
        <div className="no-print mb-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">Receipt saved successfully</p>
            <div className="flex gap-2">
              <Button type="button" variant="secondary" onClick={() => window.print()}>
                Print Receipt
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => (window.location.href = "/reception")}
              >
                New Visit
              </Button>
            </div>
          </div>
          {whatsappStatus === "sent" ? (
            <p className="rounded-lg bg-success/10 px-3 py-2 text-sm text-success">
              Receipt sent to patient WhatsApp.
            </p>
          ) : null}
          {whatsappStatus && whatsappStatus !== "sent" && whatsappStatus !== "skipped" ? (
            <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
              WhatsApp not sent: {decodeURIComponent(whatsappStatus)}
            </p>
          ) : null}
          {whatsappStatus === "skipped" ? (
            <p className="rounded-lg bg-warning/10 px-3 py-2 text-sm text-muted">
              WhatsApp skipped — configure WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID.
            </p>
          ) : null}
        </div>
      ) : null}

      <article className="receipt-sheet glass-panel rounded-2xl p-6 md:p-8">
        <header className="border-b border-line pb-5 text-center">
          <Logo size="lg" className="justify-center" />
          <p className="mt-3 text-sm text-muted">Premium Aesthetic Care</p>
          <p className="mt-1 text-xs tracking-[0.2em] uppercase text-gold-deep">
            Official Receipt
          </p>
        </header>

        <div className="mt-5 grid gap-2 text-sm md:grid-cols-2">
          <p>
            <span className="text-muted">Receipt #</span>{" "}
            <strong>{visit.receiptNumber}</strong>
          </p>
          <p>
            <span className="text-muted">Date</span>{" "}
            <strong>{formatDateTime(visit.visitDate)}</strong>
          </p>
          <p>
            <span className="text-muted">Patient</span>{" "}
            <strong>{visit.patient.name}</strong>
          </p>
          <p>
            <span className="text-muted">Phone</span>{" "}
            <strong>{visit.patient.phone}</strong>
          </p>
          <p>
            <span className="text-muted">Doctor</span>{" "}
            <strong>{visit.doctor.name}</strong>
          </p>
          <p>
            <span className="text-muted">Procedure</span>{" "}
            <strong>{visit.procedureName}</strong>
          </p>
        </div>

        {visit.products.length > 0 ? (
          <div className="mt-6">
            <h3 className="font-display text-lg text-ink">Products</h3>
            <table className="mt-2 w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-muted">
                  <th className="py-2 font-medium">Item</th>
                  <th className="py-2 font-medium">Qty</th>
                  <th className="py-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {visit.products.map((p) => (
                  <tr key={p.id} className="border-b border-line/70">
                    <td className="py-2">{p.productName}</td>
                    <td className="py-2">{p.quantity}</td>
                    <td className="py-2 text-right">{formatCurrency(p.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        <div className="mt-6 space-y-2 rounded-xl bg-blush/35 px-4 py-4 text-sm">
          <div className="flex justify-between">
            <span className="text-muted">Procedure</span>
            <span>{formatCurrency(visit.procedurePrice)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Products</span>
            <span>{formatCurrency(visit.productsTotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">Original Amount</span>
            <span>{formatCurrency(visit.originalAmount)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">
              Discount{discountPercent > 0 ? ` (${discountPercent}%)` : ""}
            </span>
            <span>-{formatCurrency(visit.discount)}</span>
          </div>
          <div className="flex justify-between border-t border-line pt-3 font-display text-xl text-ink">
            <span>Total Paid</span>
            <span className="text-rose-dark">{formatCurrency(visit.totalPaid)}</span>
          </div>
        </div>

        <p className="mt-8 text-center text-xs text-muted">
          Thank you for choosing Glow &amp; Grins. Wishing you radiant results.
        </p>
      </article>
    </div>
  );
}
