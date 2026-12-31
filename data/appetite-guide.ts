import type { GuideVersion } from "../lib/rules";

// A stand-in for Tarnfield's 22-page guide. Every rule here is our assumption.
// Every rule leads to "refer": Tarnfield refers all exceptions, and nothing is declined automatically.
const v1: GuideVersion = {
  version: "1.0",
  effectiveFrom: "2026-10-01",
  rules: [
    { id: "1.1", text: "We insure businesses in Ohio, Indiana, Pennsylvania, Michigan, Illinois and Kentucky. Refer any other state.", check: { kind: "stateIn", states: ["OH", "IN", "PA", "MI", "IL", "KY"] } },
    { id: "2.1", text: "We insure commercial printing, furniture manufacturing, machine shops, warehousing, self storage, hotels and food production. Refer any other industry.", check: { kind: "industryIn", industries: ["commercial_printing", "furniture_manufacturing", "machine_shop", "warehousing", "self_storage", "hotel", "food_production"] } },
    { id: "3.1", text: "Refer any building built before 1940.", check: { kind: "builtBefore", year: 1940 } },
    { id: "4.1", text: "Refer any business with more than three claims in the last five years.", check: { kind: "claimsMoreThan", count: 3 } },
  ],
};

const v1_1: GuideVersion = {
  version: "1.1",
  effectiveFrom: "2027-01-01",
  rules: [
    ...v1.rules,
    { id: "3.2", text: "Refer commercial printing in any building built before 1990.", check: { kind: "builtBefore", year: 1990, onlyIndustry: "commercial_printing" } },
  ],
};

export const guideVersions: GuideVersion[] = [v1, v1_1];
export const guide = (version: string) => {
  const found = guideVersions.find((g) => g.version === version);
  if (!found) throw new Error(`No appetite guide version ${version}`);
  return found;
};
