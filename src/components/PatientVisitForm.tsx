"use client";

import { useMemo, useState, useTransition } from "react";
import { saveVisitAction } from "@/app/actions/reception";
import type { Doctor, Patient, Procedure, Product } from "@/lib/db/types";
import { cn, formatCurrency, groupProceduresByCategory } from "@/lib/utils";
import { Badge, Button, Card, Input, Label, SectionTitle, Select, Textarea } from "./ui";

type Mode = "returning" | "new";

export function PatientVisitForm({
  doctors,
  procedures,
  products,
  patients,
}: {
  doctors: Doctor[];
  procedures: Procedure[];
  products: Product[];
  patients: Patient[];
}) {
  const grouped = useMemo(() => groupProceduresByCategory(procedures), [procedures]);
  const categories = useMemo(() => grouped.map((g) => g.category), [grouped]);

  const [mode, setMode] = useState<Mode>("returning");
  const [search, setSearch] = useState("");
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [category, setCategory] = useState(categories[0] ?? "");
  const servicesInCategory = useMemo(
    () => procedures.filter((p) => (p.category || "General") === category),
    [procedures, category]
  );
  const [procedureId, setProcedureId] = useState(servicesInCategory[0]?.id ?? "");
  const [discountPercent, setDiscountPercent] = useState(0);
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const matches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (q.length < 2) return [];
    return patients
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.phone.includes(q) ||
          p.cnic.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [patients, search]);

  const procedurePrice = useMemo(
    () => procedures.find((p) => p.id === procedureId)?.price ?? 0,
    [procedures, procedureId]
  );

  function onCategoryChange(next: string) {
    setCategory(next);
    const first = procedures.find((p) => (p.category || "General") === next);
    setProcedureId(first?.id ?? "");
  }

  const productsTotal = useMemo(() => {
    return Object.entries(selected).reduce((sum, [id, qty]) => {
      const product = products.find((p) => p.id === id);
      if (!product || qty <= 0) return sum;
      return sum + product.sellPrice * qty;
    }, 0);
  }, [selected, products]);

  const original = procedurePrice + productsTotal;
  const safePercent = Math.min(
    100,
    Math.max(0, Number.isFinite(discountPercent) ? discountPercent : 0)
  );
  const discountAmount = Math.round(((original * safePercent) / 100) * 100) / 100;
  const total = Math.max(0, original - discountAmount);

  function setQty(id: string, qty: number) {
    setSelected((prev) => {
      const next = { ...prev };
      if (qty <= 0) delete next[id];
      else next[id] = qty;
      return next;
    });
  }

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    if (next === "new") {
      setSelectedPatient(null);
      setSearch("");
    }
  }

  return (
    <Card className="animate-fade-up">
      <SectionTitle
        title="New Visit"
        subtitle="Find a returning patient, or register someone new — then add procedure and products."
      />

      <div className="mb-6 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => switchMode("returning")}
          className={cn(
            "rounded-xl px-4 py-2 text-sm font-medium transition",
            mode === "returning"
              ? "bg-rose text-white"
              : "bg-white border border-line text-muted hover:bg-blush/40"
          )}
        >
          Returning Patient
        </button>
        <button
          type="button"
          onClick={() => switchMode("new")}
          className={cn(
            "rounded-xl px-4 py-2 text-sm font-medium transition",
            mode === "new"
              ? "bg-rose text-white"
              : "bg-white border border-line text-muted hover:bg-blush/40"
          )}
        >
          New Patient
        </button>
      </div>

      <form
        className="space-y-6"
        action={(fd) => {
          setError(null);
          if (mode === "returning" && !selectedPatient) {
            setError("Search and select an existing patient first.");
            return;
          }
          for (const [productId, qty] of Object.entries(selected)) {
            if (qty > 0) {
              fd.append("productId", productId);
              fd.append("productQty", String(qty));
            }
          }
          startTransition(async () => {
            const result = await saveVisitAction(fd);
            if (result?.error) setError(result.error);
          });
        }}
      >
        <input type="hidden" name="mode" value={mode} />
        {mode === "returning" && selectedPatient ? (
          <input type="hidden" name="patientId" value={selectedPatient.id} />
        ) : null}

        {mode === "returning" ? (
          <div className="space-y-3">
            <div>
              <Label>Search by Name, Phone, or CNIC</Label>
              <Input
                value={search ?? ""}
                onChange={(e) => {
                  setSearch(e.target.value);
                  if (selectedPatient) setSelectedPatient(null);
                }}
                placeholder="Type at least 2 characters…"
                autoComplete="off"
              />
            </div>

            {selectedPatient ? (
              <div className="rounded-xl border border-gold/40 bg-blush/30 px-4 py-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-ink">{selectedPatient.name}</p>
                    <p className="text-sm text-muted">
                      {selectedPatient.phone}
                      {selectedPatient.cnic ? ` · ${selectedPatient.cnic}` : ""}
                    </p>
                    {selectedPatient.address ? (
                      <p className="mt-1 text-xs text-muted">{selectedPatient.address}</p>
                    ) : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone="success">Selected</Badge>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setSelectedPatient(null);
                        setSearch("");
                      }}
                    >
                      Change
                    </Button>
                  </div>
                </div>
              </div>
            ) : matches.length > 0 ? (
              <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white/80">
                {matches.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left transition hover:bg-blush/40"
                      onClick={() => {
                        setSelectedPatient(p);
                        setSearch(p.name);
                      }}
                    >
                      <span>
                        <span className="block font-medium text-ink">{p.name}</span>
                        <span className="block text-xs text-muted">
                          {p.phone}
                          {p.cnic ? ` · ${p.cnic}` : ""}
                        </span>
                      </span>
                      <span className="text-xs font-medium text-rose">Select</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : search.trim().length >= 2 ? (
              <p className="rounded-xl border border-dashed border-line bg-white/50 px-4 py-3 text-sm text-muted">
                No matching patient. Switch to <strong>New Patient</strong> to register them.
              </p>
            ) : (
              <p className="text-xs text-muted">
                Returning customers do not need to be registered again.
              </p>
            )}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>Patient Name</Label>
              <Input name="name" required placeholder="Full name" />
            </div>
            <div>
              <Label>Phone Number</Label>
              <Input name="phone" required placeholder="03XX-XXXXXXX" />
            </div>
            <div>
              <Label>CNIC Number</Label>
              <Input name="cnic" placeholder="XXXXX-XXXXXXX-X" />
            </div>
            <div className="md:col-span-2">
              <Label>Address</Label>
              <Textarea name="address" placeholder="Patient address" />
            </div>
          </div>
        )}

        <div className="grid gap-4 border-t border-line pt-6 md:grid-cols-2">
          <div>
            <Label>Doctor</Label>
            <Select name="doctorId" required defaultValue="">
              <option value="" disabled>
                Select doctor
              </option>
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} — {d.specialty}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Category</Label>
            <Select
              required
              value={category}
              onChange={(e) => onCategoryChange(e.target.value)}
              disabled={categories.length === 0}
            >
              {categories.length === 0 ? (
                <option value="">No categories — upload rate list in Admin</option>
              ) : (
                categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))
              )}
            </Select>
          </div>
          <div>
            <Label>Service / Procedure</Label>
            <Select
              name="procedureId"
              required
              value={procedureId}
              onChange={(e) => setProcedureId(e.target.value)}
              disabled={servicesInCategory.length === 0}
            >
              {servicesInCategory.length === 0 ? (
                <option value="">Select a category first</option>
              ) : (
                servicesInCategory.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {formatCurrency(p.price)}
                  </option>
                ))
              )}
            </Select>
          </div>
          <div>
            <Label>Discount (%)</Label>
            <Input
              name="discountPercent"
              type="number"
              min={0}
              max={100}
              step={0.01}
              value={discountPercent}
              onChange={(e) => setDiscountPercent(Number(e.target.value) || 0)}
              placeholder="e.g. 10"
            />
          </div>
        </div>

        <div>
          <Label>Products from Inventory</Label>
          <div className="mt-2 divide-y divide-line rounded-xl border border-line bg-white/60">
            {products.length === 0 ? (
              <p className="p-4 text-sm text-muted">No products in inventory.</p>
            ) : (
              products.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div>
                    <p className="font-medium text-ink">{p.name}</p>
                    <p className="text-xs text-muted">
                      {formatCurrency(p.sellPrice)} · Stock {p.quantity}
                    </p>
                  </div>
                  <Input
                    type="number"
                    min={0}
                    max={p.quantity}
                    className="w-24"
                    value={selected[p.id] ?? 0}
                    onChange={(e) => setQty(p.id, Number(e.target.value) || 0)}
                    disabled={p.quantity <= 0}
                  />
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-gold/30 bg-gradient-to-br from-white to-blush/40 p-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1 text-sm">
              <p className="text-muted">
                Procedure {formatCurrency(procedurePrice)} + Products{" "}
                {formatCurrency(productsTotal)} − Discount {safePercent}% (
                {formatCurrency(discountAmount)})
              </p>
              <p className="font-display text-3xl text-rose-dark">{formatCurrency(total)}</p>
              <p className="text-xs uppercase tracking-[0.14em] text-muted">Live Total</p>
            </div>
            <Button type="submit" className="animate-soft-pulse min-w-48" disabled={pending}>
              {pending ? "Saving…" : "Save & Generate Receipt"}
            </Button>
          </div>
        </div>

        {error ? (
          <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>
        ) : null}
      </form>
    </Card>
  );
}
