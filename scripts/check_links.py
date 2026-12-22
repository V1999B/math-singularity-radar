#!/usr/bin/env python3
"""Check every link in docs/data.json. Links into cloned GitHub repos are checked on disk, the rest over HTTPS.

usage: check_links.py [--clone owner/repo=DIR ...]
Prints broken links (404/410) and, separately, those a site would not let us check.
"""
import argparse, collections, concurrent.futures as cf, json, pathlib, re, urllib.error, urllib.parse, urllib.request

a = argparse.ArgumentParser()
a.add_argument("--clone", action="append", default=[])
clones = dict(c.split("=", 1) for c in a.parse_args().clone)
where = collections.defaultdict(set)
for p in json.loads((pathlib.Path(__file__).parent.parent / "docs/data.json").read_text())["problems"]:
    for u in [*(p.get("sources") or []), *(v for c in p["claims"] for v in c["links"].values())]:
        if u:
            where[u.split("#")[0]].add(p["id"])


def check(u):
    m = re.match(r"https://github\.com/([^/]+/[^/]+)(?:/(?:blob|tree)/[^/]+/(.*))?$", u.rstrip("/"))
    if m and m[1] in clones:
        return 200 if (pathlib.Path(clones[m[1]]) / urllib.parse.unquote(m[2] or "")).exists() else 404
    req = urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0 (link check)", "Range": "bytes=0-0"})
    try:
        with urllib.request.urlopen(req, timeout=12) as r:
            return r.status
    except urllib.error.HTTPError as e:
        return e.code
    except Exception as e:
        return type(e).__name__


with cf.ThreadPoolExecutor(16) as ex:
    res = dict(zip(where, ex.map(check, where)))
print(len(res), "links", collections.Counter("ok" if r in (200, 206) else str(r) for r in res.values()))
for want, title in ((lambda r: r in (404, 410), "BROKEN"), (lambda r: r not in (200, 206, 404, 410), "UNCHECKED")):
    for u, r in res.items():
        if want(r):
            print(title, r, u, *sorted(where[u])[:3])
