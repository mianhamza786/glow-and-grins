import Link from "next/link";
import { Logo } from "@/components/Logo";
import { SampleBanner } from "@/components/SampleBanner";
import { logoutAction } from "@/lib/auth/actions";
import type { SessionUser } from "@/lib/db/types";
import { Button } from "./ui";

export async function DashboardShell({
  user,
  title,
  nav,
  children,
}: {
  user: SessionUser;
  title: string;
  nav: { href: string; label: string }[];
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen">
      <SampleBanner />
      <header className="no-print sticky top-0 z-40 border-b border-line/80 bg-cream/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 md:px-6">
          <div className="flex items-center gap-6">
            <Logo size="sm" />
            <div className="hidden h-8 w-px bg-line md:block" />
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-muted">{title}</p>
              <p className="text-sm text-ink">{user.displayName}</p>
            </div>
          </div>
          <nav className="flex flex-wrap items-center gap-1">
            {nav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-3 py-2 text-sm text-muted transition hover:bg-blush/50 hover:text-ink"
              >
                {item.label}
              </Link>
            ))}
            <form action={logoutAction}>
              <Button type="submit" variant="ghost" className="text-rose-dark">
                Sign out
              </Button>
            </form>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 md:px-6 md:py-8">{children}</main>
    </div>
  );
}
