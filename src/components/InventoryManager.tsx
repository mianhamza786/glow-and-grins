"use client";

import { useTransition } from "react";
import {
  createProductAction,
  deleteProductAction,
  updateProductAction,
} from "@/app/actions/admin";
import type { Product } from "@/lib/db/types";
import { formatCurrency } from "@/lib/utils";
import { Badge, Button, Card, EmptyState, Input, Label, SectionTitle, Stat } from "./ui";

export function InventoryManager({
  products,
  stats,
}: {
  products: Product[];
  stats: { lowStock: Product[]; soldUnits: number; remainingUnits: number };
}) {
  const [pending, startTransition] = useTransition();

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3 animate-fade-up">
        <Stat label="Remaining Stock" value={String(stats.remainingUnits)} hint="Units on hand" />
        <Stat label="Sold Products" value={String(stats.soldUnits)} hint="Units sold via receipts" />
        <Stat
          label="Low Stock Items"
          value={String(stats.lowStock.length)}
          hint="Quantity ≤ 5"
        />
      </div>

      {stats.lowStock.length > 0 ? (
        <Card className="border-warning/30">
          <SectionTitle title="Low Stock Alerts" />
          <div className="flex flex-wrap gap-2">
            {stats.lowStock.map((p) => (
              <Badge key={p.id} tone="warning">
                {p.name}: {p.quantity} left
              </Badge>
            ))}
          </div>
        </Card>
      ) : null}

      <Card>
        <SectionTitle title="Add Product" />
        <form
          className="grid gap-4 md:grid-cols-5"
          action={(fd) => startTransition(() => createProductAction(fd))}
        >
          <div className="md:col-span-2">
            <Label>Product Name</Label>
            <Input name="name" required />
          </div>
          <div>
            <Label>Quantity</Label>
            <Input name="quantity" type="number" min={0} required />
          </div>
          <div>
            <Label>Buy Price</Label>
            <Input name="buyPrice" type="number" min={0} required />
          </div>
          <div>
            <Label>Sell Price</Label>
            <Input name="sellPrice" type="number" min={0} required />
          </div>
          <div className="md:col-span-5">
            <Button type="submit" disabled={pending}>
              Add Product
            </Button>
          </div>
        </form>
      </Card>

      <Card>
        <SectionTitle title="Inventory" />
        {products.length === 0 ? (
          <EmptyState message="No products yet." />
        ) : (
          <div className="space-y-3">
            {products.map((p) => (
              <form
                key={p.id}
                className="grid gap-3 rounded-xl border border-line bg-white/60 p-3 md:grid-cols-[1.4fr_repeat(3,110px)_auto]"
                action={(fd) => startTransition(() => updateProductAction(fd))}
              >
                <input type="hidden" name="id" value={p.id} />
                <Input name="name" defaultValue={p.name} required />
                <Input name="quantity" type="number" min={0} defaultValue={p.quantity} required />
                <Input name="buyPrice" type="number" min={0} defaultValue={p.buyPrice} required />
                <Input name="sellPrice" type="number" min={0} defaultValue={p.sellPrice} required />
                <div className="flex flex-wrap items-center gap-2">
                  {p.quantity <= 5 ? <Badge tone="warning">Low</Badge> : null}
                  <span className="text-xs text-muted">{formatCurrency(p.sellPrice)}</span>
                  <Button type="submit" variant="secondary" disabled={pending}>
                    Save
                  </Button>
                  <Button
                    type="submit"
                    variant="danger"
                    formAction={(fd) => startTransition(() => deleteProductAction(fd))}
                    disabled={pending}
                  >
                    Delete
                  </Button>
                </div>
              </form>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
