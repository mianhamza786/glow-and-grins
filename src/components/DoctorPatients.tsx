"use client";

import { useMemo, useState } from "react";
import type { VisitWithDetails } from "@/lib/db/types";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { Card, EmptyState, Input, Label, SectionTitle } from "./ui";

export function DoctorPatients({ visits }: { visits: VisitWithDetails[] }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const filtered = useMemo(() => {
    return visits.filter((v) => {
      const t = new Date(v.visitDate);
      if (from) {
        const f = new Date(from);
        f.setHours(0, 0, 0, 0);
        if (t < f) return false;
      }
      if (to) {
        const end = new Date(to);
        end.setHours(23, 59, 59, 999);
        if (t > end) return false;
      }
      return true;
    });
  }, [visits, from, to]);

  return (
    <div className="space-y-6">
      <Card className="animate-fade-up">
        <SectionTitle
          title="My Patients"
          subtitle="You only see patients assigned to you."
        />
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label>From</Label>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div>
            <Label>To</Label>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
        </div>
      </Card>

      <Card>
        {filtered.length === 0 ? (
          <EmptyState message="No patients in this date range." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-muted">
                  <th className="py-3 pr-3 font-medium">Patient</th>
                  <th className="py-3 pr-3 font-medium">Phone</th>
                  <th className="py-3 pr-3 font-medium">Procedure</th>
                  <th className="py-3 pr-3 font-medium">Date</th>
                  <th className="py-3 text-right font-medium">Total Bill</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((v) => (
                  <tr key={v.id} className="border-b border-line/70">
                    <td className="py-3 pr-3 font-medium">{v.patient.name}</td>
                    <td className="py-3 pr-3">{v.patient.phone}</td>
                    <td className="py-3 pr-3">{v.procedureName}</td>
                    <td className="py-3 pr-3">{formatDateTime(v.visitDate)}</td>
                    <td className="py-3 text-right">{formatCurrency(v.totalPaid)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
