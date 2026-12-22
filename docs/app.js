"use strict";
{
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const block = (h, t) => t ? `<h4>${h}</h4><p>${esc(t)}</p>` : "";
const url = u => /^https?:\/\//.test(u || "") ? esc(u) : "";

const STATUS = {
  accepted: ["Accepted", "The result has been refereed, or is broadly accepted by specialists."],
  expert: ["Expert-confirmed", "Named independent experts have checked the argument or have published their own version of it."],
  lean: ["Formal proof", "A proof of the full statement has been verified by a proof assistant such as Lean. Confirmation by independent experts was not found."],
  claimed: ["Claimed", "A written proof is public. Independent confirmation was not found."],
  disputed: ["Disputed", "A specific objection by a credible source remains unresolved."],
  partial: ["Partial result", "A special case or one part of the problem has been claimed. The problem as stated remains open."],
  open: ["Open", "No credible solution has been published."]
};
const OUTCOME = { proved: "proved", disproved: "disproved", resolved: "resolved" };
const BY = { AI: "AI", "human+AI": "Human and AI", human: "Human" };
const IMPACT = { direct: "Direct applications", indirect: "Indirect relevance to applications", theory: "Theoretical significance" };
const RING = ["Millennium Prize Problems", "100 most-studied problems", "Other named problems"];
const AREAS = ["Number theory", "Algebraic geometry", "Algebra", "Combinatorics", "Computer science", "Analysis", "Geometry and topology", "Physics and logic"];
const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const day = d => { if (!d) return ""; const [y, m, x] = d.split("-").map(Number); return [x, MONTH[m - 1], y].filter(Boolean).join(" "); };
const mark = s => `<span class="mark m-${s}"></span>`;
const n = x => x.toLocaleString("en-US");

/* One small geometric plate per Millennium problem. */
const c = { k: "var(--ink)", b: "var(--blue)", y: "var(--yellow)", r: "var(--red)", w: "var(--bg)" };
const PLATE = {
  "riemann-hypothesis": `<path d="M0 0h66v132H0z" fill="${c.b}"/><path d="M66 0h66v132H66z" fill="${c.y}"/><path d="M66 0v132" stroke="${c.k}" stroke-width="4"/>` + [14, 38, 55, 74, 88, 106, 119].map(y => `<circle cx="66" cy="${y}" r="5.5" fill="${c.w}" stroke="${c.k}" stroke-width="3"/>`).join(""),
  "p-versus-np": `<path d="M0 0h132v132H0z" fill="${c.y}"/><circle cx="66" cy="66" r="56" fill="${c.r}"/><circle cx="50" cy="80" r="28" fill="${c.k}"/>`,
  "navier-stokes-regularity": `<path d="M0 0h132v132H0z" fill="${c.b}"/>` + [58, 44, 31, 19].map((r, i) => `<path d="M${66 - r} 66a${r} ${r} 0 0 1 ${2 * r} 0a${r - 6} ${r - 6} 0 0 1 ${-2 * (r - 6)} 0" fill="none" stroke="${i % 2 ? c.y : c.w}" stroke-width="6"/>`).join("") + `<circle cx="66" cy="66" r="6" fill="${c.r}"/>`,
  "yang-mills-mass-gap": `<path d="M0 0h132v132H0z" fill="${c.k}"/><path d="M0 104h132v28H0z" fill="${c.b}"/><path d="M0 18h132v38H0z" fill="${c.r}"/><path d="M66 60v40" stroke="${c.y}" stroke-width="5"/><path d="M66 57l-9 12h18zM66 103l-9-12h18z" fill="${c.y}"/>`,
  "birch-and-swinnerton-dyer-conjecture": `<path d="M0 0h132v132H0z" fill="${c.r}"/><path d="M132 4C104 22 88 44 74 44S20 30 20 66s40 22 54 22 30 22 58 40z" fill="${c.y}" stroke="${c.k}" stroke-width="4"/><path d="M4 92L128 28" stroke="${c.k}" stroke-width="4"/>` + [[31, 78], [68, 59], [100, 42]].map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="${c.k}"/>`).join(""),
  "hodge-conjecture": `<path d="M66 0l66 66-66 66L0 66z" fill="${c.k}"/><path d="M66 22l22 22-22 22-22-22z" fill="${c.y}"/><path d="M66 66l22 22-22 22-22-22z" fill="${c.y}"/><path d="M44 44l22 22-22 22-22-22z" fill="${c.b}"/><path d="M88 44l22 22-22 22-22-22z" fill="${c.r}"/>`,
  "poincare-conjecture": `<path d="M0 0h132v132H0z" fill="${c.y}"/><circle cx="66" cy="66" r="54" fill="${c.k}"/><g fill="none" stroke="${c.w}" stroke-width="4"><ellipse cx="66" cy="66" rx="54" ry="17"/><ellipse cx="66" cy="42" rx="46" ry="12"/><ellipse cx="66" cy="23" rx="30" ry="7"/></g><circle cx="66" cy="12" r="5" fill="${c.r}"/>`
};
const SHORT = { "riemann-hypothesis": ["Riemann", "RH"], "p-versus-np": ["P vs NP", "P/NP"], "navier-stokes-regularity": ["Navier– Stokes", "NS"], "yang-mills-mass-gap": ["Yang– Mills", "YM"], "birch-and-swinnerton-dyer-conjecture": ["BSD", "BSD"], "hodge-conjecture": ["Hodge", "Ho"], "poincare-conjecture": ["Poincaré", "Po"] };

let D, byId, famById, relById, marks = [], size = 0;

function layout() {
  /* Unit radar, radius 1. Sector width follows how many problems it holds. */
  const groups = AREAS.map(a => ({ a, r1: D.problems.filter(p => p.ring === 1 && p.area === a), r2: D.problems.filter(p => p.ring === 2 && p.area === a) }));
  const need = g => Math.max(g.r1.length / 3.2 * .078, g.r2.length / 6 * .037, .16);
  const total = groups.reduce((s, g) => s + need(g), 0), pts = [];
  let at = -Math.PI / 2;
  const place = (list, r0, r1, most, a0, a1, r) => {
    const rows = Math.max(1, Math.min(most, Math.round(Math.sqrt(list.length * (r1 - r0) / ((a1 - a0) * (r0 + r1) / 2)))));
    /* Fill inner rows first, so the most-studied sit nearest the centre. */
    const radii = Array.from({ length: rows }, (_, i) => r0 + (r1 - r0) * (i + .5) / rows), sum = radii.reduce((x, y) => x + y, 0);
    let k = 0, carry = 0;
    radii.forEach((rad, i) => {
      carry += list.length * rad / sum;
      const m = i === rows - 1 ? list.length - k : Math.max(0, Math.round(carry) - k);
      for (let j = 0; j < m; j++) { const t = a0 + (a1 - a0) * (j + .5 + (rows > 1 ? (i % 2 ? .18 : -.18) : 0)) / m; pts.push({ p: list[k++], x: rad * Math.cos(t), y: rad * Math.sin(t), r }); }
    });
  };
  for (const g of groups) {
    const w = need(g) / total * 2 * Math.PI, pad = .025;
    g.a0 = at; g.a1 = at + w; g.mid = at + w / 2; at += w;
    place(g.r1.sort((x, y) => x.rank - y.rank), .455, .7, 3, g.a0 + pad, g.a1 - pad, .0215);
    place(g.r2.sort((x, y) => (x.date || "").localeCompare(y.date || "")), .73, .955, 6, g.a0 + pad, g.a1 - pad, .0115);
  }
  D.problems.filter(p => p.ring === 0).forEach((p, i) => { const t = -Math.PI / 2 + i * 2 * Math.PI / 7; pts.push({ p, x: .278 * Math.cos(t), y: .278 * Math.sin(t), r: .104 }); });
  return { groups, pts };
}

function radar() {
  const box = $("radar"), S = box.clientWidth;
  if (!D || S < 120 || Math.abs(S - size) < 2) return;
  size = S;
  const wide = S > 480, f = wide ? 14 : 13, pad = f + 10, R = S / 2 - pad, L = layout();
  const X = v => (S / 2 + v * R).toFixed(1), ring = (r, w) => `<circle cx="${S / 2}" cy="${S / 2}" r="${r * R}" fill="none" stroke="var(--ink)" stroke-width="${w}"/>`;
  marks = L.pts.map(q => ({ ...q, px: S / 2 + q.x * R, py: S / 2 + q.y * R, pr: Math.max(q.r * R, q.p.ring === 1 ? 4.5 : 2.8) }));
  const spokes = L.groups.map(g => `<line x1="${X(.425 * Math.cos(g.a0))}" y1="${X(.425 * Math.sin(g.a0))}" x2="${X(.96 * Math.cos(g.a0))}" y2="${X(.96 * Math.sin(g.a0))}" stroke="var(--line)"/>`).join("");
  const wedges = L.groups.filter((_, i) => i % 2).map(g => `<path d="M${X(0)} ${X(0)}L${X(.965 * Math.cos(g.a0))} ${X(.965 * Math.sin(g.a0))}A${.965 * R} ${.965 * R} 0 0 1 ${X(.965 * Math.cos(g.a1))} ${X(.965 * Math.sin(g.a1))}z" fill="var(--wash)"/>`).join("");
  const names = L.groups.map((g, i) => {
    const low = Math.sin(g.mid) > 0, r = low ? .985 * R + f * .75 : .985 * R + 3, a = low ? g.a1 : g.a0, b = low ? g.a0 : g.a1;
    const name = !wide || (g.a1 - g.a0) * R < g.a.length * f * .56 ? { "Geometry and topology": "Geometry", "Physics and logic": "Physics", "Algebraic geometry": "Alg. geometry", "Computer science": "Computing" }[g.a] || g.a : g.a;
    const q = t => `${(S / 2 + r * Math.cos(t)).toFixed(1)} ${(S / 2 + r * Math.sin(t)).toFixed(1)}`;
    return `<path id="arc${i}" d="M${q(a)}A${r} ${r} 0 0 ${low ? 0 : 1} ${q(b)}" fill="none"/><text font-size="${f}" font-weight="500" text-anchor="middle"><textPath href="#arc${i}" startOffset="50%">${name}</textPath></text>`;
  }).join("");
  const dots = marks.map((m, i) => {
    const { p } = m, dot = `<circle class="dot s-${p.status}" data-i="${i}" cx="${m.px.toFixed(1)}" cy="${m.py.toFixed(1)}" r="${m.pr.toFixed(1)}"/>`;
    if (p.ring) return dot;
    const fill = { accepted: "var(--bg)", expert: "var(--bg)", lean: "#fff", disputed: "#fff", claimed: "#111" }[p.status] || "var(--ink)";
    const lines = SHORT[p.id][wide ? 0 : 1].split(" ").reduce((l, w) => (l.length && (l.at(-1) + w).length < 8 ? l[l.length - 1] += " " + w : l.push(w), l), []);
    return dot.replace('class="dot', 'class="dot big') + lines.map((t, k) => `<text x="${m.px.toFixed(1)}" y="${(m.py + 4.5 + (k - (lines.length - 1) / 2) * 15).toFixed(1)}" font-size="13" font-weight="600" text-anchor="middle" style="fill:${fill}${p.status === "partial" ? ";paint-order:stroke;stroke:var(--bg);stroke-width:5;stroke-linejoin:round" : ""}">${t}</text>`).join("");
  }).join("");
  box.innerHTML = `<svg viewBox="0 0 ${S} ${S}" role="img" aria-label="Radar of ${D.problems.length} problems; the full list below has the same content"><defs><linearGradient id="half"><stop offset=".5" stop-color="var(--ink)"/><stop offset=".5" stop-color="var(--bg)"/></linearGradient></defs>${wedges}${ring(.965, 3)}${ring(.718, 1.5)}${spokes}<circle cx="${S / 2}" cy="${S / 2}" r="${.425 * R}" fill="var(--ink)"/>${names}${dots}</svg>`;
}

function nearest(ev) {
  const r = $("radar").getBoundingClientRect(), k = size / r.width, x = (ev.clientX - r.left) * k, y = (ev.clientY - r.top) * k;
  let best = -1, d = 22;
  marks.forEach((m, i) => { const e = Math.hypot(m.px - x, m.py - y) - m.pr; if (e < d) { d = e; best = i; } });
  return best;
}

function tip(html, x, y) {
  const t = $("tip"); t.innerHTML = html; t.hidden = false;
  t.style.left = Math.max(8, Math.min(x + 16, innerWidth - t.offsetWidth - 8)) + "px";
  t.style.top = (y + 18 + t.offsetHeight > innerHeight ? y - t.offsetHeight - 14 : y + 18) + "px";
}

const settled = p => !["open", "partial"].includes(p.status);
const outcome = p => settled(p) && OUTCOME[p.outcome] ? `${STATUS[p.status][0]}: ${OUTCOME[p.outcome]}` : STATUS[p.status][0];

function bars() {
  const max = Math.max(...D.timeline.map(t => 1 + sum(t)));
  $("bars").innerHTML = `<p class="callout" id="callout"></p>` + D.timeline.map(({ y, claimed, lean, expert = 0, accepted = 0 }) => {
    const t = { y, claimed, lean, accepted: accepted + expert }, now = y === 2026, name = { claimed: "claimed", lean: "formal proof", accepted: "confirmed" }, segs = ["claimed", "lean", "accepted"].filter(s => t[s]);
    return `<div data-y="${t.y}" class="${now ? "now" : ""}">${now ? `<b>${sum(t)}</b>` : ""}${segs.map(s => `<i class="b-${s}${now && t[s] / max > .05 ? " seg" : ""}" style="height:${82 * t[s] / max}%">${!now || t[s] / max <= .05 ? "" : innerWidth < 560 && t[s] / max < .16 ? t[s] : `${t[s]} ${name[s]}`}</i>`).join("")}${(t.y % 10 === 5 && t.y < 2020) || now ? `<span>${t.y}</span>` : ""}</div>`;
  }).join("");
}
const sum = t => ["accepted", "expert", "lean", "claimed"].reduce((s, k) => s + (t[k] || 0), 0);

function detail(p) {
  const L = { announcement: "Announcement", paper: "Paper", code: "Code", lean: "Formal proof" };
  const claims = (p.claims || []).map(k => {
    const links = Object.entries(L).filter(([x]) => url(k.links?.[x])).map(([x, t]) => `<a href="${url(k.links[x])}">${t}</a>`).join("");
    return `<div class="claim"><p><b>${esc(k.who)}</b>${k.model ? `, ${esc(k.model)}` : ""}</p>${k.what ? `<p>${esc(k.what)}</p>` : ""}<p class="small">${[day(k.date), BY[k.by], { full: "Full problem", variant: "Variant of the problem", partial: "Part of the problem" }[k.scope]].filter(Boolean).join(" · ")}</p>${links ? `<p class="links">${links}</p>` : ""}</div>`;
  }).join("");
  return `<div class="card"><div>${block("Result", p.result)}${block("Limitations", p.caveat)}${p.why ? `<h4>Significance</h4><p>${esc(p.why)}</p><p class="small">${IMPACT[p.impact] || ""}</p>` : ""}<h4>Verification</h4><p>${STATUS[p.status][0]}. ${STATUS[p.status][1]}</p>${related(p)}</div><div>${claims ? `<h4>Announcements</h4>${claims}` : ""}${p.sources?.length ? `<h4>Sources</h4><ul class="src">${p.sources.filter(url).map(s => `<li><a href="${url(s)}">${esc(s.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "").replace(/^(.{66}).{5,}$/, "$1…"))}</a></li>`).join("")}</ul>` : ""}${p.checked ? `<p class="small">Last checked ${day(p.checked)}</p>` : ""}</div></div>`;
}

function row(p) {
  const age = p.posed ? (settled(p) && p.date ? +p.date.slice(0, 4) : 2026) - p.posed : null;
  return `<div class="row" id="${esc(p.id)}"><button type="button" aria-expanded="false">${mark(p.status)}<span><strong>${esc(p.name)}</strong><em>${esc(p.plain)}</em></span><span class="meta"><b>${outcome(p)}</b>${settled(p) || p.date ? [BY[p.by], day(p.date)].filter(Boolean).join(", ") : ""}</span><span class="meta">${esc(p.area)}${age ? `<br>${settled(p) ? "Open for" : "Posed"} ${settled(p) ? age + " years" : p.posed}` : ""}</span></button></div>`;
}

const SORT = {
  rank: (a, b) => a.ring - b.ring || (a.rank ?? 999) - (b.rank ?? 999) || (b.date || "").localeCompare(a.date || ""),
  new: (a, b) => (b.date || "").localeCompare(a.date || ""),
  age: (a, b) => (a.posed ?? 9999) - (b.posed ?? 9999),
  name: (a, b) => a.name.localeCompare(b.name)
};
function list() {
  const q = $("q").value.trim().toLowerCase(), s = $("fstatus").value, a = $("farea").value, g = $("fring").value;
  const hit = D.problems.filter(p => (!s || p.status === s) && (!a || p.area === a) && (!g || p.ring === +g) && (!q || p.hay.includes(q))).sort(SORT[$("fsort").value]);
  $("list").innerHTML = hit.map(row).join("") || `<p class="lede">No problem matches these settings. Remove a filter or shorten the search term.</p>`;
  $("count").textContent = `${hit.length} of ${D.problems.length} problems`;
}
function toggle(el, open) {
  const b = el.querySelector("button"), was = b.getAttribute("aria-expanded") === "true", now = open ?? !was;
  if (now === was) return;
  b.setAttribute("aria-expanded", now);
  if (now) el.insertAdjacentHTML("beforeend", body(el.id)); else el.querySelector(".card")?.remove();
}
const body = id => byId[id] ? detail(byId[id]) : famById[id] ? famDetail(famById[id]) : relDetail(relById[id]);
function show(id) {
  if (!byId || !(byId[id] || famById[id] || relById[id])) return;
  if (!$(id)) {
    if (byId[id]) { $("filters").reset(); list(); }
    else if (famById[id]?.statement) { allStatements = true; statements(); }
    else if (famById[id]) { for (const x of ["oq", "oclass", "osubject", "olean"]) $(x).value = ""; allFamilies = true; families(); }
    else { $("rlab").value = $("rkind").value = ""; allReleases = true; releases(); }
  }
  toggle($(id), true);
  $(id).scrollIntoView({ block: "start", behavior: "instant" });
  $(id).querySelector("button").focus({ preventScroll: true });
}

/* Releases */
const LABS = ["OpenAI", "Anthropic", "Google", "Other groups"];
const lane = l => LABS.find(x => l.startsWith(x)) || "Other groups";
const KIND = { collection: "Collection of results", "single result": "Single result", formalisation: "Formalisation", evaluation: "Evaluation", platform: "Platform", update: "Update to a collection" };
const CLASS = {
  full: ["Claimed solution of a named problem", "The summary describes a complete solution of a previously published open problem."],
  part: ["Partial result on a named problem", "The summary covers a special case, one direction or a weaker form."],
  bound: ["Improved bound or algorithm", "The summary describes an improvement of a known quantitative result."],
  theorem: ["Other new theorem", "No previously published named problem was identified."]
};
const problemLinks = ids => ids.filter(i => byId[i]).map(i => `<button class="link" type="button" data-go="${esc(i)}">${mark(byId[i].status)} ${esc(byId[i].name)}</button>`).join("");
/* Updates and formalisations repeat results that an earlier circle already counts. */
const size1 = r => ["update", "formalisation"].includes(r.kind) ? 1 : r.counts?.results || r.counts?.manuscripts || 1;

function lanes() {
  const box = $("lanes"), W = box.clientWidth, wide = W > 700, left = wide ? 150 : 0, H = wide ? 92 : 104, first = Date.UTC(2025, 9, 1), last = Date.UTC(2027, 0, 5);
  if (!D || W < 120) return;
  const when = d => { const [y, m, x] = d.split("-").map(Number); return Date.UTC(y, m - 1, x || 15); };
  const x = t => left + 16 + (t - first) / (last - first) * (W - left - 32), h = H * 4 + 30;
  let out = "";
  for (let m = 0; m < 15; m++) {
    const t = Date.UTC(2025, 9 + m, 1), X = x(t).toFixed(1), name = MONTH[(9 + m) % 12], year = m === 0 ? " 2025" : m === 3 ? " 2026" : "";
    out += `<line x1="${X}" x2="${X}" y1="0" y2="${H * 4}" stroke="var(--line)"/>` + (wide || m % 3 === 0 ? `<text x="${X}" y="${h - 8}" font-size="13" fill="var(--soft)">${name}${year}</text>` : "");
  }
  LABS.forEach((l, i) => {
    const base = H * (i + 1), mid = base - H / 2 + (wide ? 0 : 10);
    out += `<line x1="0" x2="${W}" y1="${base}" y2="${base}" stroke="var(--ink)" stroke-width="${i === 3 ? 3 : 1}"/><text x="0" y="${wide ? mid + 5 : base - H + 18}" font-size="15" font-weight="600" fill="var(--ink)">${l}</text>`;
    D.releases.filter(r => lane(r.lab) === l && r.date >= "2025-10").sort((a, b) => size1(b) - size1(a)).forEach(r => {
      const tool = r.kind === "platform" || r.kind === "evaluation", q = tool ? 6 : Math.max(5, Math.min(H / 2 - 5, Math.sqrt(size1(r)) * 2.05));
      out += `<circle class="rel${tool ? " tool" : ""}" data-r="${esc(r.id)}" cx="${x(when(r.date)).toFixed(1)}" cy="${mid}" r="${q.toFixed(1)}"/>`;
    });
  });
  box.innerHTML = `<svg viewBox="0 0 ${W} ${h}" height="${h}" role="img" aria-label="Releases by research group, October 2025 to December 2026. The list below has the same content.">${out}</svg>`;
}

let allReleases = false;
function releases() {
  const l = $("rlab").value, k = $("rkind").value;
  const hit = D.releases.filter(r => (!l || lane(r.lab) === l) && (!k || r.kind === k)).sort((a, b) => b.date.localeCompare(a.date));
  const cut = allReleases || hit.length <= 15 ? hit : hit.slice(0, 10);
  $("rcount").textContent = `${cut.length < hit.length ? `Latest ${cut.length} of ` : ""}${hit.length} releases`;
  $("rmore").hidden = cut.length === hit.length;
  $("rlist").innerHTML = cut.map(r => {
    const c = r.counts || {}, num = [c.results && `${n(c.results)} result${c.results > 1 ? "s" : ""}`, c.manuscripts && `${n(c.manuscripts)} manuscript${c.manuscripts > 1 ? "s" : ""}`, c.formal && `${n(c.formal)} formalised`].filter(Boolean).slice(0, 2).join(", ");
    return `<div class="row release" id="${esc(r.id)}"><button type="button" aria-expanded="false"><span class="when">${day(r.date)}</span><span><strong>${esc(r.title)}</strong><em>${esc(r.summary)}</em></span><span class="meta"><b>${esc(r.lab)}</b>${KIND[r.kind]}${num ? `<br>${num}` : ""}</span></button></div>`;
  }).join("") || `<p class="lede">No release matches these settings.</p>`;
}
function relDetail(r) {
  const who = [r.system, r.people].filter(Boolean).join(". ");
  return `<div class="card"><div>${block("Verification", r.verification)}${block("Reception", r.reception)}${block("System and people", who)}</div><div>${r.links.length ? `<h4>Links</h4><ul class="src">${r.links.filter(x => url(x.url)).map(x => `<li><a href="${url(x.url)}">${esc(x.label)}</a></li>`).join("")}</ul>` : ""}${r.problems.length ? `<h4>Problems covered</h4><div class="plist">${problemLinks(r.problems)}</div>` : ""}</div></div>`;
}

let allFamilies = false;
function families() {
  const q = $("oq").value.trim().toLowerCase(), c = $("oclass").value, s = $("osubject").value, l = $("olean").value;
  const hit = D.families.filter(f => (!c || f.class === c) && (!s || f.subject === s) && (!l || !!f.lean === (l === "1")) && (!q || f.hay.includes(q)));
  const cut = allFamilies || hit.length <= 30 ? hit : hit.slice(0, 20);
  $("olist").innerHTML = cut.map(f => `<div class="row family" id="${f.id}"><button type="button" aria-expanded="false"><span class="when">${f.id.slice(7)}</span><span><strong>${esc(f.name)}</strong><em>${esc(f.plain)}</em></span><span class="meta"><b>${CLASS[f.class][0]}</b>${f.lean ? "Lean proof available" : "No Lean proof"}</span><span class="meta">${esc(f.subject)}</span></button></div>`).join("") || `<p class="lede">No result matches these settings.</p>`;
  $("ocount").textContent = `${cut.length < hit.length ? `First ${cut.length} of ` : ""}${hit.length} results`;
  $("omore").hidden = cut.length === hit.length;
}
let allStatements = false;
function statements() {
  $("anlist").innerHTML = (allStatements ? D.statements : D.statements.slice(0, 10)).map(f => `<div class="row family" id="${f.id}"><button type="button" aria-expanded="false"><span class="when">${f.id.split("-")[1]}</span><span><strong>${esc(f.name)}</strong><em>${esc(f.plain)}</em></span><span class="meta"><b>${CLASS[f.class][0]}</b>Lean proof available</span><span class="meta">${f.openai ? "Also in the OpenAI collection" : ""}</span></button></div>`).join("");
  $("anmore").hidden = allStatements;
}
function statementDetail(f) {
  const posed = [f.posed_by, f.posed].filter(Boolean).join(", ");
  return `<div class="card"><div>${f.problem ? `<h4>Problem addressed</h4><p>${esc(f.problem)}${posed ? ` (${esc(posed)})` : ""}</p>` : ""}${block("Remarks", f.note)}</div><div><h4>Links</h4><ul class="src"><li><a href="${url(f.statement_url)}">Formal statement in Lean</a></li>${url(f.explorer_url) ? `<li><a href="${url(f.explorer_url)}">Proof explorer</a></li>` : ""}</ul>${f.radar ? `<h4>In the problem library</h4><div class="plist">${problemLinks([f.radar])}</div>` : ""}${famById[f.openai] ? `<h4>Related OpenAI result</h4><div class="plist"><button class="link" type="button" data-go="${esc(f.openai)}">${esc(famById[f.openai].name)}</button></div>` : ""}</div></div>`;
}
function famDetail(f) {
  if (f.statement) return statementDetail(f);
  const base = "https://github.com/openai/math/blob/main/", more = [f.radar, ...(f.radar_more || [])].filter(Boolean);
  const posed = [f.posed_by, f.posed].filter(Boolean).join(", ");
  return `<div class="card"><div>${f.problem ? `<h4>Problem addressed</h4><p>${esc(f.problem)}${posed ? ` (${esc(posed)})` : ""}</p>` : ""}<h4>Description by OpenAI</h4><p>${esc(f.summary)}</p>${f.note ? `<h4>Remarks</h4><p>${esc(f.note)}</p>` : ""}${f.outside ? `<h4>Independent work</h4><p>${esc(f.outside.what)}${url(f.outside.url) ? ` <a href="${url(f.outside.url)}">Source</a>` : ""}</p>` : ""}</div><div><h4>Manuscripts</h4><ul class="src">${f.papers.map(m => `<li><a href="${esc(base + m.p)}">${esc(m.t)}</a></li>`).join("")}</ul>${f.lean ? `<h4>Lean proof</h4><p><a href="${esc(base + f.lean)}">Statement of what the Lean proof covers</a></p>` : ""}${more.length ? `<h4>In the problem library</h4><div class="plist">${problemLinks(more)}</div>` : ""}</div></div>`;
}
function related(p) {
  const r = D.releases.filter(x => x.problems.includes(p.id)), f = D.families.filter(x => x.radar === p.id || x.radar_more?.includes(p.id)), a = D.statements.filter(x => x.radar === p.id);
  const out = [...r.map(x => [x.id, `${x.title}, ${day(x.date)}`]), ...f.map(x => [x.id, `OpenAI collection, result ${x.id.slice(7)}`]), ...a.map(x => [x.id, `Anthropic statement: ${x.name}`])];
  return out.length ? `<h4>Releases</h4><div class="plist">${out.map(([i, t]) => `<button class="link" type="button" data-go="${esc(i)}">${esc(t)}</button>`).join("")}</div>` : "";
}
const go = id => { if (location.hash === "#" + id) show(id); else location.hash = id; };

function fill() {
  const T = D.top100, solved = (T.accepted || 0) + (T.expert || 0) + (T.lean || 0) + (T.claimed || 0), H = D.headline, lts = D.left_to_solve;
  const solo = D.problems.filter(p => p.rank && ["accepted", "expert", "lean", "claimed"].includes(p.status) && p.by === "AI").length, formal = T.lean || 0, checked = (T.accepted || 0) + (T.expert || 0);
  $("lede").textContent = `At the start of 2026, Damon Binder ranked the 100 most-studied open problems in mathematics and theoretical computer science. Complete solutions have since been announced for ${solved} of them, and ${solo} of these are credited to AI systems without a human co-author. Independent confirmation by specialists is documented for ${checked}.`;
  $("figures").innerHTML = [[solved, "problems of the top 100 with an announced solution"], [formal, "of these with a machine-checked proof, without documented expert confirmation"], [checked, "of these accepted or confirmed by independent experts"]].map(([v, t]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join("");
  $("asof").textContent = `Data as of ${day(D.updated)}. The ranking is taken from Damon Binder’s tracker (${day(D.tracker_as_of)}). The verification statuses are our own assessment.`;
  $("key").innerHTML = ["accepted", "lean", "claimed", "disputed", "partial", "open"].map(s => `<li>${mark(s)}${s === "accepted" ? "Accepted or expert-confirmed" : STATUS[s][0]}</li>`).join("");
  bars();
  $("callout").textContent = `${H.this_year} problems have an announced solution dated 2026. The same list contains ${H.earlier_total} solutions for the years ${H.since} to 2025.`;
  $("pacenote").textContent = `Source: Damon Binder’s list of ${n(D.list_size)} named problems, with our corrections for 2026. The figures for earlier years include accepted results only, whereas the figure for 2026 also includes announced solutions that have not been confirmed and may be revised. Disputed and partial results are excluded. The list contains no entry for 2025, which may be an omission.`;
  $("seven").innerHTML = D.problems.filter(p => p.ring === 0).map(p => `<article><svg viewBox="0 0 132 132" aria-hidden="true">${PLATE[p.id]}</svg><div><h3>${esc(p.name)}</h3><p>${esc(p.plain)}</p></div><div><p class="state">${mark(p.status)}${outcome(p)}</p><p>${esc(p.result || "No credible solution has been published.")}</p><button class="link" type="button" data-go="${p.id}">Full record</button></div></article>`).join("");
  $("open").innerHTML = D.problems.filter(p => p.rank && !settled(p)).sort((a, b) => a.rank - b.rank).slice(0, 16).map(p => `<li><button type="button" data-go="${p.id}">${esc(p.name)}</button><p>${p.posed ? `Posed in ${p.posed}` : ""}${p.status === "partial" ? ". Partial result" : ""}</p></li>`).join("");
  const opt = (id, all, items) => $(id).innerHTML = `<option value="">${all}</option>` + items.map(([v, t]) => `<option value="${v}">${t}</option>`).join("");
  opt("fstatus", "Any status", Object.entries(STATUS).map(([k, v]) => [k, v[0]])); opt("farea", "Any field", AREAS.map(a => [a, a])); opt("fring", "All groups", RING.map((r, i) => [i, r]));
  opt("rlab", "All groups", LABS.map(l => [l, l])); opt("rkind", "All types", Object.entries(KIND)); opt("oclass", "All types", Object.entries(CLASS).map(([k, v]) => [k, v[0]]));
  opt("osubject", "All subjects", [...new Set(D.families.map(f => f.subject))].sort().map(x => [x, x]));
  const per = l => D.releases.filter(r => lane(r.lab) === l).length, mix = Object.keys(CLASS).map(k => [k, D.families.filter(f => f.class === k).length]);
  $("releaselede").textContent = `This section records ${D.releases.length} releases from October 2025 to December 2026: ${per("OpenAI")} by OpenAI, ${per("Anthropic")} by Anthropic or by mathematicians using its models, ${per("Google")} by Google DeepMind and Google Research and ${per("Other groups")} by other groups. Each record describes the content of the release, how it was verified, and how it was received.`;
  $("oailede").textContent = `OpenAI’s repository contains ${n(D.openai.manuscripts)} manuscripts, which OpenAI groups into ${n(D.openai.families)} families of results. We classified each family by comparing OpenAI’s own summary with the usual statement of the problem. The proofs were not checked for this classification. ${D.families.filter(f => f.lean).length} families have a Lean proof. In some cases it covers only a supporting result, and OpenAI’s scope note is linked in each record.`;
  $("mix").innerHTML = `<div class="mixbar" aria-hidden="true">${mix.map(([k, v]) => `<i class="m-${k}" style="flex:${v}"></i>`).join("")}</div><dl>${mix.map(([k, v]) => `<div><dt><i class="m-${k}"></i>${CLASS[k][0]}</dt><dd>${v}</dd><p>${CLASS[k][1]}</p></div>`).join("")}</dl>`;
  const sc = k => D.statements.filter(s => s.class === k).length;
  $("anlede").textContent = `On 7 December 2026 Levent Alpöge, an anonymous collaborator and Claude published ${D.statements.length} formal statements in number theory, followed by Lean proofs on 12 December. Andrew Sutherland rebuilt the proofs, and several independent proof checkers accepted them. This confirms the formal statements. Whether each one expresses the intended conjecture is a separate question, and no written account of the arguments has been released with them. By our reading, ${sc("full")} statements describe a complete solution of a named problem and ${sc("bound")} give explicit or stronger versions of other results.`;
  releases(); families(); statements(); lanes();
  $("contextbody").innerHTML = `
<div><h3>Verification statuses</h3><ul>${Object.entries(STATUS).map(([k, v]) => `<li>${mark(k)}<span><b>${v[0]}.</b> ${v[1]}</span></li>`).join("")}</ul></div>
<div><h3>What a formal proof establishes</h3><p>A proof assistant such as Lean verifies that a proof is valid for a formal statement. Whether the formal statement expresses the original problem has to be judged by people who read it. For this reason a formal proof and expert confirmation are recorded as separate statuses.</p><p>The rules of the Clay Mathematics Institute require publication and two years of general acceptance before a Millennium Prize is considered.</p></div>
<div><h3>Preparation of the records</h3><p>For the Millennium Prize Problems and the 100 most-studied problems, an AI reviewer compared each claim with its original source. The other named problems were compared with the abstract or summary of the linked source. No mathematician has reviewed the records. The reviewers were Claude models made by Anthropic, whose results are among those listed.</p><p>We count ${solved} announced solutions among the top 100. Binder’s tracker counts ${D.tracker_count}. The difference comes from separate judgements on individual problems.</p></div>
<div><h3>Sources</h3><p>Three elements come from Damon Binder’s <a href="https://defensesindepth.bio/quantifying-the-mathocalypse/">Quantifying the mathocalypse</a> (December 2026) and his <a href="https://defensesindepth.bio/mathocalypse-tracker/">tracker</a>: the list of ${n(D.list_size)} named problems, the ranking of the top 100, and the years in which problems were solved before 2026. Binder ranked the problems by how often they are mentioned in the titles and abstracts of papers indexed in zbMATH Open. Release data come from the repositories and announcements linked in each record.</p><p>Some problems were found through <a href="https://vibemathed.com">VibeMathed</a>, a community collection of ${n(1546)} results licensed under <a href="https://vibemathed.com/data-license">CC BY 4.0</a>. Its verification notes were used to find differences in status, which were then checked in the original sources.</p><p>Other collections use different criteria. <a href="https://lefttosolve.com">Left to Solve</a> lists ${n(lts.catalogue)} problems and ${n(lts.accepted_proofs)} accepted proofs, of which it classifies ${n(lts.by_outcome.open)} as solutions of open problems. The <a href="https://github.com/teorth/erdosproblems">Erdős problems database</a> lists ${n(D.erdos.settled)} of ${n(D.erdos.total)} problems as settled, by human and AI contributors together. Related overviews are published by <a href="https://trackingthesingularity.ai/field/mathematics/">Tracking the Singularity</a> and <a href="https://venturebeat.com/technology/ai-is-collapsing-centuries-of-math-and-science-research-into-days-is-the-singularity-upon-us">VentureBeat</a>.</p></div>
<div class="full"><h3>Assessments by other authors</h3><ul class="views">${D.overviews.filter(o => url(o.url)).map(o => `<li><a href="${url(o.url)}">${esc(o.title)}</a><span class="small">${[o.author, day(o.date)].filter(Boolean).map(esc).join(", ")}</span><p>${esc(o.says)}</p></li>`).join("")}</ul></div>`;
}

document.addEventListener("click", ev => {
  const g = ev.target.closest("[data-go]"); if (g) return go(g.dataset.go);
  const r = ev.target.closest(".row>button"); if (r) toggle(r.parentElement);
});
$("filters").addEventListener("input", list);
for (const i of ["rlab", "rkind"]) $(i).addEventListener("input", () => { allReleases = false; releases(); });
$("rmore").addEventListener("click", () => { allReleases = true; releases(); });
for (const i of ["oq", "oclass", "osubject", "olean"]) $(i).addEventListener("input", () => { allFamilies = false; families(); });
$("anmore").addEventListener("click", () => { allStatements = true; statements(); });
$("omore").addEventListener("click", () => { allFamilies = true; families(); });
$("lanes").addEventListener("pointermove", ev => { const c = ev.target.closest("[data-r]"); if (!c || ev.pointerType === "touch") { $("tip").hidden = true; return; } const x = relById[c.dataset.r]; tip(`<b>${esc(x.title)}</b>${esc(x.lab)}, ${day(x.date)}`, ev.clientX, ev.clientY); });
$("lanes").addEventListener("pointerleave", () => $("tip").hidden = true);
$("lanes").addEventListener("click", ev => { const c = ev.target.closest("[data-r]"); if (c) { $("tip").hidden = true; go(c.dataset.r); } });
$("filters").addEventListener("submit", ev => ev.preventDefault());
$("radar").addEventListener("pointermove", ev => {
  if (ev.pointerType === "touch") return;
  const i = nearest(ev), was = $("radar").querySelector(".on"); was?.classList.remove("on");
  if (i < 0) { $("tip").hidden = true; return; }
  $("radar").querySelector(`[data-i="${i}"]`).classList.add("on");
  const p = marks[i].p; tip(`<b>${esc(p.name)}</b>${outcome(p)}${p.date && settled(p) ? ", " + day(p.date) : ""}`, ev.clientX, ev.clientY);
});
$("radar").addEventListener("pointerleave", () => { $("tip").hidden = true; $("radar").querySelector(".on")?.classList.remove("on"); });
$("radar").addEventListener("click", ev => { const i = nearest(ev); if (i >= 0) { $("tip").hidden = true; go(marks[i].p.id); } });
$("bars").addEventListener("pointermove", ev => { const b = ev.target.closest("[data-y]"); if (!b) { $("tip").hidden = true; return; } const t = D.timeline.find(x => x.y === +b.dataset.y); tip(`<b>${t.y}</b>${sum(t)} ${t.y === 2026 ? "accepted or announced" : "accepted"}`, ev.clientX, ev.clientY); });
$("bars").addEventListener("pointerleave", () => $("tip").hidden = true);
addEventListener("hashchange", () => show(decodeURIComponent(location.hash.slice(1))));

fetch("data.json").then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(d => {
  D = d; byId = Object.fromEntries(d.problems.map(p => [p.id, p]));
  for (const p of d.problems) p.hay = [p.name, p.plain, p.area, ...(p.claims || []).flatMap(k => [k.who, k.model])].join(" ").toLowerCase();
  famById = Object.fromEntries([...d.families, ...d.statements].map(f => [f.id, f])); relById = Object.fromEntries(d.releases.map(x => [x.id, x]));
  for (const f of d.families) f.hay = [f.name, f.plain, f.summary, f.problem, f.posed_by, f.subject].join(" ").toLowerCase();
  fill(); list(); radar();
  new ResizeObserver(radar).observe($("radar")); new ResizeObserver(lanes).observe($("lanes"));
  if (location.hash.length > 1) show(decodeURIComponent(location.hash.slice(1)));
}).catch(e => { $("lede").textContent = "The data could not be loaded. Please reload the page."; console.error(e); });
}
