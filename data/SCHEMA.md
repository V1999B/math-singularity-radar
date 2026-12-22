# Card format

One file per problem: `data/cards/<id>.json`.

```json
{
  "id": "unique-games-conjecture",
  "name": "Unique games conjecture",
  "field": "CS",
  "posed": 2002,
  "posed_by": "Subhash Khot",
  "plain": "What the problem asks, for a curious non-mathematician. At most 45 words, no unexplained jargon.",
  "why": "Why it matters. At most 45 words. Say so if there is no known practical use.",
  "impact": "direct | indirect | theory",
  "status": "accepted | expert | lean | claimed | disputed | partial | open",
  "outcome": "proved | disproved | resolved | null",
  "result": "What exactly was shown, and what it leaves out. At most 60 words. null when open with no claim.",
  "caveat": "The strongest honest reservation. At most 40 words. null if none.",
  "claims": [
    {"who": "...", "model": "... or null", "by": "AI | human+AI | human", "date": "YYYY-MM-DD",
     "scope": "full | variant | partial", "what": "one sentence",
     "links": {"announcement": null, "paper": null, "code": null, "lean": null}}
  ],
  "sources": ["every other URL relied on"],
  "checked": "YYYY-MM-DD"
}
```

## Status

| value | meaning |
|---|---|
| `accepted` | refereed, or broadly accepted by the field |
| `expert` | named independent experts have checked the argument, or published their own version of the proof; an exposition that only presents the original proof, or a repeated Lean check, is not sufficient |
| `lean` | the full statement has a formal proof that a proof checker accepts; no expert acceptance yet |
| `claimed` | a written proof is public, not independently checked |
| `disputed` | a specific, credible objection to the proof or to its formal statement is unresolved |
| `partial` | only a special case or one part of the problem is claimed; the problem itself is open |
| `open` | no credible public claim |

`impact`: `direct` = an algorithm, bound or method people could use; `indirect` = underpins or
informs applied work; `theory` = matters inside mathematics, no known practical use.

## Classes of OpenAI results (`data/openai_families.json`)

The same classes are used in `data/anthropic_statements.json`. For OpenAI they follow its own summary of each family. The proofs were not checked for this classification.

| value | meaning |
|---|---|
| `full` | the summary describes a complete solution of a previously published open problem |
| `part` | a special case, one direction or a weaker form of a named problem |
| `bound` | an improvement of a known quantitative result |
| `theorem` | no previously published named problem was identified |
