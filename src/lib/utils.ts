import { format, startOfDay, endOfDay, subDays, startOfMonth, endOfMonth } from "date-fns";
import type { DateRangeFilter, RateListItem } from "@/lib/db/types";

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(iso: string): string {
  try {
    return format(new Date(iso), "dd MMM yyyy");
  } catch {
    return iso;
  }
}

export function formatDateTime(iso: string): string {
  try {
    return format(new Date(iso), "dd MMM yyyy, hh:mm a");
  } catch {
    return iso;
  }
}

/** True if the given timestamp falls on today's local calendar date. */
export function isRegisteredToday(iso: string, now = new Date()): boolean {
  const d = new Date(iso);
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export function resolveDateRange(filter: DateRangeFilter): { from: Date; to: Date } | null {
  const now = new Date();
  switch (filter.preset) {
    case "today":
      return { from: startOfDay(now), to: endOfDay(now) };
    case "yesterday": {
      const y = subDays(now, 1);
      return { from: startOfDay(y), to: endOfDay(y) };
    }
    case "month":
      return { from: startOfMonth(now), to: endOfMonth(now) };
    case "custom":
      if (!filter.from || !filter.to) return null;
      return {
        from: startOfDay(new Date(filter.from)),
        to: endOfDay(new Date(filter.to)),
      };
    case "all":
    default:
      return null;
  }
}

export function generateReceiptNumber(): string {
  const stamp = format(new Date(), "yyyyMMddHHmmss");
  const rand = Math.floor(Math.random() * 900 + 100);
  return `GG-${stamp}-${rand}`;
}

export function generateId(): string {
  return crypto.randomUUID();
}

const SKIP_LINES =
  /^(service\s*price|price\s*list|glow\s*n?\s*grins|beauty\s*&\s*aesthetics|page\s*\d+|official\s*receipt)/i;

function isCategoryLine(line: string): boolean {
  if (SKIP_LINES.test(line)) return false;
  if (/(?:rs\.?|pkr|₹)\s*[\d,]+/i.test(line)) return false;
  if (/different\s+prices/i.test(line)) return false;
  const letters = line.replace(/[^a-zA-Z]/g, "");
  if (letters.length < 3) return false;
  const upper = (letters.match(/[A-Z]/g) ?? []).length;
  return upper / letters.length >= 0.65;
}

/**
 * Parses Glow & Grins rate-list PDF text.
 * Format: CATEGORY HEADING → ServicePrice → ServiceNameRs. 12,000
 */
export function parseRateListText(text: string): RateListItem[] {
  const normalized = text
    .replace(/\u00a0/g, " ")
    .replace(/GLOW N GRINS\s*[•·]\s*PRICE LIST\s*Page\s*\d+/gi, "\n")
    .replace(/GLOW N GRINS\s*[•·]\s*BEAUTY\s*&\s*AESTHETICS/gi, "\n");

  const lines = normalized
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const results: RateListItem[] = [];
  let category = "General";

  // "Party MakeupRs. 20,000" or "Party Makeup Rs. 20,000" or "Party Makeup - 20000"
  const serviceRe =
    /^(.+?)(?:\s*[-–—|:]\s*|\s*)(?:rs\.?|pkr|₹)\s*([\d,]+(?:\.\d{1,2})?)\s*$/i;
  const plainPriceRe =
    /^(.+?)[\s\-–—|:]+([\d,]+(?:\.\d{1,2})?)\s*$/;

  for (const line of lines) {
    if (SKIP_LINES.test(line)) continue;

    if (isCategoryLine(line)) {
      category = line.replace(/\s+/g, " ").trim();
      continue;
    }

    if (/different\s+prices/i.test(line)) continue;

    let m = line.match(serviceRe);
    if (!m) {
      m = line.match(plainPriceRe);
      if (m && !/\d/.test(m[2])) continue;
    }
    if (!m) continue;

    const name = m[1]
      .replace(/^\d+[\).\-\s]+/, "")
      .replace(/\s+/g, " ")
      .trim();
    const price = Number(m[2].replace(/,/g, ""));
    if (!name || name.length < 2 || !Number.isFinite(price) || price < 0) continue;
    if (/^(service|price|name)$/i.test(name)) continue;

    results.push({ category, name, price });
  }

  if (results.length > 0) return results;

  // Fallback: some PDFs extract as large merged text blocks, not line-separated rows.
  // Parse globally by finding category markers and service+price pairs in sequence.
  return parseRateListTextLoose(normalized);
}

function parseRateListTextLoose(text: string): RateListItem[] {
  const compact = text.replace(/\s+/g, " ").trim();

  const categories: Array<{ at: number; name: string }> = [];
  const catWithHeaderRe = /([A-Z][A-Z/&,\-\s]{3,}?)\s+ServicePrice/g;
  for (const m of compact.matchAll(catWithHeaderRe)) {
    const name = (m[1] ?? "").trim();
    if (isLikelyCategory(name)) {
      categories.push({ at: m.index ?? 0, name });
    }
  }

  const serviceRe =
    /([A-Za-z][A-Za-z0-9+&()\/,\-–—\s]{1,100}?)(?:Rs\.?|PKR|₹)\s*([\d,]+(?:\.\d{1,2})?)/gi;
  const out: RateListItem[] = [];

  for (const m of compact.matchAll(serviceRe)) {
    const at = m.index ?? 0;
    const name = (m[1] ?? "")
      .replace(/\s+/g, " ")
      .replace(/^[-–—:|\s]+/, "")
      .trim();
    const price = Number((m[2] ?? "").replace(/,/g, ""));
    if (!name || !Number.isFinite(price) || price < 0) continue;

    let category = "General";
    for (const c of categories) {
      if (c.at <= at) category = c.name;
      else break;
    }

    if (
      /^(service|price|name|glow n grins|price list|beauty & aesthetics)$/i.test(name)
    ) {
      continue;
    }
    if (/different prices/i.test(name)) continue;

    out.push({ category, name, price });
  }

  const dedup = new Map<string, RateListItem>();
  for (const item of out) {
    const key = `${item.category.toLowerCase()}::${item.name.toLowerCase()}`;
    if (!dedup.has(key)) dedup.set(key, item);
  }
  return [...dedup.values()];
}

function isLikelyCategory(value: string): boolean {
  const v = value.replace(/\s+/g, " ").trim();
  if (!v) return false;
  if (
    /^(service\s*price|price\s*list|glow\s*n?\s*grins|beauty\s*&\s*aesthetics|page\s*\d+)$/i.test(
      v
    )
  ) {
    return false;
  }
  if (/(?:rs\.?|pkr|₹)\s*[\d,]+/i.test(v)) return false;
  const letters = v.replace(/[^a-zA-Z]/g, "");
  if (letters.length < 3) return false;
  const upper = (letters.match(/[A-Z]/g) ?? []).length;
  return upper / letters.length >= 0.65;
}

export function groupProceduresByCategory<T extends { category: string; name: string }>(
  procedures: T[]
): { category: string; items: T[] }[] {
  const map = new Map<string, T[]>();
  for (const p of procedures) {
    const key = p.category?.trim() || "General";
    const list = map.get(key) ?? [];
    list.push(p);
    map.set(key, list);
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([category, items]) => ({
      category,
      items: [...items].sort((x, y) => x.name.localeCompare(y.name)),
    }));
}
