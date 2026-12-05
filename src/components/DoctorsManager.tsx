"use client";

import { useState, useTransition } from "react";
import {
  createDoctorAction,
  deleteDoctorAction,
  updateDoctorAction,
} from "@/app/actions/admin";
import type { Doctor } from "@/lib/db/types";
import { Button, Card, EmptyState, Input, Label, SectionTitle } from "./ui";

export function DoctorsManager({ doctors }: { doctors: Doctor[] }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <Card className="animate-fade-up">
        <SectionTitle
          title="Add Doctor"
          subtitle="Creates the doctor profile and a secure doctor login."
        />
        <form
          className="grid gap-4 md:grid-cols-2"
          action={(fd) => {
            setError(null);
            startTransition(async () => {
              const result = await createDoctorAction(fd);
              if (result?.error) setError(result.error);
            });
          }}
        >
          <div>
            <Label>Name</Label>
            <Input name="name" required placeholder="Dr. Name" />
          </div>
          <div>
            <Label>Specialty</Label>
            <Input name="specialty" required placeholder="Aesthetic Dermatology" />
          </div>
          <div>
            <Label>Phone</Label>
            <Input name="phone" required placeholder="03XX-XXXXXXX" />
          </div>
          <div>
            <Label>Login Username</Label>
            <Input name="username" required placeholder="drname" autoComplete="off" />
          </div>
          <div>
            <Label>Login Password</Label>
            <Input
              name="password"
              type="password"
              required
              minLength={6}
              placeholder="Min 6 characters"
              autoComplete="new-password"
            />
          </div>
          <div className="flex items-end">
            <Button type="submit" disabled={pending}>
              Create Doctor + Login
            </Button>
          </div>
        </form>
        {error ? (
          <p className="mt-3 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>
        ) : null}
      </Card>

      <Card>
        <SectionTitle title="Doctors" />
        {doctors.length === 0 ? (
          <EmptyState message="No doctors yet." />
        ) : (
          <div className="space-y-3">
            {doctors.map((d) => (
              <form
                key={d.id}
                className="grid gap-3 rounded-xl border border-line bg-white/60 p-3 md:grid-cols-4"
                action={(fd) => startTransition(() => updateDoctorAction(fd))}
              >
                <input type="hidden" name="id" value={d.id} />
                <Input name="name" defaultValue={d.name} required />
                <Input name="specialty" defaultValue={d.specialty} required />
                <Input name="phone" defaultValue={d.phone} required />
                <div className="flex gap-2">
                  <Button type="submit" variant="secondary" disabled={pending}>
                    Save
                  </Button>
                  <Button
                    type="submit"
                    variant="danger"
                    formAction={(fd) => startTransition(() => deleteDoctorAction(fd))}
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
