#!/usr/bin/env python3
"""Group the CHED HEI directory into one record per institution, with campuses.

Run after scripts/scrape-institutions.py: python scripts/clean-institutions.py
Input : apps/web/lib/institutions/data/ched-directory.json          flat [{id, name, region}] from the scraper
Output: apps/web/public/data/philippine-institutions.json            [{id, name, region} | {id, name, campuses: [{id, name, region}]}]
        apps/web/lib/institutions/data/institution-id-mapping.json   {oldId: {institutionId, campusId, oldName[, removed]}}
        --report-dir DIR (optional): review.json, stats.json, name-mapping.json, institutions-with-campuses.md
Names are the only signal the source gives (no parent/branch field), so grouping is a heuristic.
The institution id is the Main campus id when there is one, else the first campus in source order,
so every single-campus id and every Main id stays the id it was before grouping.
"""
import argparse, json, re, collections, unicodedata
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
DATA = ROOT / "apps" / "web" / "lib" / "institutions" / "data"
_args = argparse.ArgumentParser(description=__doc__.splitlines()[1])
_args.add_argument("--source", type=Path, default=DATA / "ched-directory.json", help="flat CHED directory [{id,name,region}]")
_args.add_argument("--catalog", type=Path, default=ROOT / "apps" / "web" / "public" / "data" / "philippine-institutions.json", help="grouped catalog output")
_args.add_argument("--mapping", type=Path, default=DATA / "institution-id-mapping.json", help="old id -> {institutionId, campusId, oldName} output")
_args.add_argument("--localities", type=Path, default=DATA / "ph-localities.json", help="PSGC provinces and cities/municipalities by region, for dropping trailing place suffixes")
_args.add_argument("--report-dir", type=Path, default=None, help="optional: write review.json, stats.json, name-mapping.json and the markdown list here")
ARGS = _args.parse_args()
ARGS.no_reports = ARGS.report_dir is None
SRC_ALL = json.loads(ARGS.source.read_text(encoding="utf-8"))

# Paolo's decisions (2026-11-29): drop placeholder and defunct records, fix known source typos.
# Removed ids stay in id-mapping.json with institutionId/campusId null so the backfill can handle them.
NAME_FIXES = [(r"\bTechonolgy\b", "Technology"), (r"`", "'"), (r"\bWomens\b", "Women's")]
# Paolo's decisions (2026-11-29): groups the name heuristics cannot form on their own. Campus ids
# stay the original CHED ids; "id" is the institution id.
MANUAL_GROUPS = [
    {"name": "Philippine Women's University", "id": "ched-13-13150-bded7b37f826",  # Manila campus
     "campuses": {"ched-13-13150-bded7b37f826": "Manila", "ched-14-14047-17b8f9654d1d": "Baguio City", "ched-13-13151-1afcfed33c48": "Quezon City"}},
    # No Main campus; Tarlac keeps the id this group already had before the manual override.
    {"name": "Philippine Women's University Career Development and Continuing Education Center", "id": "ched-3-3232-3d5f71483805",
     "campuses": {"ched-3-3230-fa9b6ef56a81": "Bataan", "ched-3-3232-3d5f71483805": "Tarlac", "ched-4-04338-c7b91af9c5b5": "Sta. Cruz"}},
]
REMOVE_RULES = [
    ("placeholder", re.compile(r"(?i)^hei name\s*\d*$")),
]
# Only the defunct *campus* of a multi-campus group is dropped; defunct single institutions stay
# (theses from closed schools are still valid).
REMOVE_IDS = {"ched-10-10099-ee710cb3e79c": "defunct-campus"}  # Asian College of Science and Technology (DEFUNCT)
REMOVED = {}
SRC = []
for _r in SRC_ALL:
    _reason = REMOVE_IDS.get(_r["id"]) or next((why for why, rx in REMOVE_RULES if rx.search(_r["name"].strip())), None)
    if _reason:
        REMOVED[_r["id"]] = _reason
        continue
    _name = _r["name"]
    for rx, fix in NAME_FIXES:
        _name = re.sub(rx, fix, _name)
    SRC.append({**_r, "name": _name})

INST_WORDS = r"(?:college|colleges|university|universities|institute|institution|school|academy|seminary|foundation|center|centre|polytechnic|conservatory|lyceum|colegio|universidad|ateneo|academia|system)"
CONNECTORS = {"of", "de", "del", "dela", "ng", "and", "&", "for", "in", "the", "sa", "y"}
ACRONYMS_KEEP = set()  # filled from mixed-case evidence

def strip_accents(s):
    return "".join(c for c in unicodedata.normalize("NFKD", s) if not unicodedata.combining(c))

def key(s):
    s = strip_accents(s).casefold()
    s = s.replace("&", " and ").replace("’", "'")
    s = re.sub(r"\bsaint\b", "st", s)
    s = re.sub(r"\bsto\b\.?", "santo", s)
    s = re.sub(r"\bsta\b\.?", "santa", s)
    s = re.sub(r"['’]", "", s)
    s = re.sub(r"[.,()\-]", " ", s)
    return " ".join(s.split())

def smart_title(s):
    def fix_part(word):
        if word.lower() in CONNECTORS:
            return word.lower()
        core = re.sub(r"[^A-Za-z]", "", word)
        if len(core) <= 5 and core.isupper() and (core in ACRONYMS_KEEP or not re.search(r"[AEIOU]", core[1:] or "X")):
            return word
        return word[:1].upper() + word[1:].lower()
    def fix(word):
        return "-".join(fix_part(part) for part in word.split("-"))
    out = " ".join(fix(w) for w in s.split(" "))
    return out[:1].upper() + out[1:]

INC = re.compile(r"\s*,?\s*\b(?:inc|incorporated)\b\.?(?=\s*(?:,|-|\(|$))", re.I)

def clean_display(name):
    s = " ".join(name.replace("\u2013", "-").replace("\u2014", "-").split())
    s = re.sub(r"\s*\((?:formerly|Formerly)[:\s][^)]*\)", "", s)
    s = INC.sub("", s)
    s = re.sub(r"\s*,\s*,", ",", s)
    s = re.sub(r"\s+-\s*$|[\s,.-]+$", "", s)
    if s.isupper() and len(s) > 6:
        s = smart_title(s)
    return s.strip()

# separators: " - ", "- ", " -", "word-Word", ", ", " (", " at "
SEP = re.compile(r"\s+-\s*|-\s+|(?<=[a-z\u00C0-\u024F.)])-(?=[A-Z\u00C0-\u00DD])|\s*,\s+|\s+\((?=[^)]*\)\s*$)|\s+at\s+(?=[A-Z])")

def split_candidates(s):
    """(base, tail, kind) for every separator position, earliest first."""
    out = []
    for m in SEP.finditer(s):
        base, tail = s[:m.start()].strip(" ,-"), s[m.end():].strip()
        if not base or not tail:
            continue
        kind = "paren" if m.group(0).strip().startswith("(") else ("comma" if "," in m.group(0) else ("at" if " at " in m.group(0) else "dash"))
        if kind == "paren":
            tail = tail.rstrip(")").strip()
        out.append((base, tail, kind))
    return out

def clean_label(tail):
    t = tail.strip(" ,-")
    t = re.sub(r"\s*\(formerly[^)]*\)\s*$", "", t, flags=re.I)
    if t.startswith("(") and t.endswith(")"):
        t = t[1:-1]
    if t.count("(") < t.count(")") and t.endswith(")"):
        t = t[:-1]
    if t.count("(") > t.count(")"):
        t += ")"
    t = re.sub(r"\s+-\s*|\s*-\s+", " - ", t)
    t = re.sub(r"^\(?main\)?\s+campus\b\s*(.+)$", r"Main (\1)", t, flags=re.I).strip()
    t = re.sub(r"\b(?:campus|branch)\b\.?$", "", t, flags=re.I).strip(" ,-")
    t = re.sub(r"^campus\b\s*", "", t, flags=re.I).strip(" ,-")
    t = re.sub(r"^(?:of|de)\s+", "", t, flags=re.I)
    if t.isupper() and len(t) > 3:
        t = smart_title(t)
    if re.fullmatch(r"main", t, re.I):
        t = "Main"
    return t

def place_like(tail):
    toks = tail.split()
    if not toks or len(toks) > 4 or toks[0].lower() in CONNECTORS:
        return False
    if re.search(rf"\b{INST_WORDS}\b", tail, re.I):
        return False
    return all(t[:1].isupper() or t[:1].isdigit() or t.lower() in {"city", "de", "del", "sur", "norte"} for t in toks)

records = []
for order, r in enumerate(SRC):
    disp = clean_display(r["name"])
    code = r["id"].split("-")[2] if r["id"].count("-") >= 3 else ""
    records.append({**r, "order": order, "disp": disp, "key": key(disp), "code": code})

# mixed-case acronym evidence (STI, AMA, ACLC ... seen upper-case inside non-upper names)
for r in records:
    if not r["name"].isupper():
        for w in r["name"].split():
            core = re.sub(r"[^A-Za-z]", "", w)
            if 2 <= len(core) <= 5 and core.isupper():
                ACRONYMS_KEEP.add(core)
for r in records:  # re-title all-caps names now that acronyms are known
    if r["name"].isupper():
        r["disp"] = clean_display(r["name"]); r["key"] = key(r["disp"])

# ---- support for candidate bases --------------------------------------------------------------
support = collections.defaultdict(set)      # base key -> record orders
sep_support = collections.defaultdict(set)  # only separator-derived
full = collections.defaultdict(set)         # full-name key -> orders
for r in records:
    full[r["key"]].add(r["order"])
    r["cands"] = split_candidates(r["disp"])
    for base, tail, kind in r["cands"]:
        k = key(base)
        support[k].add(r["order"]); sep_support[k].add(r["order"])
for k, orders in full.items():
    support[k] |= orders

def strong(k):
    return len(support[k]) >= 2 and len(sep_support[k]) >= 1 and re.search(rf"\b{INST_WORDS}\b", k) is not None

# ---- assign bases ------------------------------------------------------------------------------
for r in records:
    r["base"], r["label"], r["how"] = r["disp"], None, "self"
    for base, tail, kind in r["cands"]:  # earliest (shortest) strong base wins
        if strong(key(base)):
            r["base"], r["label"], r["how"] = base, tail, kind
            break
    if r["how"] == "self" and len(full[r["key"]]) > 1:
        r["how"] = "duplicate-name"

groups = collections.defaultdict(list)
for r in records:
    groups[key(r["base"])].append(r)

# prefix joins: "STI College Alabang" -> "STI College" when that base has >= 2 separator members
prefix_suggestions = []
strong_bases = sorted((k for k, m in groups.items() if sum(1 for x in m if x["how"] in ("dash", "comma", "paren", "at")) >= 2), key=len, reverse=True)
for r in records:
    if r["how"] not in ("self",) or len(groups[key(r["base"])]) > 1:
        continue
    for bk in strong_bases:
        if r["key"].startswith(bk + " ") and bk != r["key"]:
            ntoks = len(bk.split())
            tail = " ".join(r["disp"].split()[ntoks:])
            if place_like(tail):
                groups[r["key"]].remove(r)
                if not groups[r["key"]]: del groups[r["key"]]
                r["base"], r["label"], r["how"] = groups[bk][0]["base"], tail, "prefix"
                groups[bk].append(r)
            elif tail.split()[:1] and tail.split()[0].lower() in {"of", "de"} and place_like(" ".join(tail.split()[1:])) and re.fullmatch(r"[A-Z]{2,5}", groups[bk][0]["base"].split()[0]):
                groups[r["key"]].remove(r)
                if not groups[r["key"]]: del groups[r["key"]]
                r["base"], r["label"], r["how"] = groups[bk][0]["base"], " ".join(tail.split()[1:]), "prefix"
                groups[bk].append(r)
            elif tail.split()[:1] and tail.split()[0].lower() in {"of", "de"} and place_like(" ".join(tail.split()[1:])):
                prefix_suggestions.append({"id": r["id"], "name": r["name"], "suggestedInstitution": groups[bk][0]["base"], "campus": " ".join(tail.split()[1:])})
            break

# ---- generic devotional names: keep separate unless campus wording or one region ----------------
GENERIC = re.compile(r"^(st|saint|santa|santo|holy|our lady|sacred|immaculate|mater|mother|mount carmel|la consolacion|colegio de san|colegio san|san|notre dame|christ|divine|blessed|stella|regina|maria|mary)\b", re.I)
not_merged = []
# Curated multi-campus systems whose devotional names would otherwise trip the guard (extend after review).
KNOWN_SYSTEMS = {key("San Sebastian College"), key("Colegio de San Juan de Letran")}
COTABATO_SPLIT = {"Region XII (SOCCSKSARGEN)", "Bangsamoro Autonomous Region In Muslim Mindanao (BARMM)"}
for gk in list(groups):
    members = groups[gk]
    if len(members) < 2 or not GENERIC.search(members[0]["base"]):
        continue
    base_key = key(members[0]["base"])
    if "university" in base_key or base_key in KNOWN_SYSTEMS:
        continue
    regions = {m["region"] for m in members}
    if regions <= COTABATO_SPLIT:  # Region XII / BARMM relistings of the same school after the 2019 boundary change
        continue
    campus_words = any(re.search(r"\b(campus|main|branch|satellite|extension)\b", m["name"], re.I) for m in members)
    if len(regions) > 1 and not campus_words:
        not_merged.append({"wouldBe": members[0]["base"], "members": [{"id": m["id"], "name": m["name"], "region": m["region"]} for m in members]})
        del groups[gk]
        for m in members:
            m["base"], m["label"], m["how"] = m["disp"], None, "self"
            groups.setdefault(key(m["disp"]) + "#" + m["id"], []).append(m)

# ---- build institutions ------------------------------------------------------------------------
def region_short(reg):
    m = re.search(r"\(([^)]+)\)", reg)
    return m.group(1) if m else reg

institutions, mapping, review = [], {}, collections.defaultdict(list)
for gk, members in groups.items():
    members.sort(key=lambda x: x["order"])
    # extend base by a token prefix shared by every member label (San Sebastian College + Recoletos)
    labels = [m["label"] for m in members]
    if len(members) > 1 and all(labels):
        spans = [list(re.finditer(r"[^\s\-()]+", l)) for l in labels]
        k = 0
        while all(len(sp) > k for sp in spans) and len({sp[k].group(0).casefold() for sp in spans}) == 1:
            k += 1
        lcp = [spans[0][i].group(0) for i in range(k)]
        if lcp and lcp[0].lower() not in CONNECTORS:
            joiner = "-" if any(re.search(r"\w-\w", m["disp"]) for m in members) else " "
            for m, sp in zip(members, spans):
                rest = m["label"][sp[k - 1].end():].strip(" -,()")
                m["base"] = m["base"] + joiner + " ".join(lcp); m["label"] = rest or None
    # display name: most common casing among non-all-caps bases
    bases = collections.Counter(m["base"] for m in members if not m["base"].isupper())
    name = (bases.most_common(1)[0][0] if bases else smart_title(members[0]["base"])).strip(" ,-.")
    camp = []
    for m in members:
        lab = clean_label(m["label"]) if m["label"] else ""
        if not lab:
            lab = "Main"
            if m["label"] is not None: review["empty-campus-label"].append({"id": m["id"], "name": m["name"], "institution": name})
        camp.append({"id": m["id"], "name": lab, "region": m["region"], "_how": m["how"], "_src": m["name"]})
    # same label + same CHED code = the directory listed one campus twice: keep the first, map the rest to it
    seen, dupes = {}, []
    for c in camp:
        k2 = (c["name"].casefold(), c["id"].split("-")[2].lower())
        if k2 in seen:
            dupes.append((c, seen[k2]))
        else:
            seen[k2] = c
    for c, keep in dupes:
        camp.remove(c)
        review["duplicate-record-merged"].append({"dropped": c["id"], "droppedName": c["_src"], "keptAs": keep["id"], "keptName": keep["_src"]})
    # duplicate labels -> disambiguate by region, flag
    cnt = collections.Counter(c["name"].casefold() for c in camp)
    for c in camp:
        if cnt[c["name"].casefold()] > 1:
            review["duplicate-campus-label"].append({"id": c["id"], "name": c["_src"], "institution": name, "campus": c["name"], "region": c["region"]})
            c["name"] = f'{c["name"]} ({region_short(c["region"])})'
    cnt2 = collections.Counter(c["name"].casefold() for c in camp)
    for c in camp:
        if cnt2[c["name"].casefold()] > 1:
            c["name"] = f'{c["name"]} [{c["id"].split("-")[2]}]'
    mains = [c for c in camp if c["name"].casefold().startswith("main")]
    canonical = (mains[0] if mains else camp[0])["id"]
    if len(camp) == 1:
        c = camp[0]
        inst = {"id": c["id"], "name": name, "region": c["region"]}
        mapping[c["id"]] = {"institutionId": c["id"], "campusId": None}
        for d2, keep in dupes:
            mapping[d2["id"]] = {"institutionId": c["id"], "campusId": None}
    else:
        camp.sort(key=lambda c: (not c["name"].casefold().startswith("main"), c["name"].casefold()))
        inst = {"id": canonical, "name": name, "campuses": [{"id": c["id"], "name": c["name"], "region": c["region"]} for c in camp]}
        for c in camp:
            mapping[c["id"]] = {"institutionId": canonical, "campusId": c["id"]}
        for c, keep in dupes:
            mapping[c["id"]] = {"institutionId": canonical, "campusId": keep["id"]}
        regions = {c["region"] for c in camp}
        hows = {c["_how"] for c in camp}
        system = re.search(r"state university|state college|polytechnic university of the philippines|university of the philippines|technological university|university system", name, re.I)
        campus_words = any(re.search(r"\b(campus|main|branch|satellite|extension)\b", c["_src"], re.I) for c in camp)
        inst_word_labels = [c for c in camp if re.search(rf"\b{INST_WORDS}\b", c["name"], re.I)]
        if inst_word_labels:
            review["campus-label-looks-like-own-institution"].append({"institution": name, "id": canonical, "campuses": [c["_src"] for c in inst_word_labels]})
        if "prefix" in hows:
            review["prefix-joined"].append({"institution": name, "id": canonical, "joined": [c["_src"] for c in camp if c["_how"] == "prefix"]})
        if not system and not campus_words and len(regions) > 1:
            review["multi-region-without-campus-wording"].append({"institution": name, "id": canonical, "count": len(camp), "regions": sorted(region_short(x) for x in regions), "members": [c["_src"] for c in camp]})
        inst["_confidence"] = "high" if (system or campus_words) else ("medium" if "prefix" not in hows and len(regions) == 1 else "review")
    inst["_sort"] = name.casefold()
    institutions.append(inst)

# ---- manual groups ---------------------------------------------------------------------------
_region_of = {r["id"]: r["region"] for r in SRC}
for mg in MANUAL_GROUPS:
    wanted = set(mg["campuses"])
    assert mg["id"] in wanted and wanted <= set(_region_of), mg["name"]
    for inst in [i for i in institutions if {c["id"] for c in i.get("campuses", [{"id": i["id"]}])} & wanted]:
        members = {c["id"] for c in inst.get("campuses", [{"id": inst["id"]}])}
        assert members <= wanted, f'{inst["name"]} has records outside the manual group {mg["name"]}'
        institutions.remove(inst)
    campuses = sorted(({"id": cid, "name": label, "region": _region_of[cid]} for cid, label in mg["campuses"].items()), key=lambda c: c["name"].casefold())
    institutions.append({"id": mg["id"], "name": mg["name"], "campuses": campuses, "_confidence": "high", "_sort": mg["name"].casefold()})
    for cid in wanted:
        mapping[cid] = {"institutionId": mg["id"], "campusId": cid}
    review["manual-group"].append({"institution": mg["name"], "id": mg["id"], "campuses": [c["name"] for c in campuses]})

# placeholders / junk
for r in records:
    if re.fullmatch(r"(?i)(hei name.*|test.*|n/?a|none|sample.*)", r["name"].strip()):
        review["placeholder-record"].append({"id": r["id"], "name": r["name"], "region": r["region"]})

# CHED code root signal: 13155 vs 13155P etc. in different institutions
root_of = {}
for r in records:
    m = re.fullmatch(r"0*(\d{3,})([A-Za-z])?", r["code"])
    if m: root_of.setdefault(m.group(1), []).append((r, bool(m.group(2))))
for root, rs in root_of.items():
    if any(s for _, s in rs) and len(rs) > 1:
        insts = {mapping[r["id"]]["institutionId"] for r, _ in rs}
        if len(insts) > 1:
            review["ched-code-family-split"].append({"codeRoot": root, "records": [{"id": r["id"], "name": r["name"]} for r, _ in rs]})

# brand families split into several institutions (first token acronym, e.g. ABE / AMA / STI)
fam = collections.defaultdict(set)
names_by_id = {i["id"]: i["name"] for i in institutions}
for i in institutions:
    first = i["name"].split()[0]
    if re.fullmatch(r"[A-Z]{2,5}", first): fam[first].add(i["id"])
for f, ids in sorted(fam.items()):
    if len(ids) > 1:
        review["brand-family-split"].append({"brand": f, "institutions": sorted(names_by_id[x] for x in ids)})
review["suggested-of-place-merges"] = prefix_suggestions
review["not-merged-generic-name"] = not_merged

# prefix-only families (no separator evidence), e.g. "Informatics College Bicutan / Cebu / ..." -> suggestion only
fam2 = collections.defaultdict(list)
for i in institutions:
    if "campuses" in i: continue
    toks = i["name"].split()
    for n in range(2, len(toks)):
        if re.fullmatch(INST_WORDS, toks[n - 1], re.I) and place_like(" ".join(toks[n:])):
            fam2[key(" ".join(toks[:n]))].append(i); break
review["suggested-prefix-only-families"] = [
    {"base": v[0]["name"].split()[:len(k.split())] and " ".join(v[0]["name"].split()[:len(k.split())]), "members": [m["name"] for m in v], "ids": [m["id"] for m in v]}
    for k, v in sorted(fam2.items()) if len(v) >= 2]

# ---- trailing city / municipality / province suffixes ------------------------------------------
# "Ateneo de Manila University, Quezon City" -> "Ateneo de Manila University". A comma part is only
# dropped when every dropped part is a PSGC province or city/municipality of the record's own region,
# what is left still names an institution, and no other institution already has the shorter name
# (that would be a merge, which is flagged for review instead of applied).
LOCALITY_ALIASES = {"qc": "quezon city", "q c": "quezon city", "ne": "nueva ecija", "n e": "nueva ecija"}

def locality_key(s):
    k = key(s)
    k = re.sub(r"\(capital\)|\bcapital\b", "", k)
    k = re.sub(r"^city of\s+|\s+city$", "", k.strip())
    return LOCALITY_ALIASES.get(" ".join(k.split()), " ".join(k.split()))

def region_tokens(region):
    toks = set()
    m = re.match(r"\s*(Region\s+[IVXL]+(?:-[AB])?)", region)
    if m: toks.add(m.group(1).upper())
    for abbr in re.findall(r"\(([A-Z]{3,})\)", region) + re.findall(r"\b(MIMAROPA|NCR|CAR|BARMM|ARMM|NIR)\b", region):
        toks.add({"BARMM": "ARMM"}.get(abbr, abbr))
    if "NIR" in toks: toks |= {"REGION VI", "REGION VII"}  # Negros Island Region provinces came from VI and VII
    if "MIMAROPA" in toks: toks.add("REGION IV-B")
    return toks

LOCALITIES = collections.defaultdict(set)  # region token -> locality keys
if ARGS.localities.exists():
    for _reg, _names in json.loads(ARGS.localities.read_text(encoding="utf-8"))["regions"].items():
        for _tok in region_tokens(_reg):
            LOCALITIES[_tok] |= {locality_key(n) for n in _names}
            LOCALITIES[_tok] |= {key(n) for n in _names}

def locality_in_region(part, region):
    k, k2 = locality_key(part), key(part)
    return any(k in LOCALITIES[t] or k2 in LOCALITIES[t] for t in region_tokens(region))

def strip_city_suffix(name, region):
    """Shortest institution name left after dropping trailing locality parts, or None."""
    parts = [p.strip() for p in name.split(",")]
    best = None
    for cut in range(len(parts) - 1, 0, -1):
        dropped, rest = parts[cut:], ", ".join(parts[:cut]).strip()
        if not all(p and locality_in_region(p, region) for p in dropped):
            break
        if re.search(rf"\b{INST_WORDS}\b", rest, re.I):
            best = (rest, ", ".join(dropped))
    return best

def near_key(s):
    return re.sub(r"^the\s+", "", key(s))

# Two passes: collect every candidate first, so a shorter name two records would share is never
# given to either of them.
candidates = []
for i in institutions:
    if "campuses" in i or "," not in i["name"]:
        continue
    found = strip_city_suffix(i["name"], i["region"])
    if found and found[0].count("(") == found[0].count(")"):
        candidates.append((i, *found))
existing = collections.defaultdict(list)
for i in institutions:
    existing[near_key(i["name"])].append(i["name"])
wanted = collections.Counter(near_key(short) for _, short, _ in candidates)
def contains_locality(name, region):
    words = re.split(r"[\s\-]+", key(name))
    # Not the opening words or a saint's name: "Sto. Tomas College" names a saint, not the town.
    grams = {" ".join(words[a:b]) for a in range(1, len(words)) if words[a - 1] not in {"st", "santo", "santa", "san", "saint"} for b in range(a + 1, min(len(words), a + 3) + 1)}
    return any(g in LOCALITIES[t] for t in region_tokens(region) for g in grams)

for i, short, dropped in candidates:
    # A devotional name ("Saint Joseph College") is told apart only by its place: keep the suffix
    # unless the shorter name still carries a place of its region ("Mt. Carmel College of Bocaue").
    if (GENERIC.search(short) or re.match(r"(?i)^(sto|sta)\b", short)) and not contains_locality(short, i["region"]):
        review["city-suffix-kept-generic-name"].append({"id": i["id"], "name": i["name"], "region": i["region"], "wouldBe": short})
        continue
    others = [n for n in existing[near_key(short)] if n != i["name"]]
    siblings = [c[0]["name"] for c in candidates if c[0] is not i and near_key(c[1]) == near_key(short)]
    if others or wanted[near_key(short)] > 1:
        review["city-suffix-kept-would-merge"].append({"id": i["id"], "name": i["name"], "region": i["region"], "wouldBe": short, "existing": others, "alsoStrippingTo": siblings})
        continue
    review["city-suffix-stripped"].append({"id": i["id"], "from": i["name"], "to": short, "dropped": dropped, "region": i["region"]})
    i["name"], i["_sort"] = short, short.casefold()

institutions.sort(key=lambda i: (i["_sort"], i["id"]))
public = []
for i in institutions:
    public.append({k: v for k, v in i.items() if not k.startswith("_")})
ARGS.catalog.write_text(json.dumps(public, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
for _id, _why in REMOVED.items():
    mapping[_id] = {"institutionId": None, "campusId": None, "removed": _why}
review["removed-records"] = [{"id": r["id"], "name": r["name"], "reason": REMOVED[r["id"]]} for r in SRC_ALL if r["id"] in REMOVED]
# by-name mapping: projects store the institution NAME today, so the backfill keys on the old name
src_name = {r["id"]: r["name"] for r in SRC_ALL}
by_name = collections.defaultdict(list)
for old_id, target in mapping.items():
    entry = {"oldId": old_id, **target}
    if entry not in by_name[" ".join(src_name[old_id].split()).casefold()]:
        by_name[" ".join(src_name[old_id].split()).casefold()].append(entry)
for k in by_name:
    targets = {(e["institutionId"], e["campusId"]) for e in by_name[k]}
    if len(targets) > 1:
        review["old-name-maps-to-several-targets"].append({"oldName": k, "targets": by_name[k]})
if not ARGS.no_reports: (ARGS.report_dir / "name-mapping.json").write_text(json.dumps(dict(sorted(by_name.items())), ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
name_count = collections.Counter(i["name"].casefold() for i in institutions)
review["institution-name-not-unique"] = [{"name": n, "ids": [i["id"] for i in institutions if i["name"].casefold() == n]} for n, c in sorted(name_count.items()) if c > 1]
mapping = {k: {**v, "oldName": src_name[k]} for k, v in mapping.items()}
# one entry per line keeps diffs readable without the size of a fully indented file
ARGS.mapping.write_text("{\n" + ",\n".join(f"{json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}" for k, v in sorted(mapping.items())) + "\n}\n", encoding="utf-8")
if not ARGS.no_reports: (ARGS.report_dir / "review.json").write_text(json.dumps(review, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

multi = [i for i in institutions if "campuses" in i]
stats = {
    "originalRecords": len(SRC_ALL),
    "removedRecords": len(REMOVED),
    "institutions": len(institutions),
    "multiCampusInstitutions": len(multi),
    "singleCampusInstitutions": len(institutions) - len(multi),
    "campusesInMultiCampusInstitutions": sum(len(i["campuses"]) for i in multi),
    "recordsMapped": len(mapping),
    "confidence": dict(collections.Counter(i["_confidence"] for i in multi)),
    "review": {k: len(v) for k, v in review.items()},
}
if not ARGS.no_reports: (ARGS.report_dir / "stats.json").write_text(json.dumps(stats, indent=1) + "\n")
assert set(mapping) == {r["id"] for r in SRC_ALL}, "every source id must map exactly once"

# markdown list
md = ["# Unarchive institutions: cleaned list", "", f"Generated by `clean_institutions.py` from the CHED HEIDA directory ({len(SRC_ALL)} records, {len(REMOVED)} removed).", "",
      "## Stats", "", *[f"- {k}: {v}" for k, v in stats.items()], "",
      "## Multi-campus institutions", "", "Confidence: high = state/system naming or explicit campus wording; medium = same-region separator split; review = needs a decision (see review section).", ""]
for i in multi:
    md.append(f"### {i['name']}  ")
    md.append(f"`{i['id']}` · {len(i['campuses'])} campuses · confidence: {i['_confidence']}")
    md.append("")
    for c in i["campuses"]:
        src = next(r['name'] for r in records if r['id'] == c['id'])
        md.append(f"- {c['name']} — {region_short(c['region'])} — `{c['id']}` (source: {src})")
    md.append("")
md += ["## Single-campus institutions", "", "| Institution | Region | id |", "|---|---|---|"]
for i in institutions:
    if "campuses" not in i:
        md.append(f"| {i['name']} | {region_short(i['region'])} | `{i['id']}` |")
md += ["", "## Review", "", "See review.json for the full lists. Counts:", "", *[f"- {k}: {len(v)}" for k, v in review.items()]]
if not ARGS.no_reports: (ARGS.report_dir / "institutions-with-campuses.md").write_text("\n".join(md) + "\n", encoding="utf-8")
print(json.dumps(stats, indent=1))
