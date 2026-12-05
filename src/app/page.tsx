import Link from "next/link";
import { Logo } from "@/components/Logo";
import { SampleBanner } from "@/components/SampleBanner";
import { Card } from "@/components/ui";

const portals = [
  {
    href: "/login/reception",
    title: "Reception Login",
    description: "Register patients, sell products, and generate receipts.",
  },
  {
    href: "/login/admin",
    title: "Admin Login",
    description: "Manage procedures, doctors, inventory, and clinic records.",
  },
  {
    href: "/login/doctor",
    title: "Doctor Login",
    description: "View your assigned patients and visit history.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <SampleBanner />
      <section className="relative mx-auto flex min-h-[calc(100vh-2.5rem)] max-w-6xl flex-col justify-center px-4 py-12 md:px-6">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-10 mx-auto h-72 max-w-3xl rounded-full bg-gradient-to-r from-blush-deep/50 via-gold-soft/30 to-blush/40 blur-3xl"
        />

        <div className="relative animate-fade-up text-center">
          <Logo size="hero" className="justify-center" />
          <p className="mx-auto mt-6 max-w-xl text-base text-muted md:text-lg">
            Soft-luxury clinic management for appointments, inventory, and care —
            built for Glow &amp; Grins.
          </p>
        </div>

        <div className="relative mt-12 grid gap-4 md:grid-cols-3 animate-fade-up-delay">
          {portals.map((p) => (
            <Link key={p.href} href={p.href} className="group">
              <Card className="h-full transition duration-300 group-hover:-translate-y-1 group-hover:border-gold/50">
                <p className="text-xs uppercase tracking-[0.18em] text-gold-deep">Portal</p>
                <h2 className="mt-2 font-display text-2xl text-ink">{p.title}</h2>
                <p className="mt-2 text-sm text-muted">{p.description}</p>
                <p className="mt-5 text-sm font-medium text-rose">Enter →</p>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
