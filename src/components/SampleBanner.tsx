import { isSampleMode } from "@/lib/db";

export async function SampleBanner() {
  if (!isSampleMode()) return null;

  return (
    <div className="no-print w-full bg-gold/15 border-b border-gold/30 text-ink px-4 py-2 text-center text-sm">
      <strong>Sample data mode</strong> — Supabase env vars are missing. Changes are stored locally
      in <code className="mx-1 rounded bg-white/70 px-1">.data/sample-db.json</code>. Add
      Supabase credentials to use a real database.
    </div>
  );
}
