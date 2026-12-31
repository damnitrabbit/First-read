# First Read

First Read helps the submissions team at Tarnfield Commercial Insurance (a fictional client) get from a broker's email to a decision. AI agents do the first read. People check the facts and make every decision, and each step is recorded.

**Status: in progress.** The core rules and the first agent, the Reader, are written. The Reader has not yet been run against the live Claude API. There is no app to open yet.

## How it works

| Part | Done by | State |
|---|---|---|
| Copy facts out of documents, each with its page or cell and exact words | Reader agent (Claude) | Written, tested with stand-in answers |
| Check that the quoted words are really there | Code | Working |
| Add up values and compare them with stated totals | Code | Working |
| Check facts against the appetite guide | Code | Working |
| Decide who has authority | Code | Working |
| Keep a history where changes can be noticed | Code | Working, not yet saved to a database |
| Look for gaps and conflicts in meaning | Checker agent | Not started |
| Point out unclear appetite cases | Guide agent | Not started |
| Draft the broker email and summary | Writer agent | Not started |
| Screens, sign-in and database | App | Not started |

When documents disagree, First Read keeps every value with its source and a person chooses. If a page is a picture with no readable text, code can't check the quote, so a person must.

## Run it

Needs Node 20 or later.

```bash
npm install
npm test
```

To run the real Reader, set `ANTHROPIC_API_KEY`, then:

```bash
npm run read -- delmar-print-works
```

The other samples are `tolland-furniture` and `kessler-machine-shop`. `npm run samples` rebuilds them; it needs Python with reportlab, openpyxl and Pillow, plus poppler.

## Assumptions

- The appetite guide in `data/appetite-guide.ts` is a short stand-in for Tarnfield's 22 pages. We wrote every rule in it.
- All companies, people and documents are fictional.
- Authority limits are inclusive: a file of exactly $10M stays with an underwriter, and exactly $50M with a senior underwriter.
- A file that breaks an appetite rule needs at least a senior underwriter, whatever its size.
- A disagreement over total value stops routing only if the possible totals lead to different people.

## Data

Documents are sent to Claude (Opus 5.6), which requires Anthropic to retain data for 30 days. If the model declines a request, the API may retry it on another Claude model. This repository contains only made-up data.
