"use client";

import { useState, useTransition } from "react";
import { loginAction } from "@/lib/auth/actions";
import type { UserRole } from "@/lib/db/types";
import { Button, Input, Label } from "./ui";

export function LoginForm({
  role,
  hint,
}: {
  role: UserRole;
  hint?: string;
}) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <form
      className="space-y-4"
      action={(fd) => {
        setError(null);
        startTransition(async () => {
          const result = await loginAction(role, fd);
          if (result?.error) setError(result.error);
        });
      }}
    >
      <div>
        <Label>Username</Label>
        <Input name="username" autoComplete="username" required placeholder="Enter username" />
      </div>
      <div>
        <Label>Password</Label>
        <Input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="Enter password"
        />
      </div>
      {hint ? <p className="text-xs text-muted">{hint}</p> : null}
      {error ? (
        <p className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>
      ) : null}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
