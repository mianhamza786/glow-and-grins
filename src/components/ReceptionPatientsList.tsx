"use client";

import { useMemo, useState, useTransition } from "react";
import { updatePatientAction } from "@/app/actions/reception";
import type { Patient, VisitWithDetails } from "@/lib/db/types";
import { formatCurrency, formatDateTime, isRegisteredToday } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Label,
  SectionTitle,
  Textarea,
} from "./ui";

function patientVisitSummary(visits: VisitWithDetails[]) {
  const procedures = [...new Set(visits.map((v) => v.procedureName).filter(Boolean))];
  const doctors = [...new Set(visits.map((v) => v.doctor?.name).filter(Boolean))];
  const billBeforeDiscount = visits.reduce((s, v) => s + (v.originalAmount || 0), 0);
  const billAfterDiscount = visits.reduce((s, v) => s + (v.totalPaid || 0), 0);
  const discountTotal = visits.reduce((s, v) => s + (v.discount || 0), 0);
  return { procedures, doctors, billBeforeDiscount, billAfterDiscount, discountTotal, visits };
}

export function ReceptionPatientsList({
  patients,
  visits,
}: {
  patients: Patient[];
  visits: VisitWithDetails[];
}) {
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const visitsByPatient = useMemo(() => {
    const map = new Map<string, VisitWithDetails[]>();
    for (const v of visits) {
      const list = map.get(v.patientId) ?? [];
      list.push(v);
      map.set(v.patientId, list);
    }
    return map;
  }, [visits]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.phone.includes(q) ||
        (p.cnic ?? "").toLowerCase().includes(q)
    );
  }, [patients, search]);

  const editing = editingId ? patients.find((p) => p.id === editingId) : null;
  const editingSummary = editing
    ? patientVisitSummary(visitsByPatient.get(editing.id) ?? [])
    : null;

  return (
    <div className="space-y-6">
      <Card className="animate-fade-up">
        <SectionTitle
          title="Patient List"
          subtitle="Patients registered from Reception. Details can only be edited on the registration day."
        />
        <div>
          <Label>Search</Label>
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name, phone, or CNIC…"
          />
        </div>
      </Card>

      {editing && isRegisteredToday(editing.createdAt) ? (
        <Card className="animate-fade-up border-gold/40">
          <SectionTitle title={`Edit — ${editing.name}`} subtitle="Same-day edit only" />
          <form
            className="grid gap-4 md:grid-cols-2"
            action={(fd) => {
              setError(null);
              setMessage(null);
              startTransition(async () => {
                const result = await updatePatientAction(fd);
                if (result.error) {
                  setError(result.error);
                  return;
                }
                setMessage("Patient details updated.");
                setEditingId(null);
              });
            }}
          >
            <input type="hidden" name="id" value={editing.id} />
            <div>
              <Label>Patient Name</Label>
              <Input name="name" defaultValue={editing.name ?? ""} required />
            </div>
            <div>
              <Label>Phone Number</Label>
              <Input name="phone" defaultValue={editing.phone ?? ""} required />
            </div>
            <div>
              <Label>CNIC Number</Label>
              <Input name="cnic" defaultValue={editing.cnic ?? ""} />
            </div>
            <div className="md:col-span-2">
              <Label>Address</Label>
              <Textarea name="address" defaultValue={editing.address ?? ""} />
            </div>

            {editingSummary ? (
              <div className="md:col-span-2 rounded-xl border border-line bg-blush/25 px-4 py-3 text-sm">
                <p className="mb-2 text-xs font-medium uppercase tracking-[0.12em] text-muted">
                  Visit summary
                </p>
                <div className="grid gap-2 md:grid-cols-2">
                  <p>
                    <span className="text-muted">Doctor(s): </span>
                    <strong>{editingSummary.doctors.join(", ") || "—"}</strong>
                  </p>
                  <p>
                    <span className="text-muted">Procedure(s): </span>
                    <strong>{editingSummary.procedures.join(", ") || "—"}</strong>
                  </p>
                  <p>
                    <span className="text-muted">Bill before discount: </span>
                    <strong>{formatCurrency(editingSummary.billBeforeDiscount)}</strong>
                  </p>
                  <p>
                    <span className="text-muted">Bill after discount: </span>
                    <strong className="text-rose-dark">
                      {formatCurrency(editingSummary.billAfterDiscount)}
                    </strong>
                  </p>
                </div>
                {editingSummary.visits.length > 0 ? (
                  <ul className="mt-3 space-y-1 border-t border-line/70 pt-3 text-xs text-muted">
                    {editingSummary.visits.map((v) => (
                      <li key={v.id}>
                        {formatDateTime(v.visitDate)} · {v.procedureName} · Dr.{" "}
                        {v.doctor?.name ?? "—"} · {formatCurrency(v.originalAmount)} →{" "}
                        {formatCurrency(v.totalPaid)}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}

            <div className="md:col-span-2 flex flex-wrap gap-2">
              <Button type="submit" disabled={pending}>
                {pending ? "Saving…" : "Save Changes"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setEditingId(null);
                  setError(null);
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
          {error ? (
            <p className="mt-3 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>
          ) : null}
        </Card>
      ) : null}

      {message ? (
        <p className="rounded-lg bg-success/10 px-3 py-2 text-sm text-success">{message}</p>
      ) : null}

      <Card>
        {filtered.length === 0 ? (
          <EmptyState message="No patients registered yet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-muted">
                  <th className="py-3 pr-3 font-medium">Registered</th>
                  <th className="py-3 pr-3 font-medium">Name</th>
                  <th className="py-3 pr-3 font-medium">Phone</th>
                  <th className="py-3 pr-3 font-medium">Doctor</th>
                  <th className="py-3 pr-3 font-medium">Procedures</th>
                  <th className="py-3 pr-3 font-medium">Bill</th>
                  <th className="py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const canEdit = isRegisteredToday(p.createdAt);
                  const summary = patientVisitSummary(visitsByPatient.get(p.id) ?? []);
                  return (
                    <tr key={p.id} className="border-b border-line/70 align-top">
                      <td className="py-3 pr-3 whitespace-nowrap">
                        <div>{formatDateTime(p.createdAt)}</div>
                        {canEdit ? (
                          <Badge tone="success">Editable today</Badge>
                        ) : (
                          <Badge tone="warning">Locked</Badge>
                        )}
                      </td>
                      <td className="py-3 pr-3">
                        <div className="font-medium">{p.name}</div>
                        <div className="text-xs text-muted">{p.cnic || "No CNIC"}</div>
                        {p.address ? (
                          <div className="mt-1 max-w-[180px] text-xs text-muted">{p.address}</div>
                        ) : null}
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap">{p.phone}</td>
                      <td className="py-3 pr-3 max-w-[160px]">
                        {summary.doctors.length > 0 ? summary.doctors.join(", ") : "—"}
                      </td>
                      <td className="py-3 pr-3 max-w-[220px]">
                        {summary.procedures.length > 0 ? (
                          <ul className="space-y-1">
                            {summary.procedures.map((name) => (
                              <li key={name}>{name}</li>
                            ))}
                          </ul>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap">
                        {summary.visits.length === 0 ? (
                          "—"
                        ) : (
                          <div className="space-y-1">
                            <div>
                              <span className="text-muted">Before: </span>
                              {formatCurrency(summary.billBeforeDiscount)}
                            </div>
                            <div>
                              <span className="text-muted">After: </span>
                              <span className="font-medium text-rose-dark">
                                {formatCurrency(summary.billAfterDiscount)}
                              </span>
                            </div>
                            {summary.discountTotal > 0 ? (
                              <div className="text-xs text-muted">
                                Saved {formatCurrency(summary.discountTotal)}
                              </div>
                            ) : null}
                          </div>
                        )}
                      </td>
                      <td className="py-3 text-right">
                        {canEdit ? (
                          <Button
                            type="button"
                            variant="secondary"
                            onClick={() => {
                              setMessage(null);
                              setError(null);
                              setEditingId(p.id);
                            }}
                          >
                            Edit
                          </Button>
                        ) : (
                          <span className="text-xs text-muted">View only</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
