import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { loadDocument, type Doc } from "./documents";

export type Email = { broker?: string; from: string; receivedAt: string; subject: string; body: string; attachments: string[] };
export type Unread = { name: string; because: string };

/** Loads an email and its attachments. One bad attachment never stops the others being read. */
export async function loadSubmission(folder: string, file = "email.json") {
  const email = JSON.parse(await readFile(join(folder, file), "utf8")) as Email;
  const docs: Doc[] = [{ kind: "text", name: file === "email.json" ? "email" : "broker-reply", text: `Subject: ${email.subject}\n\n${email.body}` }];
  const unread: Unread[] = [];
  for (const name of email.attachments) {
    try { docs.push(await loadDocument(join(folder, name))); }
    catch (e) { unread.push({ name, because: e instanceof Error ? e.message : "Could not be opened" }); }
  }
  return { email, docs, unread };
}
