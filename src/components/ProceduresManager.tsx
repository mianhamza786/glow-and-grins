"use client";

import { useMemo, useTransition } from "react";
import {
  clearAllProceduresAction,
  createProcedureAction,
  deleteProcedureAction,
  updateProcedureAction,
} from "@/app/actions/admin";
import type { Procedure } from "@/lib/db/types";
import { formatCurrency, groupProceduresByCategory } from "@/lib/utils";
import { Button, Card, EmptyState, Input, Label, SectionTitle } from "./ui";

export function ProceduresManager({ procedures }: { procedures: Procedure[] }) {
  const [pending, startTransition] = useTransition();
  const grouped = useMemo(() => groupProceduresByCategory(procedures), [procedures]);
  const categories = grouped.map((g) => g.category);

  return (
    <div className="space-y-6">
      <Card className="animate-fade-up">
        <SectionTitle
          title="Add Service"
          subtitle="Pick or type a category (e.g. MAKEUP & BRIDAL), then add the service."
        />
        <form
          className="grid gap-4 md:grid-cols-[1fr_1fr_140px_auto]"
          action={(fd) => startTransition(() => createProcedureAction(fd))}
        >
          <div>
            <Label>Category</Label>
            <Input
              name="category"
              required
              list="procedure-categories"
              placeholder="e.g. MAKEUP & BRIDAL"
              defaultValue={categories[0] ?? ""}
            />
            <datalist id="procedure-categories">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div>
            <Label>Service Name</Label>
            <Input name="name" required placeholder="e.g. Party Makeup" />
          </div>
          <div>
            <Label>Price</Label>
            <Input name="price" type="number" min={0} required placeholder="0" />
          </div>
          <div className="flex items-end">
            <Button type="submit" disabled={pending}>
              Add
            </Button>
          </div>
        </form>
      </Card>

      <Card>
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl text-ink">Services by Category</h2>
            <p className="mt-1 text-sm text-muted">
              Reception selects a category first, then a service.
            </p>
          </div>
          {procedures.length > 0 ? (
            <Button
              type="button"
              variant="danger"
              disabled={pending}
              onClick={() =>
                startTransition(async () => {
                  await clearAllProceduresAction();
                })
              }
            >
              Clear All
            </Button>
          ) : null}
        </div>

        {procedures.length === 0 ? (
          <EmptyState message="No services yet. Upload the Glow & Grins rate list PDF from Rate List." />
        ) : (
          <div className="space-y-8">
            {grouped.map((group) => (
              <section key={group.category}>
                <h3 className="mb-3 font-display text-xl text-rose-dark tracking-wide">
                  {group.category}
                </h3>
                <div className="space-y-3">
                  {group.items.map((p) => (
                    <form
                      key={p.id}
                      className="grid gap-3 rounded-xl border border-line bg-white/60 p-3 md:grid-cols-[1fr_1.2fr_120px_auto_auto]"
                      action={(fd) => startTransition(() => updateProcedureAction(fd))}
                    >
                      <input type="hidden" name="id" value={p.id} />
                      <Input name="category" defaultValue={p.category} required />
                      <Input name="name" defaultValue={p.name} required />
                      <Input
                        name="price"
                        type="number"
                        min={0}
                        defaultValue={p.price}
                        required
                      />
                      <Button type="submit" variant="secondary" disabled={pending}>
                        Save ({formatCurrency(p.price)})
                      </Button>
                      <Button
                        type="submit"
                        variant="danger"
                        formAction={(fd) =>
                          startTransition(() => deleteProcedureAction(fd))
                        }
                        disabled={pending}
                      >
                        Delete
                      </Button>
                    </form>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
