import { createHash } from "node:crypto";

export type AuditEvent = {
  seq: number;
  at: string;
  /** A person's name, an agent such as "Reader", or "System". */
  actor: string;
  action: string;
  detail: Record<string, unknown>;
  prevHash: string;
  hash: string;
};
type Unsealed = Omit<AuditEvent, "hash">;

/** Same content always gives the same text, whatever order a database returns keys in. */
function stable(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map((x) => stable(x === undefined ? null : x)).join(",")}]`;
  if (v && typeof v === "object")
    return `{${Object.entries(v).filter(([, x]) => x !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => `${JSON.stringify(k)}:${stable(x)}`).join(",")}}`;
  return JSON.stringify(v) ?? "null";
}
const seal = (e: Unsealed) => createHash("sha256").update(stable(e)).digest("hex");

/** Returns a new list with one more event. Existing events are never touched. */
export function append(events: readonly AuditEvent[], e: Pick<AuditEvent, "at" | "actor" | "action" | "detail">): AuditEvent[] {
  const last = events.at(-1);
  const next: Unsealed = { at: e.at, actor: e.actor, action: e.action, detail: structuredClone(e.detail), seq: (last?.seq ?? 0) + 1, prevHash: last?.hash ?? "" };
  return [...events, { ...next, hash: seal(next) }];
}

/**
 * Returns the seq of the first event that was changed, removed or reordered, or null if none was.
 * It cannot notice events cut from the very end, or a full rewrite by someone who recalculates every hash.
 */
export function firstBroken(events: readonly AuditEvent[]): number | null {
  let prev = "";
  for (const [i, e] of events.entries()) {
    const { hash, ...rest } = e;
    if (e.seq !== i + 1 || e.prevHash !== prev || seal(rest) !== hash) return i + 1;
    prev = hash;
  }
  return null;
}
