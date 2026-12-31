// Runs on the real sample files with stand-in answers from Claude, so it needs no API key.
import { describe, expect, it } from "vitest";
import { checkAnswer, ReaderAnswer } from "../lib/agents/reader";
import { ask, AgentError } from "../lib/agents/claude";
import { checkTotal, normalise } from "../lib/facts";
import { prove } from "../lib/proof";
import { loadSubmission } from "../lib/submission";

type Item = ReaderAnswer["found"][number];
const cell = (field: Item["field"], location: string, value: string, c: string, quote = value): Item => ({ field, location, value, document: "locations.xlsx", page: null, cell: `Locations!${c}`, quote });
const page = (field: Item["field"], value: string, document: string, quote: string): Item => ({ field, location: null, value, document, page: 1, cell: null, quote });
const load = async (slug: string) => (await loadSubmission(`samples/${slug}`)).docs;

describe("Delmar Print Works", async () => {
  const docs = await load("delmar-print-works");
  const { facts } = checkAnswer(docs, { found: [
    page("insured", "Delmar Print Works", "application.pdf", "Delmar Print Works"),
    cell("insured_value", "Dayton", "7200000", "E2"), cell("insured_value", "Toledo", "6100000", "E3"), cell("insured_value", "Akron", "5100000", "E4"),
    page("insured_value", "$18,400,000", "application.pdf", "$18,400,000"),
    page("claims", "1", "claims-history.pdf", "Total claims in period: 1"),
    page("start_date", "2027-03-01", "covering-note.pdf", "Cover is needed from March 1, 2027"),
  ] });
  it("finds every quote", () => expect(facts.flatMap((f) => f.claims).map((c) => c.proof)).toEqual(Array(7).fill("found")));
  it("adds up to $18.4M", () => expect(checkTotal(facts)).toEqual({ state: "agrees", total: 18_400_000 }));
  it("shows year built as missing for all three", () => {
    const years = facts.filter((f) => f.field === "year_built");
    expect(years.map((f) => [f.location, f.status])).toEqual([["Dayton", "missing"], ["Toledo", "missing"], ["Akron", "missing"]]);
  });
  it("does not trust invented quotes, wrong cells or partial numbers", () => {
    const at = (s: object) => prove(docs, { document: "application.pdf", page: 1, cell: null, quote: "", ...s });
    expect(at({ quote: "Built in 1998" })).toBe("not_found");
    expect(at({ quote: "$18,400" })).toBe("not_found");
    expect(at({ quote: "$18,400,000", page: 2 })).toBe("not_found");
    expect(at({ document: "locations.xlsx", page: null, cell: "Locations!E3", quote: "7200000" })).toBe("not_found");
  });
});

describe("Tolland Furniture", async () => {
  const docs = await load("tolland-furniture");
  const { facts } = checkAnswer(docs, { found: [
    page("insured_value", "$9,400,000", "application.pdf", "$9,400,000"),
    cell("insured_value", "Fort Wayne", "7300000", "F5"), cell("insured_value", "Muncie", "4800000", "F6"),
    page("claims", "2", "claims-history-scan.pdf", "Claims in the last five years: 2"),
  ] });
  it("keeps both totals", () => expect(checkTotal(facts)).toEqual({ state: "disagrees", added: 12_100_000, stated: [9_400_000] }));
  it("sends the scanned page to a person", () => expect(facts.find((f) => f.field === "claims")!.claims[0]!.proof).toBe("unreadable"));
});

it("reads values strictly", () => {
  expect(normalise("insured_value", "$7.2M")).toBe(7_200_000);
  expect(normalise("insured_value", "about 7 million")).toBeNull();
  expect(normalise("start_date", "2027-02-30")).toBeNull();
  expect(normalise("claims", "none")).toBeNull();
});

describe("asking Claude", () => {
  const fake = (reply: object) => ({ beta: { messages: { parse: async () => reply } } }) as never;
  const run = (reply: object) => ask({ system: "", content: [], schema: ReaderAnswer, client: fake(reply) });
  it("rejects a cut-off or refused answer", async () => {
    await expect(run({ stop_reason: "max_tokens", parsed_output: { found: [] } })).rejects.toThrow(AgentError);
    await expect(run({ stop_reason: "refusal", parsed_output: null })).rejects.toThrow(AgentError);
  });
});
