"use client";

import { useMemo, useState, useTransition } from "react";
import { updatePatientAction } from "@/app/actions/reception";
import type { Patient } from "@/lib/db/types";
import { formatDateTime, isRegisteredToday } from "@/lib/utils";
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

export function ReceptionPatientsList({ patients }: { patients: Patient[] }) {
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.phone.includes(q) ||
        p.cnic.toLowerCase().includes(q)
    );
  }, [patients, search]);

  const editing = editingId ? patients.find((p) => p.id === editingId) : null;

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
              <Input name="name" defaultValue={editing.name} required />
            </div>
            <div>
              <Label>Phone Number</Label>
              <Input name="phone" defaultValue={editing.phone} required />
            </div>
            <div>
              <Label>CNIC Number</Label>
              <Input name="cnic" defaultValue={editing.cnic} />
            </div>
            <div className="md:col-span-2">
              <Label>Address</Label>
              <Textarea name="address" defaultValue={editing.address} />
            </div>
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
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-muted">
                  <th className="py-3 pr-3 font-medium">Registered</th>
                  <th className="py-3 pr-3 font-medium">Name</th>
                  <th className="py-3 pr-3 font-medium">Phone</th>
                  <th className="py-3 pr-3 font-medium">CNIC</th>
                  <th className="py-3 pr-3 font-medium">Address</th>
                  <th className="py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const canEdit = isRegisteredToday(p.createdAt);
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
                      <td className="py-3 pr-3 font-medium">{p.name}</td>
                      <td className="py-3 pr-3">{p.phone}</td>
                      <td className="py-3 pr-3">{p.cnic || "—"}</td>
                      <td className="py-3 pr-3 max-w-[220px]">{p.address || "—"}</td>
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
