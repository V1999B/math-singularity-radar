#!/usr/bin/env python3
"""Turn the public sources into small, uniform JSON files. Uses no AI.

usage: ingest.py --openai DIR --erdos DIR --out data/source
DIRs are local clones of github.com/openai/math and github.com/teorth/erdosproblems.
Binder's tracker and Left to Solve are fetched over HTTPS.
"""
import argparse, collections, html, json, pathlib, re, subprocess, unicodedata, urllib.request
import yaml

BINDER = "https://defensesindepth.bio/"
LTS = "https://lefttosolve.com/"


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "math-singularity-radar"})
    with urllib.request.urlopen(req, timeout=90) as r:
        return r.read().decode("utf-8")


def script(t, up):
    """Superscript or subscript in Unicode where it exists, otherwise ^(..) or _(..)."""
    t = html.unescape(re.sub(r"<[^>]+>", "", t)).strip()
    table = SUPER if up else SUB
    if t and all(ord(c) in table for c in t):
        return t.translate(table)
    return ("^" if up else "_") + (t if len(t) == 1 else f"({t})")


def clean(s):
    s = re.sub(r"\$`(.+?)`\$", r"\1", s)
    s = re.sub(r"<(sup|sub)>(.*?)</\1>", lambda m: script(m[2], m[1] == "sup"), s)
    s = html.unescape(re.sub(r"<[^>]+>", "", s)).replace("\\ ", " ")
    return re.sub(r"\s+", " ", s).strip()


ACCENT = {'"': "\u0308", "'": "\u0301", "’": "\u0301", "`": "\u0300", "H": "\u030b", "v": "\u030c", "c": "\u0327"}
SYMBOL = {"pi": "π", "mu": "μ", "beta": "β", "ell": "ℓ", "alpha": "α", "infty": "∞", "o": "ø", "log": " log ", "times": "×"}
SUPER = str.maketrans("0123456789n+-−", "⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ⁺⁻⁻")
SUB = str.maketrans("0123456789pn", "₀₁₂₃₄₅₆₇₈₉ₚₙ")
MATHS = {**SYMBOL, "notin": " ∉ ", "arcsin": " arcsin ", "tanh": " tanh ", "Pr": "Pr", "det": " det ", "sup": " sup ", "log": " log ", "lt": " < ", "gt": " > ", "le": " ≤ ", "ge": " ≥ ", "leq": " ≤ ", "geq": " ≥ ", "ne": " ≠ ", "neq": " ≠ ",
         "varepsilon": "ε", "epsilon": "ε", "to": " → ", "in": " ∈ ", "delta": "δ", "Delta": "Δ", "kappa": "κ", "Theta": "Θ", "chi": "χ",
         "sum": "Σ ", "subset": " ⊂ ", "subseteq": " ⊆ ", "Omega": "Ω", "omega": "ω", "lambda": "λ", "Lambda": "Λ", "ldots": "…", "cdots": "⋯",
         "gamma": "γ", "Gamma": "Γ", "rho": "ρ", "sigma": "σ", "Sigma": "Σ", "dim": " dim ", "lVert": "‖", "rVert": "‖", "psi": "ψ", "Psi": "Ψ",
         "max": " max ", "min": " min ", "cong": " ≅ ", "setminus": " ∖ ", "nabla": "∇", "int": "∫", "Re": "Re ", "phi": "φ", "varphi": "φ",
         "Phi": "Φ", "iota": "ι", "circ": "∘", "exp": " exp ", "preceq": " ⪯ ", "otimes": " ⊗ ", "sim": " ~ ", "pm": "±", "cap": " ∩ ",
         "cup": " ∪ ", "wedge": "∧", "nu": "ν", "zeta": "ζ", "nmid": " ∤ ", "sin": " sin ", "cos": " cos ", "arccos": " arccos ", "downarrow": " ↓ ",
         "lfloor": "⌊", "rfloor": "⌋", "lceil": "⌈", "rceil": "⌉", "deg": " deg ", "tau": "τ", "theta": "θ", "eta": "η", "xi": "ξ", "cdot": "·",
         "partial": "∂", "approx": " ≈ ", "equiv": " ≡ ", "mid": " | ", "forall": "∀ ", "exists": "∃ ", "quad": " ", "langle": "⟨", "rangle": "⟩",
         "ast": "*", "prod": "Π ", "prime": "′", "aleph": "ℵ", "beth": "ℶ", "Pi": "Π", "bigoplus": "⊕", "oplus": " ⊕ ", "ltimes": " ⋉ ",
         "rtimes": " ⋊ ", "hookrightarrow": " ↪ ", "colon": ": ", "dots": "…", "infty": "∞", "simeq": " ≃ ", "gg": " ≫ ", "ll": " ≪ ",
         "nolimits": "", "limits": "", "displaystyle": "", "left": "", "right": "", "lvert": "|", "rvert": "|", "vert": "|"}
BLACKBOARD = {"Q": "ℚ", "R": "ℝ", "Z": "ℤ", "C": "ℂ", "F": "𝔽"}


def untex_text(s, where=""):
    """Readable text for a summary that contains TeX formulas. Stops if a command is left unconverted."""
    s = re.sub(r"\\([A-Za-z]+)\s*", lambda m: MATHS.get(m[1], m[0]), s)
    for _ in range(3):
        s = re.sub(r"\\(?:mathrm|mathsf|mathcal|mathbf|mathop|operatorname|mathfrak|text|mathit|mathscr)\s*(?:\{([^{}]*)\}|(\w))", lambda m: m[1] or m[2] or "", s)
        s = re.sub(r"\\mathbb\s*(?:\{\s*(\w+)\s*\}|(\w))", lambda m: BLACKBOARD.get((m[1] or m[2])[0], m[1] or m[2]) + (m[1] or "")[1:], s)
        s = re.sub(r"\\(?:overline|bar|widehat|hat|tilde|widetilde)\s*(?:\{([^{}]*)\}|(\w)|(?=\\))", lambda m: (m[1] or m[2] or "") + ("\u0304" if m[0].startswith(("\\overline", "\\bar")) else "\u0302") if (m[1] or m[2]) else "", s)
        s = re.sub(r"\\sqrt\s*(?:\{([^{}]*)\}|(\w))", lambda m: "√" + (m[2] or (m[1] if len(m[1]) == 1 else f"({m[1]})")), s)
        s = re.sub(r"\\t?frac\s*\{([^{}]*)\}\{([^{}]*)\}", r"(\1)/(\2)", s)
        s = re.sub(r"\\t?frac\s*(\d)(\d)", r"\1/\2", s)
    s = s.replace("\\not", "not ").replace("\\|", "‖").replace("\\{", "\u0001").replace("\\}", "\u0002")
    s = re.sub(r"\\[,;:! ]", " ", s)
    for mark, up in (("^", True), ("_", False)) * 3:
        s = re.sub(re.escape(mark) + r"\{([^{}]*)\}", lambda m: script(m[1], up), s)
        s = re.sub(re.escape(mark) + r"([0-9n+])(?![\w(])", lambda m: script(m[1], up), s)
    s = s.replace("{", "").replace("}", "").replace("\u0001", "{").replace("\u0002", "}").replace("*", "")
    s = re.sub(r"\s+", " ", s).replace("( ", "(").replace(" )", ")").replace(" ,", ",").replace(" _", "_").replace(" ^", "^")
    s = re.sub(r"‖(?=[a-z]{2,} )", "‖ ", s)
    if "\\" in s:
        raise SystemExit(f"{where}: cannot convert TeX: {re.findall(chr(92) * 2 + '[A-Za-z]*.{0,20}', s)}")
    return s.strip()


def untex(s):
    """Plain text for a short TeX title. Stops if something is left unconverted."""
    src = s
    s = re.sub(r"\\(['\"`’]|[Hvc](?=\{))\{?(\w)\}?", lambda m: unicodedata.normalize("NFC", m[2] + ACCENT[m[1]]), s)
    s = re.sub(r"\\mathbb\s*\{?(\w)\}?", lambda m: BLACKBOARD[m[1]], s)
    s = re.sub(r"\\math(?:sf|rm|bf|cal)\s*(?:\{(\w+)\}|(\w))", lambda m: m[1] or m[2], s)
    s = re.sub(r"\\([A-Za-z]+)\s*", lambda m: SYMBOL[m[1]] if m[1] in SYMBOL else m[0], s)
    s = re.sub(r"\^(?:\{([\dn])\}|([\dn])(?!\.))", lambda m: (m[1] or m[2]).translate(SUPER), s)
    s = re.sub(r"_\{?([\dp])\}?", lambda m: m[1].translate(SUB), s)
    s = re.sub(r"\^\{([^}]*)\}", r"^(\1)", s)
    s = s.replace("$", "").replace("--", "–").replace("``", "“").replace("''", "”").replace("'", "’").replace("~", " ")
    if re.search(r"[\\{}]", s):
        raise SystemExit(f"cannot convert TeX title: {src!r} -> {s!r}")
    return clean(s)


def keep(rows, *fields):
    """Copy only the facts this project uses, not Binder's notes and descriptions."""
    return [{k: r.get(k) for k in fields} for r in rows]


def binder_top100():
    t = get(BINDER + "mathocalypse-tracker/data.js")
    problems, _ = json.JSONDecoder().raw_decode(t[t.index("["):])
    checked = re.search(r'"last_checked":\s*"([\d-]+)"', get(BINDER + "mathocalypse-tracker/meta.js"))
    return {"source": BINDER + "mathocalypse-tracker/", "as_of": checked[1],
            "problems": keep(problems, "rank", "id", "name", "field", "posed", "papers", "date", "status", "who", "source")}


def binder_history():
    """The interactive page embeds the full ranking, with solve dates since 1975."""
    t = get(BINDER + "quantifying-the-mathocalypse/interactive/")
    j = t.rfind("{", 0, t.index('"problems":'))
    while j >= 0:
        try:
            d, _ = json.JSONDecoder().raw_decode(t[j:])
            if "problems" in d:
                break
        except json.JSONDecodeError:
            pass
        j = t.rfind("{", 0, j)
    else:
        raise SystemExit("Binder's interactive page changed shape: no embedded problem list found")
    return {"source": BINDER + "quantifying-the-mathocalypse/",
            "problems": keep(d["problems"], "id", "name", "field", "posed", "status", "resolved")}


def git_date(repo):
    return subprocess.check_output(["git", "-C", str(repo), "log", "-1", "--format=%cs"], text=True).strip()


def openai(repo):
    text = (repo / "CONTENTS.md").read_text()
    families = []
    for cell in re.findall(r"<td>\s*(.+?)\s*</td>", text, re.S):
        cell = re.sub(r"^<a name=[^>]*></a>\s*", "", cell)
        fam = re.match(r"\*\*(\d{3})\. (.+?)\*\*\s*(.*)", cell, re.S)
        man = re.match(r"&emsp;\[(.+?)\]\((.+?)\)\s*(.*)", cell, re.S)
        if fam:
            families.append({"family": fam[1], "title": clean(fam[2]).rstrip("."),
                             "summary": clean(fam[3]), "manuscripts": []})
        elif man:
            families[-1]["manuscripts"].append(
                {"title": clean(man[1]), "path": man[2], "abstract": clean(man[3])})
    subject = None
    names = {}
    for sec, num, short in re.findall(r"\\cataloguesection\{(.+?)\}|^\\resultentry\{(\d+)\}\{(.+?)\}\{",
                                      (repo / "overview.tex").read_text(), re.M):
        if sec:
            subject = sec
        else:
            names[num] = (untex(short), untex(subject))
    for f in families:
        f["name"], f["subject"] = names[f["family"]]
        # formalization.yaml leaves out many results, so the scope notes in lean/docs decide whether a family has Lean proofs.
        doc = f"lean/docs/{f['family']}.md"
        f["lean_doc"] = doc if (repo / doc).exists() else None
        text_only = re.sub(r"\(?\[Lean\]\([^)]*\)\)?", "", f["summary"])
        text_only = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", text_only)
        f["summary"] = untex_text(text_only, f["family"])
    want = [int(n) for n in re.search(r"\*\*(\d+) manuscripts covering (\d+) result families", text).groups()]
    got = [sum(len(f["manuscripts"]) for f in families), len(families)]
    if got != want:
        raise SystemExit(f"openai/math: parsed {got} manuscripts/families, but its header says {want}")
    return {"source": "https://github.com/openai/math", "as_of": git_date(repo), "families": families}


def erdos(repo):
    rows = yaml.safe_load((repo / "data/problems.yaml").read_text())
    return {"source": "https://github.com/teorth/erdosproblems", "as_of": git_date(repo),
            "problems": [{"number": r["number"], "prize": r.get("prize"), "state": r["informal_status"]["state"],
                          "updated": r["informal_status"]["last_update"], "formal": r["formal_status"]["state"],
                          "tags": r.get("tags", [])} for r in rows]}


def left_to_solve():
    solved = json.loads(get(LTS + "api/solved"))
    listing = json.loads(get(LTS + "api/problems"))
    rows = solved["solved"]
    out = collections.Counter(r["outcome"] for r in rows)
    return {"source": LTS, "as_of": max(r["created_at"] for r in rows)[:10], "catalogue": listing["total"],
            "accepted_proofs": len(rows), "by_outcome": dict(out)}


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--openai", type=pathlib.Path, required=True)
    a.add_argument("--erdos", type=pathlib.Path, required=True)
    a.add_argument("--out", type=pathlib.Path, default=pathlib.Path("data/source"))
    a = a.parse_args()
    a.out.mkdir(parents=True, exist_ok=True)
    for name, fn in {"binder_top100": binder_top100, "binder_history": binder_history,
                     "openai_math": lambda: openai(a.openai), "erdos": lambda: erdos(a.erdos),
                     "left_to_solve": left_to_solve}.items():
        d = fn()
        (a.out / f"{name}.json").write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n")
        print(name, {k: (len(v) if isinstance(v, list) else v) for k, v in d.items()})
