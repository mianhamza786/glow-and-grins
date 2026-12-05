import Link from "next/link";
import { Logo } from "@/components/Logo";
import { LoginForm } from "@/components/LoginForm";
import { SampleBanner } from "@/components/SampleBanner";
import { Card } from "@/components/ui";
import type { UserRole } from "@/lib/db/types";
import { isSampleMode } from "@/lib/db";

const copy: Record<UserRole, { title: string; hint?: string }> = {
  reception: {
    title: "Reception Login",
    hint: "Sample: reception / reception123",
  },
  admin: {
    title: "Admin Login",
    hint: "Sample: admin / admin123",
  },
  doctor: {
    title: "Doctor Login",
    hint: "Sample: drsara / doctor123 (or accounts created by Admin)",
  },
};

export async function LoginPage({ role }: { role: UserRole }) {
  const sample = isSampleMode();
  const meta = copy[role];

  return (
    <div className="min-h-screen">
      <SampleBanner />
      <div className="mx-auto flex min-h-[calc(100vh-2.5rem)] max-w-md flex-col justify-center px-4 py-10">
        <Link href="/" className="mb-8 flex justify-center">
          <Logo size="lg" />
        </Link>
        <Card className="animate-fade-up">
          <h1 className="font-display text-3xl text-ink">{meta.title}</h1>
          <p className="mt-1 mb-6 text-sm text-muted">Secure access for Glow &amp; Grins staff.</p>
          <LoginForm role={role} hint={sample ? meta.hint : undefined} />
        </Card>
      </div>
    </div>
  );
}
