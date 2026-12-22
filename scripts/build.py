#!/usr/bin/env python3
"""Merge the reviewed cards and the parsed sources into docs/data.json. Uses no AI.

Stops with a list of problems if a card breaks data/SCHEMA.md.
"""
import collections, datetime, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
STATUS = ["accepted", "expert", "lean", "claimed", "disputed", "partial", "open"]
COUNTED = {"accepted", "expert", "lean", "claimed"}  # in the headline; disputed and partial are not
MILLENNIUM = ["riemann-hypothesis", "p-versus-np", "navier-stokes-regularity", "yang-mills-mass-gap",
              "birch-and-swinnerton-dyer-conjecture", "hodge-conjecture", "poincare-conjecture"]
AREA = {"NT": "Number theory", "AG": "Algebraic geometry", "ALG": "Algebra", "GT": "Algebra",
        "COMB": "Combinatorics", "CS": "Computer science", "AN": "Analysis", "PDE": "Analysis",
        "PROB": "Analysis", "DS": "Analysis", "GEO": "Geometry and topology", "TOP": "Geometry and topology",
        "MP": "Physics and logic", "LOG": "Physics and logic"}
LIMITS = {"plain": 45, "why": 45, "result": 60, "caveat": 40, "one_line": 28}
SLACK = 1.2  # a few words over is not worth a failed build
errors = []


def load(p):
    return json.loads((ROOT / p).read_text())


def check(e, where):
    def bad(msg):
        errors.append(f"{where}: {msg}")
    if e.get("status") not in STATUS:
        bad(f"status {e.get('status')!r}")
    if e.get("field") not in AREA:
        bad(f"field {e.get('field')!r}")
    for k, n in LIMITS.items():
        if len((e.get(k) or "").split()) > n * SLACK:
            bad(f"{k} has {len(e[k].split())} words, limit {n}")
    if e.get("status") not in ("open",) and not (e.get("claims") or e.get("link") or "one_line" in e):
        bad("has a status but no claim")
    urls = [e.get("link"), e.get("lean"), *(e.get("sources") or [])]
    for c in e.get("claims") or []:
        urls += (c.get("links") or {}).values()
        if c.get("date") and not re.fullmatch(r"\d{4}(-\d\d){0,2}", c["date"]):
            bad(f"date {c['date']!r}")
        if c.get("by") not in ("AI", "human+AI", "human"):
            bad(f"by {c.get('by')!r}")
    for u in urls:
        if u and not re.match(r"https?://[^\s]+$", u):
            bad(f"not a URL: {u!r}")


def lead(claims):
    """The claim a row is dated by: the first full one, else the first."""
    full = [c for c in claims if c.get("scope") == "full"] or claims
    return min(full, key=lambda c: c.get("date") or "9999") if full else {}


KINDS = {"collection", "single result", "formalisation", "evaluation", "platform", "update"}
CLASSES = {"full", "part", "bound", "theorem"}


def merge_families(src, known):
    """OpenAI's own index, plus our reading of each result in data/openai_families.json."""
    ours = {f["family"]: f for f in load("data/openai_families.json")}
    rows = []
    for f in src["families"]:
        r = ours.get(f["family"])
        if not r:
            errors.append(f"openai family {f['family']} is new and has no entry in data/openai_families.json")
            continue
        if r["class"] not in CLASSES:
            errors.append(f"openai family {f['family']}: class {r['class']!r}")
        for i in [r["radar"], *r.get("radar_more", [])]:
            if i and i not in known:
                errors.append(f"openai family {f['family']}: unknown problem {i}")
        rows.append({"id": "openai-" + f["family"], "name": f["name"], "subject": f["subject"], "summary": f["summary"],
                     **{k: r.get(k) for k in ("problem", "posed", "posed_by", "class", "plain", "radar", "radar_more",
                                              "note", "outside")},
                     "lean": f["lean_doc"],
                     "papers": [{"t": m["title"], "p": m["path"]} for m in f["manuscripts"]]})
    return rows


def load_statements(families, known):
    """The 41 number theory statements of 7 December 2026."""
    rows = load("data/anthropic_statements.json")
    fam = {f["id"] for f in families}
    for i, s in enumerate(rows, 1):
        where = f"anthropic statement {s['statement']}"
        if s["class"] not in CLASSES:
            errors.append(f"{where}: class {s['class']!r}")
        if s["radar"] and s["radar"] not in known:
            errors.append(f"{where}: unknown problem {s['radar']}")
        if s["openai"] and s["openai"] not in fam:
            errors.append(f"{where}: unknown OpenAI result {s['openai']}")
        s["id"] = f"anthropic-{i:02d}-{s['statement'].lower()}"
    return rows


def main():
    top = load("data/source/binder_top100.json")
    history = load("data/source/binder_history.json")["problems"]
    rank = {p["id"]: p["rank"] for p in top["problems"]}
    papers = {p["id"]: p["papers"] for p in top["problems"]}
    out, seen = [], set()

    for want in MILLENNIUM + [i for i in rank if i not in MILLENNIUM]:
        f = ROOT / f"data/cards/{want}.json"
        if not f.exists():
            errors.append(f"no card for {want}")
            continue
        c = json.loads(f.read_text())
        check(c, want)
        first = lead(c["claims"])
        out.append({**{k: c.get(k) for k in ("id", "name", "posed", "posed_by", "plain", "why", "impact", "status",
                                             "outcome", "result", "caveat", "claims", "sources", "checked")},
                    "area": AREA.get(c["field"]), "ring": 0 if want in MILLENNIUM else 1, "rank": rank.get(want),
                    "papers": papers.get(want), "date": first.get("date"), "by": first.get("by")})
        seen.add(want)

    for n in load("data/notable.json"):
        if n["id"] in seen:
            errors.append(f"duplicate {n['id']}")
            continue
        check(n, "notable/" + n["id"])
        seen.add(n["id"])
        out.append({"id": n["id"], "name": n["name"], "posed": n["posed"], "plain": n["one_line"], "status": n["status"],
                    "outcome": n["outcome"], "area": AREA.get(n["field"]), "ring": 2, "date": n["date"], "by": n["by"],
                    "claims": [{"who": n["who"], "by": n["by"], "date": n["date"], "what": None, "scope": None,
                                "links": {"paper": n["link"], "lean": n["lean"]}}],
                    "sources": [] if n["link"] or n["lean"] else ["https://defensesindepth.bio/quantifying-the-mathocalypse/"]})
    openai_src = load("data/source/openai_math.json")
    families = merge_families(openai_src, seen)
    statements = load_statements(families, seen)
    releases = sorted(load("data/releases.json"), key=lambda r: r["date"])
    for r in releases:
        where = "releases/" + r["id"]
        errors.extend(f"{where}: unknown problem {i}" for i in r["problems"] if i not in seen)
        if r["kind"] not in KINDS:
            errors.append(f"{where}: kind {r['kind']!r}")
        errors.extend(f"{where}: not a URL: {x['url']!r}" for x in r["links"] if not str(x["url"]).startswith("http"))
    if errors:
        sys.exit("\n".join(errors))

    # Timeline: one fixed list of named problems, so years are comparable. 2026 uses our own review.
    review = {p["id"]: p for p in out}
    years = {y: collections.Counter() for y in range(1975, 2027)}
    for p in history:
        r = review.get(p["id"])
        if p["status"] != "O" and p["resolved"] and 1975 <= p["resolved"] < 2026:
            years[p["resolved"]]["accepted"] += 1
        elif r and r["status"] in COUNTED and (r["date"] or "").startswith("2026"):
            years[2026][r["status"]] += 1
    this = sum(years[2026].values())
    back, total = 2026, 0
    while back > 1975 and total + sum(years[back - 1].values()) < this:
        back -= 1
        total += sum(years[back].values())

    hundred = [p for p in out if p.get("rank")]
    o, l, e = openai_src, load("data/source/left_to_solve.json"), load("data/source/erdos.json")
    data = {
        "updated": datetime.date.today().isoformat(), "tracker_as_of": top["as_of"],
        "tracker_count": sum(bool(p.get("date")) for p in top["problems"]), "list_size": len(history),
        "timeline": [{"y": y, **c} for y, c in years.items()],
        "headline": {"this_year": this, "since": back, "earlier_total": total},
        "top100": dict(collections.Counter(p["status"] for p in hundred)),
        "openai": {"manuscripts": sum(len(f["manuscripts"]) for f in o["families"]), "families": len(o["families"])},
        "left_to_solve": l,
        "erdos": {"total": len(e["problems"]),
                  "settled": sum(p["state"] in ("proved", "disproved", "solved") for p in e["problems"])},
        "releases": releases, "families": families, "statements": statements, "overviews": load("data/overviews.json"),
        "problems": out}
    (ROOT / "docs/data.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":"))
                                         .replace('{"id":', '\n{"id":') + "\n")
    print(len(out), "problems;", data["headline"], data["top100"], collections.Counter((p["ring"], p["status"]) for p in out))


main()
