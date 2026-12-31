import { describe, expect, it } from "vitest";
import { guide } from "../data/appetite-guide";
import { append, firstBroken, type AuditEvent } from "../lib/audit";
import { hasAuthority, roleForConflict, roleForValue, roleNeeded } from "../lib/authority";
import { checkRules, type RuleFacts } from "../lib/rules";

describe("authority", () => {
  it.each([
    [10_000_000, "underwriter"], [10_000_001, "senior_underwriter"],
    [50_000_000, "senior_underwriter"], [50_000_001, "chief_underwriting_officer"], [65_000_000, "chief_underwriting_officer"],
  ])("%i goes to %s", (total, role) => expect(roleForValue(total)).toBe(role));
  it("raises a small file that breaks a rule", () => {
    expect(roleNeeded(8_000_000, true)).toBe("senior_underwriter");
    expect(roleNeeded(8_000_000, false)).toBe("underwriter");
    expect(roleNeeded(65_000_000, true)).toBe("chief_underwriting_officer");
  });
  it("never lets an assistant decide", () => expect(hasAuthority("assistant", "underwriter")).toBe(false));
  it("blocks routing only when a conflict crosses a limit", () => {
    expect(roleForConflict([9_400_000, 12_100_000])).toBeNull();
    expect(roleForConflict([12_000_000, 13_000_000])).toBe("senior_underwriter");
  });
  it("refuses a missing total", () => expect(() => roleForValue(NaN)).toThrow());
});

describe("appetite rules", () => {
  const delmar = (akron: number | null): RuleFacts => ({ industry: "commercial_printing", claims: 1, locations: [
    { name: "Dayton", state: "OH", yearBuilt: 1998 }, { name: "Akron", state: "OH", yearBuilt: akron }] });
  const result = (version: string, f: RuleFacts, id: string) => checkRules(guide(version), f).find((r) => r.ruleId === id)?.result;
  it("cannot check a missing year, rather than passing it", () => expect(result("1.1", delmar(null), "3.1")).toBe("cannot_check"));
  it("applies the guide version it is given", () => {
    expect(checkRules(guide("1.0"), delmar(1987)).every((r) => r.result === "ok")).toBe(true);
    expect(result("1.1", delmar(1987), "3.2")).toBe("refer");
  });
  it("refers a rule break even if another location is unknown", () => {
    const f = delmar(1931); f.locations[0]!.yearBuilt = null;
    expect(result("1.1", f, "3.1")).toBe("refer");
  });
});

describe("audit history", () => {
  const log = ["received", "read", "decided"].reduce<AuditEvent[]>((l, action) => append(l, { at: "2027-01-04T09:00:00Z", actor: "Reader", action, detail: { b: 1, a: [2] } }), []);
  it("is intact, even after a trip through a database", () => expect(firstBroken(JSON.parse(JSON.stringify(log)))).toBeNull());
  it("notices a changed event", () => { const l = structuredClone(log); l[1]!.detail.b = 2; expect(firstBroken(l)).toBe(2); });
  it("notices a removed event", () => expect(firstBroken([log[0]!, log[2]!])).toBe(2));
});
