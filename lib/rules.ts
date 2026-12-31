import type { Industry } from "./types";

export type Check =
  | { kind: "stateIn"; states: string[] }
  | { kind: "industryIn"; industries: Industry[] }
  | { kind: "builtBefore"; year: number; onlyIndustry?: Industry }
  | { kind: "claimsMoreThan"; count: number };
export type Rule = { id: string; text: string; check: Check };
export type GuideVersion = { version: string; effectiveFrom: string; rules: Rule[] };

/** Only facts a person has confirmed belong here. null means not known yet. */
export type RuleFacts = {
  industry: Industry | null;
  claims: number | null;
  locations: { name: string; state: string | null; yearBuilt: number | null }[];
};
export type RuleResult = { ruleId: string; ruleText: string; guideVersion: string; result: "ok" | "refer" | "cannot_check"; because: string };

export function checkRules(guide: GuideVersion, facts: RuleFacts): RuleResult[] {
  return guide.rules.map((rule) => ({ ruleId: rule.id, ruleText: rule.text, guideVersion: guide.version, ...run(rule.check, facts) }));
}

type Outcome = Pick<RuleResult, "result" | "because">;
const ok = (because: string): Outcome => ({ result: "ok", because });
const refer = (because: string): Outcome => ({ result: "refer", because });
const unknown = (because: string): Outcome => ({ result: "cannot_check", because });

function run(check: Check, f: RuleFacts): Outcome {
  switch (check.kind) {
    case "industryIn":
      if (f.industry === null) return unknown("The industry is not confirmed");
      return check.industries.includes(f.industry) ? ok("Accepted industry") : refer("Industry is not on the accepted list");
    case "claimsMoreThan":
      if (f.claims === null) return unknown("The number of claims is not confirmed");
      return f.claims > check.count ? refer(`${f.claims} claims`) : ok(`${f.claims} ${f.claims === 1 ? "claim" : "claims"}`);
    case "stateIn":
      return perLocation(f, (l) => l.state === null ? null : !check.states.includes(l.state), (l) => `${l.name} is in ${l.state}`, "state");
    case "builtBefore":
      if (check.onlyIndustry) {
        if (f.industry === null) return unknown("The industry is not confirmed");
        if (f.industry !== check.onlyIndustry) return ok("Does not apply to this industry");
      }
      return perLocation(f, (l) => l.yearBuilt === null ? null : l.yearBuilt < check.year, (l) => `${l.name} was built in ${l.yearBuilt}`, "year built");
  }
}

type Loc = RuleFacts["locations"][number];
/** One location that breaks a rule is enough to refer, even if others are still unknown. */
function perLocation(f: RuleFacts, breaks: (l: Loc) => boolean | null, describe: (l: Loc) => string, what: string): Outcome {
  if (f.locations.length === 0) return unknown("No locations are confirmed");
  const broken = f.locations.filter((l) => breaks(l) === true);
  if (broken.length) return refer(broken.map(describe).join("; "));
  const missing = f.locations.filter((l) => breaks(l) === null);
  if (missing.length) return unknown(`No confirmed ${what} for ${missing.map((l) => l.name).join(", ")}`);
  return ok("All locations pass");
}
