// Runs the real Reader on one sample. Usage: npm run read -- delmar-print-works
import { checkTotal } from "../lib/facts";
import { read } from "../lib/agents/reader";
import { loadSubmission } from "../lib/submission";

const slug = process.argv[2] ?? "delmar-print-works";
const { docs, unread } = await loadSubmission(`samples/${slug}`);
const { facts, rejected, model, usage } = await read(docs);

for (const f of facts) {
  console.log(`\n${f.field}${f.location ? ` (${f.location})` : ""}: ${f.status}`);
  for (const c of f.claims) console.log(`  ${c.value}  [${c.proof}]  ${c.source.document} ${c.source.cell ?? (c.source.page ? `page ${c.source.page}` : "")}  "${c.source.quote}"`);
}
console.log("\nTotal:", checkTotal(facts));
if (unread.length) console.log("Could not open:", unread);
if (rejected.length) console.log("Set aside:", rejected);
console.log(`\n${model}: ${usage.inputTokens} tokens in, ${usage.outputTokens} out, about $${usage.costUsd.toFixed(3)}`);
