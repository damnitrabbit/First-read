import type { Doc } from "./documents";
import type { Proof, Source } from "./types";

const tidy = (s: string) => s.normalize("NFKC").toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2010-\u2015]/g, "-").replace(/\s+/g, " ").trim();
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Whole words and numbers only, so "$8,000" is never found inside "$8,000,000". */
const contains = (text: string, quote: string) =>
  new RegExp(`(?<![\\p{L}\\p{N}]|\\d[.,])${escape(quote)}(?![\\p{L}\\p{N}]|[.,]\\d)`, "u").test(text);

/** Checks in code that the quoted words really are where the Reader said they were. */
export function prove(docs: Doc[], s: Source): Proof {
  const doc = docs.find((d) => d.name === s.document);
  const quote = tidy(s.quote);
  if (!doc || !quote) return "not_found";
  if (doc.kind === "text") return contains(tidy(doc.text), quote) ? "found" : "not_found";
  if (doc.kind === "sheet") return s.cell && doc.cells[s.cell] !== undefined && tidy(doc.cells[s.cell]!) === quote ? "found" : "not_found";
  const page = s.page === null ? undefined : doc.pages[s.page - 1];
  if (page === undefined) return "not_found";
  if (tidy(page) === "") return "unreadable";
  return contains(tidy(page), quote) ? "found" : "not_found";
}
