"use client";

import { useState, useTransition } from "react";
import { uploadRateListAction } from "@/app/actions/admin";
import { Button, Card, Label, SectionTitle } from "./ui";

export function RateListUpload() {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <Card className="animate-fade-up max-w-2xl">
      <SectionTitle
        title="Upload Rate List PDF"
        subtitle="Detects main categories (MAKEUP & BRIDAL, FACIALS, …) and imports each service under its category. Replaces the current procedure list."
      />
      <form
        className="space-y-4"
        action={(fd) => {
          setMessage(null);
          setError(null);
          startTransition(async () => {
            const result = await uploadRateListAction(fd);
            if (result.error) setError(result.error);
            if (result.message) setMessage(result.message);
          });
        }}
      >
        <div>
          <Label>PDF File</Label>
          <input
            name="file"
            type="file"
            accept="application/pdf,.pdf"
            required
            className="block w-full text-sm text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-blush file:px-3 file:py-2 file:text-rose-dark"
          />
        </div>
        <p className="text-xs text-muted">
          Expected format: category heading in caps, then lines like{" "}
          <code>Party Makeup Rs. 20,000</code>.
        </p>
        <Button type="submit" disabled={pending}>
          {pending ? "Extracting categories…" : "Upload & Import by Category"}
        </Button>
        {message ? (
          <p className="rounded-lg bg-success/10 px-3 py-2 text-sm text-success">{message}</p>
        ) : null}
        {error ? (
          <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>
        ) : null}
      </form>
    </Card>
  );
}
