import { FIELDS, type Claim, type Fact, type Field } from "./types";

export type RawClaim = { field: Field; location: string | null; claim: Claim };

const PER_LOCATION: Field[] = ["insured_value", "year_built"];
const key = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

/** Turns what a document says into a value we can compare. Returns null if it isn't a valid one. */
export function normalise(field: Field, raw: string): string | number | null {
  const text = raw.trim();
  if (!text) return null;
  switch (field) {
    case "insured_value": {
      const m = /^(?:US)?\$?\s*(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?\s*(m|million|k|thousand)?$/i.exec(text);
      if (!m) return null;
      const unit = { m: 1e6, million: 1e6, k: 1e3, thousand: 1e3 }[(m[3] ?? "").toLowerCase()] ?? 1;
      const n = Math.round(Number(m[1]!.replaceAll(",", "") + (m[2] ?? "")) * unit);
      return n > 0 ? n : null;
    }
    case "claims": return /^\d{1,3}$/.test(text) ? Number(text) : null;
    case "year_built": return /^(1[6-9]|20)\d{2}$/.test(text) ? Number(text) : null;
    case "start_date": {
      const d = new Date(`${text}T00:00:00Z`);
      return /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(d.getTime()) && d.toISOString().startsWith(text) ? text : null;
    }
    default: return text.replace(/\s+/g, " ");
  }
}

/**
 * Groups claims into facts. Nothing is chosen when documents disagree: every value stays, with its source.
 * Claims whose quote could not be found are kept but never settle a fact.
 */
export function buildFacts(raw: RawClaim[]): Fact[] {
  const locations = new Map<string, string>();
  for (const r of raw) if (r.location) locations.set(key(r.location), locations.get(key(r.location)) ?? r.location.trim());

  const make = (field: Field, location: string | null): Fact => {
    const claims = raw.filter((r) => r.field === field && (location === null ? r.location === null : r.location !== null && key(r.location) === key(location))).map((r) => r.claim);
    const values = new Set(claims.filter((c) => c.proof !== "not_found").map((c) => typeof c.value === "string" ? key(c.value) : c.value));
    // A different wording of the business isn't a conflict in code. The Checker agent looks at meaning.
    const status = claims.length === 0 ? "missing" : values.size > 1 && field !== "business" ? "conflict" : "needs_check";
    return { field, location, status, claims, settled: null };
  };

  return FIELDS.flatMap((field) => {
    if (!PER_LOCATION.includes(field)) return [make(field, null)];
    const facts = [...locations.values()].map((l) => make(field, l));
    const whole = make(field, null);
    // A stated total sits beside the per-location values so the two can be compared.
    return whole.claims.length || facts.length === 0 ? [...facts, whole] : facts;
  });
}

export type TotalCheck =
  | { state: "agrees"; total: number }
  | { state: "disagrees"; added: number; stated: number[] }
  | { state: "incomplete"; because: string };

/** The total is always added up in code, then compared with any total a document states. */
export function checkTotal(facts: Fact[]): TotalCheck {
  const value = (f: Fact) => {
    if (f.settled) return f.settled.value as number;
    if (f.status !== "needs_check") return null;
    return (f.claims.find((c) => c.proof !== "not_found")?.value as number | undefined) ?? null;
  };
  const parts = facts.filter((f) => f.field === "insured_value" && f.location !== null);
  if (parts.length === 0) return { state: "incomplete", because: "No location values were found" };
  const unknown = parts.filter((f) => value(f) === null);
  if (unknown.length) return { state: "incomplete", because: `No single value for ${unknown.map((f) => f.location).join(", ")}` };
  const added = parts.reduce((sum, f) => sum + value(f)!, 0);
  const whole = facts.find((f) => f.field === "insured_value" && f.location === null);
  const stated = whole?.settled ? [whole.settled.value as number] : [...new Set(whole?.claims.filter((c) => c.proof !== "not_found").map((c) => c.value as number) ?? [])];
  return stated.every((s) => s === added) ? { state: "agrees", total: added } : { state: "disagrees", added, stated };
}
