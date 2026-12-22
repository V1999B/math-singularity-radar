# Math singularity radar

An open dashboard of long-standing problems in mathematics and computer science for which solutions were announced
in 2026, mostly by AI systems. It records what was shown, how the result was verified, its significance, and what remains open.

Live at <https://math.innolyticsgroup.com>, published by [Innolytics Group](https://innolyticsgroup.com).

- **Radar.** Millennium Prize Problems at the centre, the 100 most-studied problems around them, other named problems outside.
- **Releases.** Every notable release by OpenAI, Anthropic, Google and other groups since October 2025, and the OpenAI and Anthropic collections result by result.
- **Library.** One record per problem, with links to the announcement, paper, code and formal proof.
- **Method.** Definitions, sources and assessments by other authors.

Colour always means one thing: how well the proof has been checked. The definitions are in [data/SCHEMA.md](data/SCHEMA.md).
Cards were written by AI reviewers from the original sources. No mathematician has reviewed them, so please correct them.

## Fix or add a problem

Edit `data/cards/<id>.json` (top 100 and Millennium) or `data/notable.json` (everything else), then run the build.
Releases are in `data/releases.json`, the classification of OpenAI's results in `data/openai_families.json`, the 41
Anthropic number theory statements in `data/anthropic_statements.json`, and
assessments by other authors in `data/overviews.json`.
It stops and lists the problems if an entry breaks the format.

```sh
python3 scripts/build.py                          # cards + sources -> docs/data.json
python3 -m http.server -d docs 8000               # view at http://localhost:8000
```

## Refresh the sources

No AI is involved in this step. It needs Python with PyYAML, and two local clones.

```sh
git clone --depth 1 https://github.com/openai/math ../openai-math
git clone --depth 1 https://github.com/teorth/erdosproblems ../erdosproblems
python3 scripts/ingest.py --openai ../openai-math --erdos ../erdosproblems
```

`git diff data/source` then shows what is new and needs a record. The build stops if OpenAI adds a result that has no
entry in `data/openai_families.json`.

Whether a problem has the status `lean` depends on OpenAI's scope notes in `lean/docs/`, which state what each formal proof
covers. The index `lean/formalization.yaml` is incomplete and is not used.

## Sources

The list of named problems, the ranking of the top 100 (by mentions in papers indexed in zbMATH Open) and the solution
years before 2026 are from Damon Binder's
[Quantifying the mathocalypse](https://defensesindepth.bio/quantifying-the-mathocalypse/) and
[tracker](https://defensesindepth.bio/mathocalypse-tracker/). Results come from
[openai/math](https://github.com/openai/math), [anthropics/formal-math](https://github.com/anthropics/formal-math),
[Google DeepMind](https://github.com/google-deepmind/formal-papers),
[teorth/erdosproblems](https://github.com/teorth/erdosproblems) and [Left to Solve](https://lefttosolve.com).
Some problems were found through [VibeMathed](https://vibemathed.com) (dataset licensed under CC BY 4.0) and then checked in the
original sources; these entries have `"from": "vibemathed"` in `data/notable.json`.

## Third-party data

- `data/source/openai_math.json` contains names and summaries from [openai/math](https://github.com/openai/math), Apache License 2.0, converted to plain text.
- `data/source/erdos.json` is a selection of fields from [teorth/erdosproblems](https://github.com/teorth/erdosproblems), Apache License 2.0.
- `data/source/binder_*.json` contains the problem list, ranking and solution years published by Damon Binder in
  [Quantifying the mathocalypse](https://defensesindepth.bio/quantifying-the-mathocalypse/) and the
  [tracker](https://defensesindepth.bio/mathocalypse-tracker/). Descriptions and notes from these pages are not copied.
- Entries marked `"from": "vibemathed"` were located through [VibeMathed](https://vibemathed.com), CC BY 4.0. Their descriptions were written for this project.

If you are the author of any of this data and would like something changed or removed, please open an issue.

## Licence

Code is under the [MIT License](LICENSE). Project texts and data are under [CC BY 4.0](LICENSE-DATA).
Third-party data in `data/source/` keeps its upstream licences, as listed above.
