import type { Role } from "./types";

export type Decider = Exclude<Role, "assistant">;
/** Lowest authority first. Limits are inclusive: "up to $10 million" includes exactly $10M. */
export const LIMITS: { role: Decider; limit: number }[] = [
  { role: "underwriter", limit: 10_000_000 },
  { role: "senior_underwriter", limit: 50_000_000 },
  { role: "chief_underwriting_officer", limit: Infinity },
];
const rank = (role: Role) => LIMITS.findIndex((l) => l.role === role); // assistant is -1

export function roleForValue(total: number): Decider {
  if (!Number.isFinite(total) || total <= 0) throw new Error("Total insured value must be a positive number");
  return LIMITS.find((l) => total <= l.limit)!.role;
}

/** Assumption: a file that breaks an appetite rule needs at least a senior underwriter, at any size. */
export function roleNeeded(total: number, breaksRule: boolean): Decider {
  const byValue = roleForValue(total);
  return breaksRule && rank(byValue) < rank("senior_underwriter") ? "senior_underwriter" : byValue;
}

export const hasAuthority = (role: Role, needed: Decider) => rank(role) >= rank(needed);

/**
 * When documents disagree on the total, routing can still go ahead if every
 * possible total leads to the same person. Returns null if it can't.
 */
export function roleForConflict(totals: number[]): Decider | null {
  const roles = new Set(totals.map(roleForValue));
  return roles.size === 1 ? [...roles][0]! : null;
}
