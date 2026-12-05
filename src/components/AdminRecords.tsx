"use client";

import { useMemo, useState } from "react";
import type { AdminStats, DateRangeFilter, VisitWithDetails } from "@/lib/db/types";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { Badge, Card, EmptyState, Input, Label, SectionTitle, Select, Stat } from "./ui";

type Preset = NonNullable<DateRangeFilter["preset"]>;

export function AdminRecords({
  initialVisits,
  initialStats,
}: {
  initialVisits: VisitWithDetails[];
  initialStats: AdminStats;
}) {
  const [preset, setPreset] = useState<Preset>("today");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");

  // Client-side filter on the loaded dataset for snappy UX.
  // Server already can filter; admin page loads "all" then we refine here,
  // and also support navigation via query on full page reload if needed.
  const filtered = useMemo(() => {
    const now = new Date();
    const startOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const endOf = (d: Date) =>
      new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

    let fromDate: Date | null = null;
    let toDate: Date | null = null;

    if (preset === "today") {
      fromDate = startOf(now);
      toDate = endOf(now);
    } else if (preset === "yesterday") {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      fromDate = startOf(y);
      toDate = endOf(y);
    } else if (preset === "month") {
      fromDate = new Date(now.getFullYear(), now.getMonth(), 1);
      toDate = endOf(new Date(now.getFullYear(), now.getMonth() + 1, 0));
    } else if (preset === "custom" && from && to) {
      fromDate = startOf(new Date(from));
      toDate = endOf(new Date(to));
    }

    const q = search.trim().toLowerCase();
    return initialVisits.filter((v) => {
      const t = new Date(v.visitDate).getTime();
      if (fromDate && t < fromDate.getTime()) return false;
      if (toDate && t > toDate.getTime()) return false;
      if (!q) return true;
      return (
        v.patient.name.toLowerCase().includes(q) ||
        v.patient.phone.includes(q)
      );
    });
  }, [initialVisits, preset, from, to, search]);

  const stats = useMemo(() => {
    const totalPatients = new Set(filtered.map((v) => v.patientId)).size;
    const totalRevenue = filtered.reduce((s, v) => s + v.totalPaid, 0);
    const counts = new Map<string, number>();
    for (const v of filtered) {
      counts.set(v.procedureName, (counts.get(v.procedureName) ?? 0) + 1);
    }
    let mostDoneProcedure: string | null = null;
    let mostDoneCount = 0;
    for (const [name, count] of counts) {
      if (count > mostDoneCount) {
        mostDoneProcedure = name;
        mostDoneCount = count;
      }
    }
    return { totalPatients, totalRevenue, mostDoneProcedure, mostDoneCount };
  }, [filtered]);

  // Prefer live filtered stats; fall back display if empty load
  const display = filtered.length || search || preset !== "all" ? stats : initialStats;

  return (
    <div className="space-y-6">
      <Card className="animate-fade-up">
        <SectionTitle title="Clinic Records" subtitle="Filter visits and review revenue." />
        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <Label>Date filter</Label>
            <Select
              value={preset}
              onChange={(e) => setPreset(e.target.value as Preset)}
            >
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="month">This Month</option>
              <option value="custom">Custom Range</option>
              <option value="all">All Time</option>
            </Select>
          </div>
          {preset === "custom" ? (
            <>
              <div>
                <Label>From</Label>
                <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
              </div>
              <div>
                <Label>To</Label>
                <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
              </div>
            </>
          ) : null}
          <div className={preset === "custom" ? "" : "md:col-span-3"}>
            <Label>Search by Name or Phone</Label>
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patients…"
            />
          </div>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-3 animate-fade-up-delay">
        <Stat label="Total Patients" value={String(display.totalPatients)} />
        <Stat label="Total Revenue" value={formatCurrency(display.totalRevenue)} />
        <Stat
          label="Most Done Procedure"
          value={display.mostDoneProcedure ?? "—"}
          hint={display.mostDoneCount ? `${display.mostDoneCount} visits` : undefined}
        />
      </div>

      <Card>
        {filtered.length === 0 ? (
          <EmptyState message="No records for this filter." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-line text-muted">
                  <th className="py-3 pr-3 font-medium">Date</th>
                  <th className="py-3 pr-3 font-medium">Patient</th>
                  <th className="py-3 pr-3 font-medium">Phone</th>
                  <th className="py-3 pr-3 font-medium">Procedure</th>
                  <th className="py-3 pr-3 font-medium">Doctor</th>
                  <th className="py-3 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((v) => (
                  <tr key={v.id} className="border-b border-line/70">
                    <td className="py-3 pr-3">{formatDateTime(v.visitDate)}</td>
                    <td className="py-3 pr-3 font-medium">{v.patient.name}</td>
                    <td className="py-3 pr-3">{v.patient.phone}</td>
                    <td className="py-3 pr-3">
                      <Badge>{v.procedureName}</Badge>
                    </td>
                    <td className="py-3 pr-3">{v.doctor.name}</td>
                    <td className="py-3 text-right font-medium">
                      {formatCurrency(v.totalPaid)}
                    </td>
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
