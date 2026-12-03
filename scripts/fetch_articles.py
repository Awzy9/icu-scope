#!/usr/bin/env python3
"""Pull recent ICU/critical-care literature from PubMed, grouped by organ system."""

import email.utils
import html
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone

sys.path.insert(0, os.path.dirname(__file__))
from evidence import publish as ev_publish, http as ev_http  # noqa: E402
from evidence.pipeline import Pipeline as EvidencePipeline  # noqa: E402
from discovery import engine as disc_engine, ledger as disc_ledger, reconcile as disc_reconcile, status as disc_status, sync as disc_sync, relevance as disc_relevance  # noqa: E402

# Clinical-evidence safety gate (see EVIDENCE_SAFETY.md). Set in main().
EVIDENCE = None
PRUNE_HOOK = None
DISCOVERY = None
RUN_STARTED = time.time()

EUTILS = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils"
TOOL = "icu-scope"
CONTACT_EMAIL = os.environ.get("CONTACT_EMAIL", "")
RELDATE_DAYS = int(os.environ.get("RELDATE_DAYS", "120"))
MAX_PER_CATEGORY = int(os.environ.get("MAX_PER_CATEGORY", "8"))
TRENDING_DAYS = int(os.environ.get("TRENDING_DAYS", "30"))
TRENDING_CANDIDATES = int(os.environ.get("TRENDING_CANDIDATES", "60"))
TRENDING_TOP_N = int(os.environ.get("TRENDING_TOP_N", "10"))
FOAMED_DAYS = int(os.environ.get("FOAMED_DAYS", "30"))
FOAMED_MAX_PER_SOURCE = int(os.environ.get("FOAMED_MAX_PER_SOURCE", "6"))
FOAMED_TOTAL_MAX = int(os.environ.get("FOAMED_TOTAL_MAX", "15"))

# The Bottom Line (thebottomline.org.uk): UK-based EBM appraisals of
# individual critical care trials. Kept as its own section rather than
# folded into FOAMed & Blogs — it's structured trial appraisal, not general
# commentary.
BOTTOM_LINE_FEED = "https://thebottomline.org.uk/feed/"
BOTTOM_LINE_DAYS = int(os.environ.get("BOTTOM_LINE_DAYS", "60"))
BOTTOM_LINE_MAX = int(os.environ.get("BOTTOM_LINE_MAX", "10"))

MEDRXIV_API = "https://api.biorxiv.org/details/medrxiv"
MEDRXIV_CATEGORY = "intensive care and critical care medicine"
PREPRINT_DAYS = int(os.environ.get("PREPRINT_DAYS", "14"))
PREPRINT_MAX = int(os.environ.get("PREPRINT_MAX", "10"))

CLINICALTRIALS_API = "https://clinicaltrials.gov/api/v2/studies"
CLINICALTRIALS_CONDITIONS = "critical illness OR critical care OR intensive care unit OR sepsis OR septic shock OR ARDS"
TRIALS_DAYS = int(os.environ.get("TRIALS_DAYS", "30"))
TRIALS_CANDIDATES = int(os.environ.get("TRIALS_CANDIDATES", "40"))
TRIALS_MAX = int(os.environ.get("TRIALS_MAX", "10"))

REQUEST_DELAY = 0.4  # stay under NCBI's 3 req/sec unauthenticated limit

GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")
GROQ_MODEL = os.environ.get("GROQ_MODEL", "openai/gpt-oss-20b")
GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions"
AI_SUMMARY_MAX_PER_RUN = int(os.environ.get("AI_SUMMARY_MAX_PER_RUN", "40"))
AI_REQUEST_DELAY = 0.6

# Optional: powers client-side semantic search (see cloudflare-worker/ +
# README "Semantic search"). Without this secret, embeddings.json simply
# never gets written and the frontend's semantic-search button stays hidden.
HF_API_TOKEN = os.environ.get("HF_API_TOKEN", "")
HF_EMBEDDING_MODEL = os.environ.get("HF_EMBEDDING_MODEL", "BAAI/bge-small-en-v1.5")
HF_EMBEDDING_ENDPOINT = f"https://api-inference.huggingface.co/pipeline/feature-extraction/{HF_EMBEDDING_MODEL}"
EMBEDDING_MAX_PER_RUN = int(os.environ.get("EMBEDDING_MAX_PER_RUN", "60"))
EMBEDDING_REQUEST_DELAY = 0.3

ICU_CONTEXT = (
    '("critical care"[MeSH] OR "intensive care units"[MeSH] OR "critical illness"[MeSH] OR "critically ill") '
    'NOT (pediatric*[Title] OR paediatric*[Title] OR neonat*[Title] OR infant*[Title] OR child*[Title] '
    'OR adolescent*[Title] OR "infant, newborn"[MeSH] OR "pediatrics"[MeSH] OR "child"[MeSH] OR "adolescent"[MeSH])'
)

# Category feeds and trending are restricted to this journal allowlist —
# the "best" general + critical-care-specific journals — rather than a
# broad keyword search across every indexed journal.
JOURNAL_FILTER = (
    '("N Engl J Med"[Journal] OR "JAMA"[Journal] OR "Lancet"[Journal] '
    'OR "Lancet Respir Med"[Journal] OR "Intensive Care Med"[Journal] '
    'OR "Crit Care Med"[Journal] OR "Am J Respir Crit Care Med"[Journal] '
    'OR "Chest"[Journal] OR "Crit Care"[Journal] OR "BMJ"[Journal] '
    'OR "Cochrane Database Syst Rev"[Journal])'
)

# Substring matchers for is_top_journal() below. "lancet", "critical care",
# and "bmj" are handled separately (bare-name-or-"(London, England)"-suffix
# check) since a plain substring match would also catch sister journals
# like "Lancet Oncology", "Journal of Critical Care", or "BMJ Open".
TOP_JOURNAL_MATCHERS = [
    "new england journal of medicine",
    "jama",
    "lancet respiratory medicine",
    "intensive care medicine",
    "critical care medicine",
    "chest",
    "american journal of respiratory and critical care medicine",
    "cochrane database of systematic reviews",
]
TOP_JOURNAL_BARE_NAMES = ("lancet", "critical care", "bmj")

PUB_TYPE_PRIORITY = [
    "Randomized Controlled Trial",
    "Meta-Analysis",
    "Systematic Review",
    "Practice Guideline",
    "Guideline",
    "Multicenter Study",
    "Clinical Trial",
    "Comparative Study",
    "Observational Study",
    "Case Reports",
    "Review",
]

GUIDELINE_DAYS = int(os.environ.get("GUIDELINE_DAYS", "180"))
GUIDELINE_MAX = int(os.environ.get("GUIDELINE_MAX", "10"))

KSA_DAYS = int(os.environ.get("KSA_DAYS", "365"))
KSA_MAX = int(os.environ.get("KSA_MAX", "25"))

# "This Week's Articles" is a temporary holding shelf, not a permanent
# category: an article shows up here (and only here, pulled out of its
# organ-system category) for THIS_WEEK_DAYS based on its own pubdate, then
# "graduates" into that category once it's no longer this recent. Purely a
# reorganization of already-fetched data -- no extra PubMed query needed,
# recomputed fresh every run so nothing needs to track when an article
# last moved.
THIS_WEEK_DAYS = int(os.environ.get("THIS_WEEK_DAYS", "7"))

# Rotating link-liveness check: archives never shrink, so DOI/FOAMed/preprint
# links can rot silently over time. Only a bounded number are (re-)checked
# per run, oldest-checked-first, so the whole archive gets covered gradually
# without hammering external hosts on every fetch.
LINK_CHECK_MAX_PER_RUN = int(os.environ.get("LINK_CHECK_MAX_PER_RUN", "25"))
LINK_CHECK_RECHECK_DAYS = int(os.environ.get("LINK_CHECK_RECHECK_DAYS", "30"))

# Matched against title+abstract (lowercase) to badge guidelines issued by a
# named critical-care society, in addition to whatever PubMed's own
# guideline[pt] tagging catches. Full phrases are safe to substring-match
# directly; see SOCIETY_ACRONYM_MATCHERS below for the short forms.
SOCIETY_GUIDELINE_MATCHERS = [
    ("surviving sepsis campaign", "Surviving Sepsis Campaign"),
    ("society of critical care medicine", "SCCM"),
    ("european society of intensive care medicine", "ESICM"),
    ("american thoracic society", "ATS"),
    ("european respiratory society", "ERS"),
    ("infectious diseases society of america", "IDSA"),
    ("european society of clinical microbiology and infectious diseases", "ESCMID"),
    ("american heart association", "AHA"),
    ("american college of cardiology", "ACC"),
    ("kidney disease: improving global outcomes", "KDIGO"),
    ("kidney disease improving global outcomes", "KDIGO"),
]

# Guideline titles very often cite these bodies by acronym only (e.g. "2024
# KDIGO Clinical Practice Guideline..."). Unlike the full phrases above, a
# naive substring check on a 3-6 letter acronym risks false positives inside
# ordinary words (e.g. "acc" inside "according"), so these are matched with
# word boundaries instead.
SOCIETY_ACRONYM_MATCHERS = [
    ("kdigo", "KDIGO"),
    ("idsa", "IDSA"),
    ("escmid", "ESCMID"),
    ("aha", "AHA"),
    ("acc", "ACC"),
    ("ats", "ATS"),
    ("ers", "ERS"),
    ("sccm", "SCCM"),
    ("esicm", "ESICM"),
]

FOAMED_KEYWORDS = [
    "critical care", "intensive care", "icu", "resuscitat", "sepsis", "septic",
    "shock", "ventilat", "intubat", "airway", "ards", "vasopressor", "hemodynamic",
    "cardiac arrest", "crrt", "renal replacement", "status epilepticus", "toxicology",
    "overdose", "dka", "acidosis", "coagulopathy", "transfusion", "trauma",
]

FOAMED_SOURCES = [
    {"name": "EMCrit", "feed": "https://emcrit.org/feed/", "filter_keywords": False},
    {"name": "PulmCrit", "feed": "https://emcrit.org/category/pulmcrit/feed/", "filter_keywords": False},
    {"name": "REBEL EM", "feed": "https://rebelem.com/feed/", "filter_keywords": True},
    {"name": "LITFL", "feed": "https://litfl.com/feed/", "filter_keywords": True},
]

CATEGORIES = [
    {
        "id": "cardiovascular",
        "label": "Cardiovascular",
        "abbr": "CVS",
        # Bare "shock", "vasopressor", and "hemodynamic" used to be in this
        # list, but those are generic ICU terms used across every organ
        # system (cerebral hemodynamics in a neuro article, hemorrhagic
        # shock in a GI-bleed article, vasopressors for any shock state) —
        # not cardiac-specific, so they were sweeping unrelated articles
        # into this category. Replaced with "cardiogenic shock" (the
        # actual cardiac subtype) plus explicit cardiac diagnoses.
        "query": f'{ICU_CONTEXT} AND ("cardiovascular diseases"[MeSH] OR "cardiac arrest" OR arrhythmia OR "cardiogenic shock" OR "heart failure" OR "myocardial infarction" OR "acute coronary syndrome")',
    },
    {
        "id": "respiratory",
        "label": "Respiratory",
        "abbr": "Resp",
        "query": f'{ICU_CONTEXT} AND (ARDS OR "mechanical ventilation" OR "respiratory failure" OR "acute respiratory distress syndrome" OR extubation OR weaning)',
    },
    {
        "id": "neurology",
        "label": "Neurology",
        "abbr": "Neuro",
        "query": f'{ICU_CONTEXT} AND ("nervous system diseases"[MeSH] OR delirium OR "traumatic brain injury" OR stroke OR sedation OR "status epilepticus" OR "brain injury")',
    },
    {
        "id": "renal",
        "label": "Renal",
        "abbr": "Renal",
        "query": f'{ICU_CONTEXT} AND ("acute kidney injury" OR "renal replacement therapy" OR CRRT OR dialysis OR "fluid balance")',
    },
    {
        "id": "gi-nutrition",
        "label": "GI & Nutrition",
        "abbr": "GI",
        "query": f'{ICU_CONTEXT} AND ("enteral nutrition" OR "gastrointestinal hemorrhage" OR "parenteral nutrition" OR "critical illness"[MeSH] AND nutrition OR "liver failure")',
    },
    {
        "id": "endocrine-metabolic",
        "label": "Endocrine & Metabolic",
        "abbr": "Endo",
        "query": f'{ICU_CONTEXT} AND (glycemic OR hyperglycemia OR "adrenal insufficiency" OR thyroid OR "metabolic acidosis")',
    },
    {
        "id": "infectious-sepsis",
        "label": "Infectious Disease & Sepsis",
        "abbr": "ID/Sepsis",
        "query": f'{ICU_CONTEXT} AND (sepsis OR "septic shock" OR antimicrobial OR "ventilator-associated pneumonia" OR bacteremia)',
    },
    {
        "id": "hematology-coag",
        "label": "Hematology & Coagulation",
        "abbr": "Heme",
        "query": f'{ICU_CONTEXT} AND (coagulopathy OR transfusion OR "disseminated intravascular coagulation" OR anticoagulation OR thrombocytopenia)',
    },
    {
        "id": "trauma-surgical",
        "label": "Trauma & Surgical",
        "abbr": "Trauma",
        "query": f'{ICU_CONTEXT} AND (trauma OR "postoperative care" OR "surgical critical care" OR polytrauma OR "damage control")',
    },
    {
        "id": "procedures-pocus",
        "label": "Procedures & POCUS",
        "abbr": "Procedures",
        "query": f'{ICU_CONTEXT} AND ("point-of-care ultrasound" OR POCUS OR "critical care ultrasonography" OR intubation OR tracheostomy OR "central venous catheterization" OR "arterial catheterization" OR "chest tube" OR thoracostomy OR bronchoscopy)',
    },
    {
        "id": "general-critical-care",
        "label": "General Critical Care",
        "abbr": "General",
        # Display bucket for general ICU / obstetric critical-care literature. Population is driven by scripts/discovery
        # (multi-strategy, paginated); this query is retained only for the legacy build_category() helper.
        "query": f'{ICU_CONTEXT}',
    },
    {
        "id": "pharmacology",
        "label": "Pharmacology",
        "abbr": "Pharm",
        "query": f'{ICU_CONTEXT} AND ("critical care pharmacotherapy"[MeSH Terms] OR "drug-related side effects and adverse reactions"[MeSH] OR "pharmacokinetics"[MeSH] AND "critical illness"[MeSH] OR sedation OR analgosedation OR "drug dosing" OR "therapeutic drug monitoring")',
    },
]


def _get(url, params):
    """HTTP GET with per-host pacing, exponential backoff and Retry-After handling for 429/5xx/timeouts (evidence.http).
    Previously only HTTP 429 was retried, so a single transient 500 silently emptied a whole category for the day."""
    return ev_http.request(url, params, retries=4, base_delay=2.0)


def esearch(query, reldate, retmax):
    params = {
        "db": "pubmed",
        "term": query,
        "retmode": "json",
        "retmax": retmax,
        "datetype": "pdat",
        "reldate": reldate,
        "tool": TOOL,
        "email": CONTACT_EMAIL,
    }
    data = json.loads(_get(f"{EUTILS}/esearch.fcgi", params))
    return data.get("esearchresult", {}).get("idlist", [])


def esummary(pmids):
    if not pmids:
        return {}
    params = {
        "db": "pubmed",
        "id": ",".join(pmids),
        "retmode": "json",
        "tool": TOOL,
        "email": CONTACT_EMAIL,
    }
    data = json.loads(_get(f"{EUTILS}/esummary.fcgi", params))
    result = data.get("result", {})
    return {uid: result[uid] for uid in result.get("uids", [])}


def efetch_abstracts(pmids):
    if not pmids:
        return {}
    params = {
        "db": "pubmed",
        "id": ",".join(pmids),
        "retmode": "xml",
        "rettype": "abstract",
        "tool": TOOL,
        "email": CONTACT_EMAIL,
    }
    raw = _get(f"{EUTILS}/efetch.fcgi", params)
    abstracts = {}
    try:
        root = ET.fromstring(raw)
    except ET.ParseError:
        return abstracts
    for article in root.findall(".//PubmedArticle"):
        pmid_el = article.find(".//PMID")
        if pmid_el is None:
            continue
        pmid = pmid_el.text
        texts = []
        for ab in article.findall(".//Abstract/AbstractText"):
            label = ab.get("Label")
            text = "".join(ab.itertext()).strip()
            if not text:
                continue
            texts.append(f"{label}: {text}" if label else text)
        if texts:
            abstracts[pmid] = " ".join(texts)
    return abstracts


def efetch_with_first_author_affiliation(pmids):
    """Like efetch_abstracts, but also captures the first listed author's
    affiliation string per article.

    PubMed's "[AD]" affiliation-field search (used by build_ksa) matches
    *any* author's affiliation on the paper — so a large multi-national
    trial or review with a long author list gets flagged just because one
    minor co-author happens to be Saudi-affiliated, even though the study
    wasn't led or conducted there. Restricting to the first author's
    affiliation (the standard bibliometric proxy for where a study was
    primarily done) filters those false positives out.
    """
    if not pmids:
        return {}, {}
    params = {
        "db": "pubmed",
        "id": ",".join(pmids),
        "retmode": "xml",
        "rettype": "abstract",
        "tool": TOOL,
        "email": CONTACT_EMAIL,
    }
    raw = _get(f"{EUTILS}/efetch.fcgi", params)
    abstracts = {}
    first_author_affiliations = {}
    try:
        root = ET.fromstring(raw)
    except ET.ParseError:
        return abstracts, first_author_affiliations
    for article in root.findall(".//PubmedArticle"):
        pmid_el = article.find(".//PMID")
        if pmid_el is None:
            continue
        pmid = pmid_el.text
        texts = []
        for ab in article.findall(".//Abstract/AbstractText"):
            label = ab.get("Label")
            text = "".join(ab.itertext()).strip()
            if not text:
                continue
            texts.append(f"{label}: {text}" if label else text)
        if texts:
            abstracts[pmid] = " ".join(texts)

        authors = article.findall(".//AuthorList/Author")
        if authors:
            affiliations = [
                "".join(aff.itertext()).strip()
                for aff in authors[0].findall("./AffiliationInfo/Affiliation")
            ]
            affiliations = [a for a in affiliations if a]
            if affiliations:
                first_author_affiliations[pmid] = " ".join(affiliations)
    return abstracts, first_author_affiliations


def doi_for(summary):
    for aid in summary.get("articleids", []):
        if aid.get("idtype") == "doi":
            return aid.get("value")
    return None


def pmcid_for(summary):
    for aid in summary.get("articleids", []):
        if aid.get("idtype") == "pmc":
            return aid.get("value")
    return None


def is_top_journal(journal_name):
    lowered = (journal_name or "").lower().strip()
    for base in TOP_JOURNAL_BARE_NAMES:
        if lowered == base or lowered.startswith(base + " ("):
            return True
    return any(m in lowered for m in TOP_JOURNAL_MATCHERS)


def normalize_pub_type(pubtypes):
    for candidate in PUB_TYPE_PRIORITY:
        if candidate in pubtypes:
            return candidate
    return "Study"


def article_from_summary(pmid, s, abstracts):
    authors = [a["name"] for a in s.get("authors", []) if a.get("name")]
    journal = s.get("fulljournalname") or s.get("source", "")
    pmcid = pmcid_for(s)
    return {
        "pmid": pmid,
        "title": re.sub(r"\s+", " ", s.get("title", "")).strip(),
        "journal": journal,
        "pubdate": s.get("pubdate", ""),
        "authors": authors,
        "doi": doi_for(s),
        "abstract": abstracts.get(pmid, ""),
        "citation_count": int(s.get("pmcrefcount") or 0),
        "is_top_journal": is_top_journal(journal),
        "study_type": normalize_pub_type(s.get("pubtype", [])),
        "volume": s.get("volume", ""),
        "issue": s.get("issue", ""),
        "pages": s.get("pages", ""),
        "is_open_access": bool(pmcid),
        "pmc_url": f"https://www.ncbi.nlm.nih.gov/pmc/articles/{pmcid}/" if pmcid else None,
        "url": f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/",
    }


def build_category(cat):
    query = f'{cat["query"]} AND {JOURNAL_FILTER}'
    pmids = esearch(query, RELDATE_DAYS, MAX_PER_CATEGORY)
    time.sleep(REQUEST_DELAY)

    summaries = esummary(pmids)
    time.sleep(REQUEST_DELAY)
    abstracts = efetch_abstracts(pmids)
    time.sleep(REQUEST_DELAY)

    articles = []
    for pmid in pmids:
        s = summaries.get(pmid)
        if not s:
            continue
        articles.append(article_from_summary(pmid, s, abstracts))
    return articles


def build_trending():
    query = f'{ICU_CONTEXT} AND {JOURNAL_FILTER}'
    pmids = esearch(query, TRENDING_DAYS, TRENDING_CANDIDATES)
    time.sleep(REQUEST_DELAY)
    summaries = esummary(pmids)
    time.sleep(REQUEST_DELAY)

    ranked = sorted(
        summaries.items(),
        key=lambda kv: int(kv[1].get("pmcrefcount") or 0),
        reverse=True,
    )[:TRENDING_TOP_N]
    top_pmids = [pmid for pmid, _ in ranked]

    abstracts = efetch_abstracts(top_pmids)
    time.sleep(REQUEST_DELAY)

    return [article_from_summary(pmid, s, abstracts) for pmid, s in ranked]


def detect_society(title, abstract):
    haystack = f"{title} {abstract}".lower()
    for needle, name in SOCIETY_GUIDELINE_MATCHERS:
        if needle in haystack:
            return name
    for needle, name in SOCIETY_ACRONYM_MATCHERS:
        if re.search(rf"\b{re.escape(needle)}\b", haystack):
            return name
    return None


def build_guidelines():
    query = (
        f'{ICU_CONTEXT} AND (guideline[pt] OR "practice guideline"[pt] '
        'OR "consensus development conference"[pt] '
        'OR "Surviving Sepsis Campaign"[Title/Abstract] '
        'OR "Society of Critical Care Medicine"[Title/Abstract] '
        'OR "European Society of Intensive Care Medicine"[Title/Abstract] '
        'OR "American Thoracic Society"[Title/Abstract] '
        'OR "European Respiratory Society"[Title/Abstract] '
        'OR "Infectious Diseases Society of America"[Title/Abstract] '
        'OR "European Society of Clinical Microbiology and Infectious Diseases"[Title/Abstract] '
        'OR "American Heart Association"[Title/Abstract] '
        'OR "American College of Cardiology"[Title/Abstract] '
        'OR "Kidney Disease: Improving Global Outcomes"[Title/Abstract] '
        'OR "KDIGO"[Title/Abstract])'
    )
    pmids = esearch(query, GUIDELINE_DAYS, GUIDELINE_MAX)
    time.sleep(REQUEST_DELAY)
    summaries = esummary(pmids)
    time.sleep(REQUEST_DELAY)
    abstracts = efetch_abstracts(pmids)
    time.sleep(REQUEST_DELAY)

    articles = []
    for pmid in pmids:
        if pmid not in summaries:
            continue
        article = article_from_summary(pmid, summaries[pmid], abstracts)
        article["society"] = detect_society(article["title"], article["abstract"])
        articles.append(article)
    return articles


def build_ksa():
    """Articles actually led from Saudi Arabia, not just co-authored by
    someone there.

    PubMed's [AD] field tag matches *any* author's affiliation, so a large
    multi-national trial or review with a long author list would otherwise
    get flagged just because one minor co-author is Saudi-affiliated —
    that's not "research done in KSA". [AD] is used here only as a
    candidate pre-filter (cheap, avoids scanning the whole ICU corpus);
    each candidate is then confirmed by checking that the *first* author's
    affiliation (the standard proxy for where a study was primarily led)
    actually mentions Saudi Arabia. Not restricted to the journal
    allowlist (same reasoning as Guideline Watch): requiring it would
    leave this section nearly empty.
    """
    query = f'{ICU_CONTEXT} AND "saudi arabia"[AD]'
    # Over-fetch candidates since the first-author check below discards
    # any article where the affiliation match came from a co-author.
    pmids = esearch(query, KSA_DAYS, min(KSA_MAX * 4, 100))
    time.sleep(REQUEST_DELAY)
    summaries = esummary(pmids)
    time.sleep(REQUEST_DELAY)
    abstracts, first_author_affiliations = efetch_with_first_author_affiliation(pmids)
    time.sleep(REQUEST_DELAY)

    articles = []
    for pmid in pmids:
        s = summaries.get(pmid)
        if not s:
            continue
        if "saudi arabia" not in first_author_affiliations.get(pmid, "").lower():
            continue
        articles.append(article_from_summary(pmid, s, abstracts))
        if len(articles) >= KSA_MAX:
            break
    return articles


def strip_html(text):
    text = re.sub(r"<[^>]+>", " ", text or "")
    text = html.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


def fetch_feed(url):
    req = urllib.request.Request(url, headers={"User-Agent": f"{TOOL} (contact: {CONTACT_EMAIL})"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.read()


def build_foamed_source(source, days=None, max_items=None, study_type="FOAMed/Blog"):
    days = FOAMED_DAYS if days is None else days
    max_items = FOAMED_MAX_PER_SOURCE if max_items is None else max_items
    try:
        raw = fetch_feed(source["feed"])
    except Exception as e:
        print(f"  warning: {source['name']} feed failed: {e}")
        return []
    try:
        root = ET.fromstring(raw)
    except ET.ParseError as e:
        print(f"  warning: {source['name']} feed parse failed: {e}")
        return []

    cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    ns = {"dc": "http://purl.org/dc/elements/1.1/"}
    items = []
    for item in root.findall(".//item"):
        title_el = item.find("title")
        link_el = item.find("link")
        pubdate_el = item.find("pubDate")
        if title_el is None or link_el is None or pubdate_el is None:
            continue
        try:
            pub_dt = email.utils.parsedate_to_datetime(pubdate_el.text)
            if pub_dt.tzinfo is None:
                pub_dt = pub_dt.replace(tzinfo=timezone.utc)
        except (TypeError, ValueError):
            continue
        if pub_dt < cutoff:
            continue

        title = (title_el.text or "").strip()
        categories = [c.text for c in item.findall("category") if c.text]
        haystack = f"{title} {' '.join(categories)}".lower()
        if source["filter_keywords"] and not any(k in haystack for k in FOAMED_KEYWORDS):
            continue

        desc_el = item.find("description")
        creator_el = item.find("dc:creator", ns)

        items.append(
            {
                "title": title,
                "url": (link_el.text or "").split("?utm_")[0].strip(),
                "source": source["name"],
                "author": (creator_el.text or "").strip() if creator_el is not None else "",
                "pubdate": pub_dt.strftime("%Y-%m-%d"),
                "summary": strip_html(desc_el.text if desc_el is not None else "")[:400],
                "study_type": study_type,
                "is_open_access": True,
                "_sort": pub_dt,
            }
        )
        if len(items) >= max_items:
            break
    return items


def build_foamed():
    all_items = []
    for source in FOAMED_SOURCES:
        print(f"Fetching {source['name']}...")
        all_items.extend(build_foamed_source(source))
        time.sleep(REQUEST_DELAY)

    all_items.sort(key=lambda x: x["_sort"], reverse=True)
    for item in all_items:
        del item["_sort"]
    return all_items[:FOAMED_TOTAL_MAX]


def build_bottom_line():
    source = {"name": "The Bottom Line", "feed": BOTTOM_LINE_FEED, "filter_keywords": False}
    items = build_foamed_source(source, days=BOTTOM_LINE_DAYS, max_items=BOTTOM_LINE_MAX, study_type="EBM Summary")
    for item in items:
        item["is_bottom_line"] = True
        del item["_sort"]
    return items


def build_preprints():
    end = datetime.now(timezone.utc).date()
    start = end - timedelta(days=PREPRINT_DAYS)
    url = f"{MEDRXIV_API}/{start.isoformat()}/{end.isoformat()}/0/json"
    req = urllib.request.Request(url, headers={"User-Agent": f"{TOOL} (contact: {CONTACT_EMAIL})"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read())

    items = []
    for entry in data.get("collection", []):
        if (entry.get("category") or "").strip().lower() != MEDRXIV_CATEGORY:
            continue
        doi = (entry.get("doi") or "").strip()
        if not doi:
            continue
        items.append(
            {
                "title": re.sub(r"\s+", " ", entry.get("title", "")).strip(),
                "url": f"https://doi.org/{doi}",
                "source": "medRxiv preprint",
                "author": (entry.get("author_corresponding") or "").strip(),
                "pubdate": entry.get("date", ""),
                "summary": strip_html(entry.get("abstract", ""))[:500],
                "study_type": "Preprint (not peer-reviewed)",
                "is_open_access": True,
                "is_preprint": True,
            }
        )

    items.sort(key=lambda x: parsed_pubdate_for_sort(x.get("pubdate", "")), reverse=True)
    return items[:PREPRINT_MAX]


def build_trials():
    end = datetime.now(timezone.utc).date()
    start = end - timedelta(days=TRIALS_DAYS)
    params = {
        "query.cond": CLINICALTRIALS_CONDITIONS,
        "filter.overallStatus": "RECRUITING,ACTIVE_NOT_RECRUITING,COMPLETED",
        "sort": "LastUpdatePostDate:desc",
        "pageSize": TRIALS_CANDIDATES,
        "format": "json",
    }
    qs = urllib.parse.urlencode(params)
    url = f"{CLINICALTRIALS_API}?{qs}"
    req = urllib.request.Request(url, headers={"User-Agent": f"{TOOL} (contact: {CONTACT_EMAIL})"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        data = json.loads(resp.read())

    items = []
    for study in data.get("studies", []):
        proto = study.get("protocolSection", {})
        ident = proto.get("identificationModule", {})
        status = proto.get("statusModule", {})
        desc = proto.get("descriptionModule", {})
        sponsor = (proto.get("sponsorCollaboratorsModule", {}) or {}).get("leadSponsor", {}) or {}

        nct_id = ident.get("nctId", "")
        title = re.sub(r"\s+", " ", ident.get("briefTitle") or ident.get("officialTitle") or "").strip()
        if not nct_id or not title or is_pediatric({"title": title}):
            continue

        last_update = ((status.get("lastUpdatePostDateStruct") or {}).get("date") or "")
        first_post = ((status.get("studyFirstPostDateStruct") or {}).get("date") or "")
        pubdate = last_update or first_post
        if pubdate:
            try:
                pd = datetime.strptime(pubdate[:10], "%Y-%m-%d").date()
                if pd < start:
                    continue
            except ValueError:
                pass

        overall_status = (status.get("overallStatus") or "").replace("_", " ").title()
        items.append(
            {
                "title": title,
                "url": f"https://clinicaltrials.gov/study/{nct_id}",
                "source": (sponsor.get("name") or "").strip() or "ClinicalTrials.gov",
                "author": "",
                "pubdate": pubdate,
                "summary": strip_html(desc.get("briefSummary", ""))[:500],
                "study_type": f"Clinical Trial ({overall_status})" if overall_status else "Clinical Trial",
                "is_open_access": True,
                "is_trial": True,
                "nct_id": nct_id,
            }
        )
        if len(items) >= TRIALS_MAX:
            break

    return items


AI_CACHE_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "ai_cache.json")


def load_ai_cache():
    try:
        with open(AI_CACHE_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return {}


def save_ai_cache(cache):
    with open(AI_CACHE_PATH, "w", encoding="utf-8") as f:
        json.dump(cache, f, indent=2, ensure_ascii=False)


EMBEDDING_CACHE_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "embeddings.json")


def load_embedding_cache():
    try:
        with open(EMBEDDING_CACHE_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return {}


def save_embedding_cache(cache):
    # No indent: this file is fetched lazily by the frontend only when
    # semantic search is used, and can hold thousands of 384-float vectors,
    # so compactness matters more than readability here.
    with open(EMBEDDING_CACHE_PATH, "w", encoding="utf-8") as f:
        json.dump(cache, f, ensure_ascii=False, separators=(",", ":"))


def hf_embed(text):
    if not HF_API_TOKEN:
        return None
    body = json.dumps({"inputs": text[:2000], "options": {"wait_for_model": True}}).encode("utf-8")
    req = urllib.request.Request(
        HF_EMBEDDING_ENDPOINT,
        data=body,
        headers={
            "Authorization": f"Bearer {HF_API_TOKEN}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = json.loads(resp.read())
    except Exception as e:
        print(f"  warning: HF embedding request failed: {e}")
        return None
    return _pool_embedding_response(data)


def _pool_embedding_response(data):
    """Normalize the feature-extraction response into one flat vector.

    Depending on the model's pipeline tag, the API returns either the
    already-pooled sentence vector (a flat list of floats) or per-token
    vectors (a list of lists) that need mean-pooling ourselves.
    """
    if not isinstance(data, list) or not data:
        return None
    first = data[0]
    if isinstance(first, (int, float)):
        return data
    if isinstance(first, list) and first and isinstance(first[0], (int, float)):
        dim = len(first)
        return [sum(row[i] for row in data) / len(data) for i in range(dim)]
    return None


def groq_chat_json(messages, max_tokens=300, temperature=0.3, log_label=""):
    body = json.dumps(
        {
            "model": GROQ_MODEL,
            "messages": messages,
            "temperature": temperature,
            "max_completion_tokens": max_tokens,
            "response_format": {"type": "json_object"},
        }
    ).encode("utf-8")
    req = urllib.request.Request(
        GROQ_ENDPOINT,
        data=body,
        headers={
            "Authorization": f"Bearer {GROQ_API_KEY}",
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "icu-scope/1.0 (+https://github.com/Awzy9/icu-scope)",
        },
        method="POST",
    )
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                data = json.loads(resp.read())
            content = data["choices"][0]["message"]["content"]
            return json.loads(content)
        except urllib.error.HTTPError as e:
            if e.code == 429 and attempt < 2:
                time.sleep(3 * (attempt + 1))
                continue
            try:
                err_body = e.read().decode("utf-8", errors="replace")[:300]
            except Exception:
                err_body = ""
            print(f"  warning: Groq API error {e.code} for '{log_label[:60]}': {err_body}")
            return None
        except Exception as e:
            print(f"  warning: Groq call failed for '{log_label[:60]}': {e}")
            return None
    return None


def ai_summarize(title, text):
    messages = [
        {
            "role": "system",
            "content": "You are a concise clinical research summarizer. Always respond with valid JSON only, no other text.",
        },
        {
            "role": "user",
            "content": (
                "You are helping ICU/critical-care clinicians triage research quickly. "
                "Given the title and text below (a study abstract or a FOAMed blog/podcast description), "
                "respond with STRICT JSON only, no markdown fences, with exactly these four keys: "
                "key_stats, summary, significance, rounds_takeaway.\n\n"
                "SAFETY RULES: use ONLY information present in the text; never add numbers, trial names, "
                "drug names or identifiers that are not in it; if the design is observational/retrospective, "
                "describe findings as associations and never as causes or effects; do not call a result "
                "clinically important merely because it is statistically significant; do not recommend "
                "treatment beyond what the text itself states.\n\n"
                "key_stats: a short comma-separated line of the study's key reported numbers, using this "
                "TEMPLATE where every <placeholder> must be replaced by a number copied exactly from the text: "
                "'n=<sample size>, <RR/OR/HR> <value> (95% CI <low>-<high>), p=<value>'. "
                "Only include sample size and effect measures (RR, OR, HR, ARR, RRR, NNT, mean difference, "
                "p-value, confidence interval) that are EXPLICITLY reported in the text — never estimate, "
                "infer, or invent a number, and never output the template's placeholders. Omit any measure "
                "not stated. Use an empty string if the text has no such reportable numbers (e.g. a registry "
                "entry, review, guideline, or commentary with no primary study results).\n\n"
                "summary: 2-3 plain-language sentences on what was done and found.\n\n"
                "significance: 1-2 sentences on why this matters for ICU clinical practice.\n\n"
                "rounds_takeaway: ONE short, concrete, actionable sentence a clinician could act on during "
                "bedside rounds (e.g. 'Consider X in patients with Y' or 'No change to current practice — "
                "confirms existing approach'). Not a restatement of the summary. Use an empty string if the "
                "text doesn't support a concrete practice takeaway (e.g. a purely descriptive or hypothesis-"
                "generating piece)."
                f"\n\nTitle: {title}\n\nText: {text[:3000]}"
            ),
        },
    ]
    parsed = groq_chat_json(messages, max_tokens=400, temperature=0.2, log_label=title)
    if not parsed:
        return None
    key_stats = (parsed.get("key_stats") or "").strip()
    summary = (parsed.get("summary") or "").strip()
    significance = (parsed.get("significance") or "").strip()
    rounds_takeaway = (parsed.get("rounds_takeaway") or "").strip()
    if summary or significance:
        return {
            "key_stats": key_stats,
            "summary": summary,
            "significance": significance,
            "rounds_takeaway": rounds_takeaway,
        }
    return None


# study_type values that get the full structured trial appraisal below
# instead of the plain summary — the appraisal's fields (design, setting,
# population, intervention vs. control, etc.) presuppose an actual
# randomized controlled trial, so it isn't a good fit for reviews,
# guidelines, or observational studies.
APPRAISAL_STUDY_TYPES = {"Randomized Controlled Trial"}

APPRAISAL_FIELDS = [
    "clinical_question",
    "background",
    "design",
    "setting",
    "population",
    "intervention",
    "management_common_to_both_groups",
    "intervention_fidelity",
    "outcome",
    "author_conclusion",
    "strengths",
    "weaknesses",
    "bottom_line",
]


def ai_appraise_trial(title, text):
    messages = [
        {
            "role": "system",
            "content": (
                "You are an evidence-based-medicine appraiser producing a structured critical appraisal of a "
                "single randomized controlled trial, in the style of an EBM journal club (similar to "
                "thebottomline.org.uk). Always respond with valid JSON only, no other text."
            ),
        },
        {
            "role": "user",
            "content": (
                "Given the title and abstract of a randomized controlled trial below, respond with STRICT JSON "
                "only, no markdown fences, with exactly these thirteen keys: clinical_question, background, "
                "design, setting, population, intervention, management_common_to_both_groups, "
                "intervention_fidelity, outcome, author_conclusion, strengths, weaknesses, bottom_line.\n\n"
                "clinical_question: the single research question the trial set out to answer, as one sentence.\n\n"
                "background: 1-2 sentences of clinical context for why this trial was needed.\n\n"
                "design: the study design (e.g. 'multicentre, randomized, double-blind, placebo-controlled "
                "trial').\n\n"
                "setting: where/when the trial was conducted, if stated (country, number of centres, dates).\n\n"
                "population: inclusion/exclusion criteria and who was enrolled, briefly.\n\n"
                "intervention: what the intervention group received, versus the control group.\n\n"
                "management_common_to_both_groups: care or treatment that both the intervention and control "
                "groups received equally, if stated.\n\n"
                "intervention_fidelity: any reported measure of protocol adherence or compliance; empty string "
                "if not reported.\n\n"
                "outcome: the primary outcome and its result, with numbers if reported (rates, RR/OR/HR, "
                "confidence interval, p-value).\n\n"
                "author_conclusion: what the trial's own authors concluded, in their framing.\n\n"
                "strengths: 1-3 methodological strengths of the trial, as a single string (e.g. separated by "
                "semicolons) — not a JSON array.\n\n"
                "weaknesses: 1-3 methodological limitations of the trial, as a single string (e.g. separated by "
                "semicolons) — not a JSON array.\n\n"
                "bottom_line: 1-2 sentences of practical takeaway for a treating clinician — the single most "
                "actionable message.\n\n"
                "Only state what is explicitly reported in the text — never estimate or infer, never add "
                "numbers, names or identifiers absent from it, and report missing information as an empty "
                "string rather than guessing. Never turn an observational association into a causal claim, "
                "and never equate statistical significance with clinical importance. Use an empty "
                "string for any field the text doesn't support. Every value must be a plain string, never a "
                "nested list or object."
                f"\n\nTitle: {title}\n\nText: {text[:3500]}"
            ),
        },
    ]
    parsed = groq_chat_json(messages, max_tokens=900, temperature=0.2, log_label=title)
    if not parsed:
        return None
    result = {field: _appraisal_field_text(parsed.get(field)) for field in APPRAISAL_FIELDS}
    if any(result.values()):
        return result
    return None


def _appraisal_field_text(value):
    # Groq/Llama sometimes returns a "1-3 items" field as a JSON list
    # instead of the requested single string despite the prompt — be
    # defensive rather than letting one malformed field abort the whole
    # AI enrichment run for every other article.
    if isinstance(value, list):
        return "; ".join(str(v).strip() for v in value if str(v).strip())
    return str(value).strip() if value else ""


def article_ai_id(article):
    return f"pmid:{article['pmid']}" if article.get("pmid") else f"url:{article['url']}"


def gather_ai_targets(categories_out, trending_articles, foamed_articles, guideline_articles=(), preprint_articles=(), trial_articles=(), bottom_line_articles=(), ksa_articles=(), gate_ai=True):
    by_id = {}

    def register(article):
        text = article.get("abstract") or article.get("summary") or ""
        if not text:
            return
        if EVIDENCE is not None and gate_ai:
            rec = EVIDENCE.rec_for(article)
            if not rec or not ev_publish.ai_generation_allowed(rec):
                return
        aid = article_ai_id(article)
        entry = by_id.setdefault(aid, {"title": article["title"], "text": text, "study_type": article.get("study_type"), "targets": []})
        entry["targets"].append(article)

    for cat in categories_out:
        for a in cat["articles"]:
            register(a)
    for a in trending_articles:
        register(a)
    for a in foamed_articles:
        register(a)
    for a in guideline_articles:
        register(a)
    for a in preprint_articles:
        register(a)
    for a in trial_articles:
        register(a)
    for a in bottom_line_articles:
        register(a)
    for a in ksa_articles:
        register(a)
    return by_id


def enrich_with_ai(categories_out, trending_articles, foamed_articles, guideline_articles=(), preprint_articles=(), trial_articles=(), bottom_line_articles=(), ksa_articles=()):
    if not GROQ_API_KEY:
        print("  GROQ_API_KEY not set: no new AI summaries will be generated; attaching cached ones only")

    cache = load_ai_cache()
    by_id = gather_ai_targets(categories_out, trending_articles, foamed_articles, guideline_articles, preprint_articles, trial_articles, bottom_line_articles, ksa_articles)

    remaining_budget = AI_SUMMARY_MAX_PER_RUN
    new_count = 0
    cached_count = 0

    for aid, entry in by_id.items():
        result = cache.get(aid)
        is_trial = entry.get("study_type") in APPRAISAL_STUDY_TYPES
        if result is None:
            if remaining_budget <= 0 or not GROQ_API_KEY:
                continue
            if is_trial:
                result = ai_appraise_trial(entry["title"], entry["text"])
            else:
                result = ai_summarize(entry["title"], entry["text"])
            remaining_budget -= 1
            time.sleep(AI_REQUEST_DELAY)
            if result:
                cache[aid] = result
                new_count += 1
        else:
            cached_count += 1

        if result:
            for target in entry["targets"]:
                if "bottom_line" in result:
                    target["ai_appraisal"] = result
                else:
                    target["ai_key_stats"] = result.get("key_stats", "")
                    target["ai_summary"] = result["summary"]
                    target["ai_significance"] = result["significance"]
                    target["ai_rounds_takeaway"] = result.get("rounds_takeaway", "")

    # Keep the cache bounded to ids still relevant this run. (Only prune when we could
    # also regenerate: without an API key a pruned entry could never be rebuilt.)
    if GROQ_API_KEY:
        save_ai_cache({aid: cache[aid] for aid in by_id if aid in cache})
    print(f"  AI summaries: {new_count} new, {cached_count} from cache, "
          f"{len(by_id) - new_count - cached_count} skipped (budget exhausted)")


def enrich_with_embeddings(categories_out, trending_articles, foamed_articles, guideline_articles=(), preprint_articles=(), trial_articles=(), bottom_line_articles=(), ksa_articles=()):
    if not HF_API_TOKEN:
        print("  HF_API_TOKEN not set, skipping embeddings")
        return

    cache = load_embedding_cache()
    by_id = gather_ai_targets(categories_out, trending_articles, foamed_articles, guideline_articles, preprint_articles, trial_articles, bottom_line_articles, ksa_articles, gate_ai=False)

    remaining_budget = EMBEDDING_MAX_PER_RUN
    new_count = 0
    cached_count = 0

    for aid, entry in by_id.items():
        if aid in cache:
            cached_count += 1
            continue
        if remaining_budget <= 0:
            continue
        vector = hf_embed(f"{entry['title']}. {entry['text']}")
        remaining_budget -= 1
        time.sleep(EMBEDDING_REQUEST_DELAY)
        if vector:
            cache[aid] = vector
            new_count += 1

    pruned_cache = {aid: cache[aid] for aid in by_id if aid in cache}
    save_embedding_cache(pruned_cache)
    print(f"  Embeddings: {new_count} new, {cached_count} from cache, "
          f"{len(by_id) - new_count - cached_count} skipped (budget exhausted)")


SPOTLIGHT_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "spotlight.json")


def load_spotlight():
    try:
        with open(SPOTLIGHT_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return None


def save_spotlight(data):
    with open(SPOTLIGHT_PATH, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)


def impact_score(article):
    """Mirrors app.js's impactScore() -- study type + journal tier +
    citation count, not an AI judgment. Used to rank spotlight candidates
    by how important the study TYPE is, rather than by citation count
    alone (a brand-new landmark RCT hasn't had time to accumulate
    citations yet, but its study type already marks it as high-impact).
    """
    study_type = (article.get("study_type") or "").lower()
    notable = bool(article.get("is_top_journal")) or (article.get("citation_count") or 0) >= 10
    if "landmark" in study_type:
        return 5
    if "guideline" in study_type:
        return 5
    if "meta-analysis" in study_type or "systematic review" in study_type:
        return 5 if notable else 4
    if "randomized" in study_type:
        return 5 if notable else 4
    if "trial" in study_type:
        return 4 if notable else 3
    if "multicenter" in study_type or "comparative" in study_type or "observational" in study_type:
        return 3
    if "case report" in study_type:
        return 2
    if "review" in study_type:
        return 2
    return 2


def current_week_anchor():
    """Return the date (YYYY-MM-DD) of the most recent Saturday, UTC.

    Using a Saturday-anchored week (rather than ISO week) means the spotlight
    refreshes on Saturdays instead of Mondays.
    """
    now = datetime.now(timezone.utc)
    days_since_saturday = (now.weekday() - 5) % 7  # Monday=0 ... Saturday=5, Sunday=6
    anchor = (now - timedelta(days=days_since_saturday)).date()
    return anchor.isoformat()


def pick_spotlight(candidates):
    listing = "\n".join(
        f"{i + 1}. [{c['pmid']}] ({c.get('study_type') or 'Study'}) {c['title']} — {(c.get('abstract') or '')[:400]}"
        for i, c in enumerate(candidates)
    )
    messages = [
        {
            "role": "system",
            "content": "You are an ICU attending curating a journal club. Always respond with valid JSON only, no other text.",
        },
        {
            "role": "user",
            "content": (
                "Select the single most important paper this week for an ICU journal club, from the numbered "
                "candidates below. The candidates are already ranked by study type and evidence level (randomized "
                "controlled trials, meta-analyses/systematic reviews, and practice guidelines are the highest tier; "
                "observational/comparative studies are next; case reports and narrative reviews are lowest), so "
                "prefer an earlier candidate over a later one unless a later one is clearly more clinically "
                "important or practice-changing despite its type. Respond with STRICT JSON only, matching exactly "
                "this schema: "
                '{"pmid": "<the pmid of your chosen article, exactly as given in brackets>", '
                '"why_selected": "1-2 sentences on why this is the most significant pick, mentioning its study type", '
                '"discussion_prompts": ["question 1", "question 2", "question 3"]}.'
                f"\n\nCandidates:\n{listing}"
            ),
        },
    ]
    parsed = groq_chat_json(messages, max_tokens=500, temperature=0.4, log_label="spotlight selection")
    if not parsed:
        return None
    pmid = str(parsed.get("pmid", "")).strip()
    match = next((c for c in candidates if c["pmid"] == pmid), None) or candidates[0]
    prompts = [p.strip() for p in (parsed.get("discussion_prompts") or []) if p and p.strip()][:5]
    return {
        "pmid": match["pmid"],
        "title": match["title"],
        "journal": match.get("journal", ""),
        "url": match["url"],
        "pubdate": match.get("pubdate", ""),
        "study_type": match.get("study_type", ""),
        "why_selected": (parsed.get("why_selected") or "").strip(),
        "discussion_prompts": prompts,
    }


SPOTLIGHT_CANDIDATE_COUNT = int(os.environ.get("SPOTLIGHT_CANDIDATE_COUNT", "10"))
# The spotlight should be about *new* evidence. The category archive reaches
# back RELDATE_DAYS (~120 days) and older papers always have more citations, so
# without an age cap the citation tie-break kept picking months-old articles.
# Start with a tight window and only widen it if too few candidates qualify.
SPOTLIGHT_MAX_AGE_DAYS = int(os.environ.get("SPOTLIGHT_MAX_AGE_DAYS", "14"))
SPOTLIGHT_MIN_CANDIDATES = int(os.environ.get("SPOTLIGHT_MIN_CANDIDATES", "3"))
SPOTLIGHT_HISTORY_SIZE = 12


def spotlight_candidates(trending_articles, categories_out, exclude_pmids=()):
    """Rank this week's spotlight candidates by study type/evidence level
    first, recency second, citation count third. Citation-only ranking
    (what "Trending" uses) would never surface a landmark RCT published days
    ago, since it hasn't had time to accumulate citations yet; pulling in
    every RCT/meta-analysis/guideline from the organ-system categories too
    (regardless of citation count) fixes that.

    Only recently published articles qualify (SPOTLIGHT_MAX_AGE_DAYS, widened
    in steps if fewer than SPOTLIGHT_MIN_CANDIDATES qualify), and anything
    featured in an earlier week (exclude_pmids) is skipped.
    """
    exclude = {str(p) for p in exclude_pmids if p}
    seen = set()
    pool = []

    def consider(article):
        pmid = article.get("pmid")
        if not pmid or pmid in seen or str(pmid) in exclude:
            return
        # Featured research must be metadata-verified and not retracted/under investigation.
        if EVIDENCE is not None and not EVIDENCE.featurable(article):
            return
        seen.add(pmid)
        pool.append(article)

    for a in trending_articles:
        consider(a)
    high_impact_types = ("randomized", "meta-analysis", "systematic review", "guideline", "landmark")
    for cat in categories_out:
        for a in cat["articles"]:
            if any(t in (a.get("study_type") or "").lower() for t in high_impact_types):
                consider(a)

    # is_recent() also drops year-only dates (they parse to 1 Jan) and
    # future-dated print issues, neither of which is a "this week" paper.
    windows = sorted({SPOTLIGHT_MAX_AGE_DAYS, 30, 60, RELDATE_DAYS})
    windows = [w for w in windows if w >= SPOTLIGHT_MAX_AGE_DAYS]
    candidates = []
    for days in windows:
        candidates = [a for a in pool if is_recent(a, days)]
        if len(candidates) >= SPOTLIGHT_MIN_CANDIDATES:
            break

    candidates.sort(
        key=lambda a: (
            impact_score(a),
            parsed_pubdate_for_sort(a.get("pubdate", "")),
            a.get("citation_count") or 0,
        ),
        reverse=True,
    )
    return candidates[:SPOTLIGHT_CANDIDATE_COUNT]


def _fallback_spotlight(candidates):
    """Pick a weekly spotlight without requiring an AI API key.

    The candidate list is already deterministically ranked by evidence level
    and citation count, so the first item is a sensible default. This keeps
    the Saturday rotation working even when Groq is not configured, is rate
    limited, or temporarily fails.
    """
    if not candidates:
        return None
    match = candidates[0]
    study_type = (match.get("study_type") or "high-impact ICU study").strip()
    title = (match.get("title") or "this paper").strip()
    return {
        "pmid": match.get("pmid", ""),
        "title": title,
        "journal": match.get("journal", ""),
        "url": match.get("url", ""),
        "pubdate": match.get("pubdate", ""),
        "study_type": study_type,
        "why_selected": (
            f"Selected from this week's highest-ranked ICU evidence. It is a {study_type}, "
            "prioritized by evidence level and citation impact."
        ),
        "discussion_prompts": [
            "What is the main clinical question and does the study design answer it well?",
            "Which ICU patients are most likely to benefit from these findings, and who may not?",
            "Would these results change current bedside practice or require further validation?",
        ],
    }


def build_spotlight(trending_articles, categories_out):
    week = current_week_anchor()
    existing = load_spotlight()
    if existing and existing.get("week") == week:
        return existing

    # Remember what was featured before so a paper can't be picked twice.
    history = list((existing or {}).get("previous_pmids") or [])
    if existing and existing.get("pmid") and existing["pmid"] not in history:
        history.append(existing["pmid"])
    history = history[-SPOTLIGHT_HISTORY_SIZE:]

    candidates = spotlight_candidates(trending_articles, categories_out, exclude_pmids=history)
    if not candidates:
        return existing

    # AI selection is optional. The weekly refresh itself must never depend
    # on an API key: if Groq is absent or fails, use the top deterministic
    # candidate so the spotlight still rotates every Saturday.
    result = pick_spotlight(candidates) if GROQ_API_KEY else None
    if not result:
        result = _fallback_spotlight(candidates)
    if not result:
        return existing

    result["week"] = week
    result["generated_at"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
    result["previous_pmids"] = history
    save_spotlight(result)
    return result


RSS_PATH = os.path.join(os.path.dirname(__file__), "..", "feed.xml")
SITE_URL = "https://awzy9.github.io/icu-scope/"


def xml_escape(text):
    return (
        (text or "")
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
    )


def build_rss_feed(categories_out, foamed_articles, preprint_articles=(), trial_articles=(), bottom_line_articles=(), this_week_articles=()):
    items = []
    for cat in categories_out:
        for a in cat["articles"]:
            items.append((a, cat["label"]))
    for a in foamed_articles:
        items.append((a, a.get("source", "FOAMed")))
    for a in preprint_articles:
        items.append((a, "Preprint"))
    for a in trial_articles:
        items.append((a, "Clinical Trial"))
    for a in bottom_line_articles:
        items.append((a, "The Bottom Line"))
    for a in this_week_articles:
        items.append((a, "This Week"))

    def sort_key(pair):
        return parsed_pubdate_for_sort(pair[0].get("pubdate", ""))

    items.sort(key=sort_key, reverse=True)
    items = items[:60]

    now_rfc822 = email.utils.format_datetime(datetime.now(timezone.utc))
    entries = []
    for article, label in items:
        title = xml_escape(article.get("title", ""))
        link = xml_escape(article.get("url", ""))
        desc = xml_escape((article.get("ai_summary") or article.get("abstract") or article.get("summary") or "")[:500])
        guid = xml_escape(article.get("pmid") and f"pmid:{article['pmid']}" or article.get("url", ""))
        entries.append(
            f"    <item>\n"
            f"      <title>{title}</title>\n"
            f"      <link>{link}</link>\n"
            f"      <guid isPermaLink=\"false\">{guid}</guid>\n"
            f"      <category>{xml_escape(label)}</category>\n"
            f"      <description>{desc}</description>\n"
            f"    </item>"
        )

    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<rss version="2.0">\n'
        "  <channel>\n"
        "    <title>ICU Scope</title>\n"
        f"    <link>{SITE_URL}</link>\n"
        "    <description>Daily-updated ICU/critical-care literature and FOAMed, organized by organ system.</description>\n"
        f"    <lastBuildDate>{now_rfc822}</lastBuildDate>\n"
        + "\n".join(entries)
        + "\n  </channel>\n</rss>\n"
    )
    with open(RSS_PATH, "w", encoding="utf-8") as f:
        f.write(xml)


def parsed_pubdate_for_sort(pubdate_str):
    for fmt in ("%Y %b %d", "%Y %b", "%Y-%m-%d", "%Y"):
        try:
            return datetime.strptime(pubdate_str, fmt)
        except ValueError:
            continue
    return datetime.min


def is_recent(article, days):
    parsed = parsed_pubdate_for_sort(article.get("pubdate", ""))
    if parsed == datetime.min:
        return False
    # Some journals set pubdate to a future scheduled print issue (e.g. an
    # "ahead of print" article dated for a later month) -- without the
    # lower bound, a negative day-diff is always < days, so a future-dated
    # article would never age out of "this week".
    delta_days = (datetime.now() - parsed).days
    return 0 <= delta_days < days


ARCHIVE_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "archive.json")


def load_archive():
    try:
        with open(ARCHIVE_PATH, "r", encoding="utf-8") as f:
            data = json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        data = {}
    data.setdefault("categories", {})
    data.setdefault("foamed", {})
    data.setdefault("guidelines", {})
    data.setdefault("preprints", {})
    data.setdefault("trials", {})
    data.setdefault("bottom_line", {})
    data.setdefault("ksa", {})
    return data


def save_archive(archive):
    with open(ARCHIVE_PATH, "w", encoding="utf-8") as f:
        json.dump(archive, f, indent=2, ensure_ascii=False)


LINK_CHECK_STATE_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "link_check.json")


def load_link_check_state():
    try:
        with open(LINK_CHECK_STATE_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError):
        return {}


def save_link_check_state(state):
    with open(LINK_CHECK_STATE_PATH, "w", encoding="utf-8") as f:
        json.dump(state, f, indent=2, ensure_ascii=False)


def url_is_reachable(url):
    def attempt(method):
        req = urllib.request.Request(url, method=method, headers={"User-Agent": f"{TOOL} (contact: {CONTACT_EMAIL})"})
        with urllib.request.urlopen(req, timeout=15) as resp:
            return resp.status < 400

    try:
        return attempt("HEAD")
    except urllib.error.HTTPError as e:
        if e.code in (403, 405):
            # Some hosts (incl. common doi.org redirect targets) reject HEAD.
            try:
                return attempt("GET")
            except Exception:
                return False
        return False
    except Exception:
        return False


def check_links(check_targets):
    """Verify a bounded, rotating slice of (check_id, url, article) links.

    Sets article["link_broken"] only for links actually (re-)checked this
    run; articles never checked yet simply have no key, so the UI can tell
    "known broken" apart from "not verified yet". Also sets
    article["link_broken_kind"] ("doi" or "url") from the check_id prefix,
    since for category/trending/guideline/KSA articles the link actually
    checked is the DOI redirect, not the PubMed page shown to the reader —
    the two can fail independently, and the UI needs to say which one.
    """
    state = load_link_check_state()
    now = datetime.now(timezone.utc)

    due = []
    for check_id, url, article in check_targets:
        last = state.get(check_id)
        if last:
            try:
                last_dt = datetime.fromisoformat(last)
            except ValueError:
                last_dt = None
            if last_dt and (now - last_dt).days < LINK_CHECK_RECHECK_DAYS:
                continue
        due.append((check_id, url, article))

    checked = 0
    for check_id, url, article in due:
        if checked >= LINK_CHECK_MAX_PER_RUN:
            break
        article["link_broken"] = not url_is_reachable(url)
        article["link_broken_kind"] = "doi" if check_id.startswith("doi:") else "url"
        state[check_id] = now.isoformat(timespec="seconds")
        checked += 1
        time.sleep(0.3)

    save_link_check_state(state)
    print(f"  Link check: {checked} checked this run, {len(due) - checked} still due out of {len(check_targets)} total")


PEDIATRIC_TITLE_KEYWORDS = [
    "pediatric", "paediatric", "neonat", "infant", "child", "adolescent", "newborn",
]


def is_pediatric(article):
    # Word-boundary matching: the old substring test ("child") deleted adult hepatology papers about the "Child-Pugh" score.
    return bool(disc_relevance.PEDS_TITLE.search(article.get("title") or ""))


def article_identity(article):
    """Return a stable cross-category identity for one literature record.

    PubMed queries for different organ systems can return the same paper.
    Category buckets are intentionally independent, so de-duplicate only when
    those buckets are combined into a shared shelf such as ``this_week``.
    """
    pmid = str(article.get("pmid") or "").strip()
    if pmid:
        return f"pmid:{pmid}"

    doi = str(article.get("doi") or "").strip().lower()
    doi = re.sub(r"^https?://(?:dx\.)?doi\.org/", "", doi)
    if doi:
        return f"doi:{doi}"

    url = str(article.get("url") or "").strip().lower()
    url = re.sub(r"#.*$", "", url).rstrip("/")
    if url:
        return f"url:{url}"

    title = re.sub(r"[^a-z0-9]+", " ", str(article.get("title") or "").lower()).strip()
    journal = re.sub(r"[^a-z0-9]+", " ", str(article.get("journal") or "").lower()).strip()
    return f"title:{title}|journal:{journal}"


def dedupe_public_items(items, section):
    """Keep one public card per publication identity without deleting archived records.

    FOAMed feeds can publish the same post under multiple URLs (e.g. a category
    feed plus the main feed). The archive intentionally retains source entries,
    but the public safety gate requires unique publication identities within
    each section. Use exactly the same key as the publication safety check; do
    not weaken or bypass that check.
    """
    from evidence.normalize import identity_keys

    seen = set()
    unique = []
    for article in items:
        keys = identity_keys(article)
        if not keys:
            # Missing identifiers are still checked by the publication gate.
            unique.append(article)
            continue
        key = keys[0]
        if key in seen:
            print(f"  duplicate public {section} item withheld ({key}): {article.get('url', '')}")
            continue
        seen.add(key)
        unique.append(article)
    return unique


def merge_into_bucket(bucket, fresh_articles, id_fn):
    """Add/update fresh_articles into bucket (keyed dict, mutated in place).

    Existing entries are never deleted here for staleness, even if they're no
    longer part of today's fresh fetch — that's how "never remove, just add"
    is enforced. The one exception is pediatric/neonatal content, which is
    explicitly out of scope and pruned on every run (covers both new fetches
    and anything archived before this exclusion existed).
    """
    for a in fresh_articles:
        old = bucket.get(id_fn(a))
        # Approved evidence is never silently overwritten: a material change is
        # parked for editorial review and the approved version is retained.
        bucket[id_fn(a)] = EVIDENCE.guard_update(old, a) if (EVIDENCE and old) else a
    for key in [k for k, a in bucket.items() if is_pediatric(a)]:
        if PRUNE_HOOK:
            PRUNE_HOOK(bucket[key], "paediatric/neonatal population (out of scope per editorial policy)")   # recorded, never silent
        del bucket[key]
    return sorted(bucket.values(), key=lambda a: parsed_pubdate_for_sort(a.get("pubdate", "")), reverse=True)


DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")


def discovery_article_builder(pmid, summary, detail):
    """Build the standard article dict from esummary + efetch. Tolerates missing fields: a gap here must never lose the article."""
    abstracts = {pmid: detail.get("abstract", "")}
    if summary:
        a = article_from_summary(pmid, summary, abstracts)
        if not a["title"] and detail.get("title"):
            a["title"] = detail["title"]
        if not a["doi"] and detail.get("doi"):
            a["doi"] = detail["doi"]
    else:   # esummary unavailable: build from the efetch record
        journal = detail.get("journal", "")
        a = {"pmid": pmid, "title": re.sub(r"\s+", " ", detail.get("title", "")).strip(), "journal": journal, "pubdate": detail.get("pubdate", ""),
             "authors": detail.get("authors", []), "doi": detail.get("doi") or None, "abstract": detail.get("abstract", ""), "citation_count": 0,
             "is_top_journal": is_top_journal(journal), "study_type": normalize_pub_type(detail.get("pubtypes", [])), "volume": "", "issue": "", "pages": "",
             "is_open_access": False, "pmc_url": None, "url": f"https://pubmed.ncbi.nlm.nih.gov/{pmid}/"}
    a["epub_date"] = detail.get("epub_date")
    hist = detail.get("history") or {}
    a["indexed_date"] = hist.get("entrez") or hist.get("pubmed")
    return a


def duplicate_check(article):
    """Auto-duplicate only on a shared DOI/identifier with a DIFFERENT PMID (title-only similarity is never grounds to discard)."""
    for cid in EVIDENCE.ledger.find(article):
        rec = EVIDENCE.ledger.records[cid]
        if rec["pmid"] and rec["pmid"] != str(article.get("pmid")):
            return rec["pmid"], "shares the same DOI/identifier"
    return None


def finalize_discovery(output, archive, written):
    """After the publication decision: derive every article's status from verifiable facts, reconcile stages, write the monitor."""
    displayed = disc_reconcile.displayed_pmids(output) if written else set()
    if written:
        n = disc_sync.sync_statuses(DISCOVERY.ledger, EVIDENCE, displayed, DISPLAY_EXCLUDED)
        print(f"  discovery status sync: {n} transition(s)")
    else:
        DISCOVERY.run["degraded"] = True
        DISCOVERY.run["failed_requests"].append({"strategy": "publication-gate", "window": [], "error": "safety gate blocked publication", "at": ""})
    shown = disc_reconcile.displayed_pmids(json.load(open(os.path.join(DATA_DIR, "articles.json"), encoding="utf-8")))
    report = disc_reconcile.reconcile(DISCOVERY.ledger, archive, EVIDENCE, shown, DISCOVERY.cfg["max_attempts"])
    DISCOVERY.finish()
    st = disc_status.build_status(DISCOVERY, report, os.path.join(DATA_DIR, "discovery_status.json"))
    with open(os.path.join(DATA_DIR, "reconciliation.json"), "w", encoding="utf-8") as f:
        json.dump(report, f, indent=1, ensure_ascii=False)
    issue = os.environ.get("DISCOVERY_ISSUE_FILE")
    # Keep editorial-only backlog in discovery_status.json; avoid opening a new
    # GitHub issue every day when the refresh itself succeeded.
    if issue and st["operational_health"] != "healthy":
        with open(issue, "w", encoding="utf-8") as f:
            f.write(f"# ICU Scope literature discovery: {st['health'].upper()}\n\n" + "\n".join(f"- {p}" for p in st["problems"]) + "\n\n" + disc_reconcile.report_markdown(report))
    print(f"  discovery health: {st['health']} | discovered {st['totals']['discovered']} | published {st['totals']['published']} | "
          f"pending retry {st['totals']['pending_retry']} | discrepancies {len(report['discrepancies'])}")


DISPLAY_EXCLUDED = {}


def main():
    if not CONTACT_EMAIL:
        raise SystemExit("CONTACT_EMAIL env var is required (NCBI usage policy).")

    global EVIDENCE
    archive = load_archive()
    EVIDENCE = EvidencePipeline()
    # First run after the safety system is introduced: grandfather what is already published.
    first_run = not EVIDENCE.ledger.records

    # ---- Literature discovery (replaces the former single capped query per category) ----
    global DISCOVERY, PRUNE_HOOK
    DISCOVERY = disc_engine.Engine(DATA_DIR)
    DISCOVERY.dup_check = duplicate_check

    def _prune(article, why):
        pm = str(article.get("pmid") or "")
        if pm:
            rec, _ = DISCOVERY.ledger.discover(pm, "archive-prune", "general-critical-care", "archive")
            rec["title"] = article.get("title", "")
            if rec["status"] in ("discovered", "retrieved", "awaiting_verification", "published", "approved"):
                try:
                    if rec["status"] == "discovered":
                        DISCOVERY.ledger.move(pm, "retrieved", "from archive")
                    DISCOVERY.ledger.move(pm, "rejected", why)
                except Exception:
                    pass
    PRUNE_HOOK = _prune
    print("Discovering literature (multi-strategy, paginated, checkpointed)...")
    DISCOVERY.run_incremental()
    DISCOVERY.run_europepmc()
    DISCOVERY.retrieve(discovery_article_builder)
    fresh_by_cat = {}
    for pmid, (art, cats, verdict) in DISCOVERY.payloads.items():
        for c in cats:
            fresh_by_cat.setdefault(c, []).append(dict(art))
    print(f"  discovery: {DISCOVERY.run['new_discovered']} new, {DISCOVERY.run['retrieved']} retrieved, {DISCOVERY.run['rejected']} rejected, "
          f"{DISCOVERY.run['uncertain']} uncertain, {len(DISCOVERY.run['failed_requests'])} failed request(s)")

    categories_out = []
    for cat in CATEGORIES:
        fresh = fresh_by_cat.get(cat["id"], [])
        bucket = archive["categories"].setdefault(cat["id"], {})
        merged = merge_into_bucket(bucket, fresh, lambda a: a["pmid"])
        categories_out.append(
            {
                "id": cat["id"],
                "label": cat["label"],
                "abbr": cat["abbr"],
                "articles": merged,
            }
        )

    print("Fetching trending this month...")
    try:
        trending_articles = build_trending()
    except Exception as e:
        print(f"  warning: trending fetch failed: {e}")
        trending_articles = []

    print("Fetching FOAMed & blogs...")
    try:
        fresh_foamed = build_foamed()
    except Exception as e:
        print(f"  warning: FOAMed fetch failed: {e}")
        fresh_foamed = []
    foamed_articles = merge_into_bucket(archive["foamed"], fresh_foamed, lambda a: a["url"])

    print("Fetching The Bottom Line...")
    try:
        fresh_bottom_line = build_bottom_line()
    except Exception as e:
        print(f"  warning: The Bottom Line fetch failed: {e}")
        fresh_bottom_line = []
    bottom_line_articles = merge_into_bucket(archive["bottom_line"], fresh_bottom_line, lambda a: a["url"])

    print("Fetching guideline watch...")
    try:
        fresh_guidelines = build_guidelines()
    except Exception as e:
        print(f"  warning: guideline fetch failed: {e}")
        fresh_guidelines = []
    guideline_articles = merge_into_bucket(archive["guidelines"], fresh_guidelines, lambda a: a["pmid"])

    print("Fetching KSA research...")
    try:
        fresh_ksa = build_ksa()
    except Exception as e:
        print(f"  warning: KSA research fetch failed: {e}")
        fresh_ksa = []
    ksa_articles = merge_into_bucket(archive["ksa"], fresh_ksa, lambda a: a["pmid"])

    # Its own dedicated section, not also duplicated inside whichever
    # organ-system category the same article would otherwise land in.
    ksa_pmids = {a["pmid"] for a in ksa_articles if a.get("pmid")}
    for cat in categories_out:
        cat["articles"] = [a for a in cat["articles"] if a.get("pmid") not in ksa_pmids]

    print("Fetching medRxiv preprints...")
    try:
        fresh_preprints = build_preprints()
    except Exception as e:
        print(f"  warning: preprint fetch failed: {e}")
        fresh_preprints = []
    preprint_articles = merge_into_bucket(archive["preprints"], fresh_preprints, lambda a: a["url"])

    print("Fetching ClinicalTrials.gov tracker...")
    try:
        fresh_trials = build_trials()
    except Exception as e:
        print(f"  warning: trials fetch failed: {e}")
        fresh_trials = []
    trial_articles = merge_into_bucket(archive["trials"], fresh_trials, lambda a: a["nct_id"])

    save_archive(archive)

    # ---- Clinical evidence gate (single, centralised verification logic) ----
    # Every section goes through the same code path. New items are held back until
    # verified; existing approved items are never overwritten; retracted/under-
    # investigation items are never promoted. An outage of any source never removes
    # previously verified content.
    print("Verifying sources & applying publication gate...")
    ev_sections = {f"categories/{c['id']}": c["articles"] for c in categories_out}
    ev_sections.update({"trending": trending_articles, "foamed": foamed_articles, "bottom_line": bottom_line_articles,
                        "guidelines": guideline_articles, "ksa": ksa_articles, "preprints": preprint_articles, "trials": trial_articles})
    EVIDENCE.ingest(ev_sections, legacy=first_run)
    for _pm, _r in DISCOVERY.ledger.articles.items():          # uncertain ICU relevance -> editorial review, never auto-rejected, never auto-published
        if _r.get("review") == "relevance_uncertain":
            _er = EVIDENCE.rec_for({"pmid": _pm})
            if _er and _er["state"] in ("unverified", "pending_review") and "relevance_review" not in _er["flags"]:
                EVIDENCE.ledger.flag(_er, "relevance_review", "system:discovery")
    EVIDENCE.verify_pending()
    for c in categories_out:
        c["articles"] = EVIDENCE.filter_visible(f"categories/{c['id']}", c["articles"])
    trending_articles = EVIDENCE.filter_visible("trending", trending_articles)
    foamed_articles = dedupe_public_items(EVIDENCE.filter_visible("foamed", foamed_articles), "foamed")
    bottom_line_articles = dedupe_public_items(EVIDENCE.filter_visible("bottom_line", bottom_line_articles), "bottom_line")
    guideline_articles = EVIDENCE.filter_visible("guidelines", guideline_articles)
    ksa_articles = EVIDENCE.filter_visible("ksa", ksa_articles)
    preprint_articles = EVIDENCE.filter_visible("preprints", preprint_articles)
    trial_articles = EVIDENCE.filter_visible("trials", trial_articles)
    # Bounded public feed: best-ranked per category; the rest stay in the archive with an explicit recorded reason.
    cap = int(DISCOVERY.cfg.get("display_per_category", 120))

    def _pin_notice(a):      # a retraction / concern / correction must never fall out of the feed (saved copies and apps rely on it)
        r = EVIDENCE.rec_for(a)
        return bool(r and (r["state"] in ("retracted", "under_investigation") or r["retraction_status"] in ("retracted", "expression_of_concern", "corrected")))
    kept_pmids, excl = set(), {}
    for c in categories_out:
        c["articles"], dropped = disc_sync.apply_display_policy(c["articles"], cap, pin=_pin_notice)
        kept_pmids.update(str(a.get("pmid")) for a in c["articles"])
        for a, why in dropped:
            excl[str(a.get("pmid"))] = why
    DISPLAY_EXCLUDED.update({k: v for k, v in excl.items() if k not in kept_pmids})
    ev_sections.update({f"categories/{c['id']}": c["articles"] for c in categories_out})
    _all_for_design = [a for lst in ev_sections.values() for a in lst]
    EVIDENCE.harmonize_study_type(_all_for_design, normalize_pub_type)
    print(f"  evidence gate: {dict(EVIDENCE.stats)}")

    # Run before the bulk AI summarization below so it isn't starved of
    # tokens-per-minute budget on Groq's free tier.
    print("Selecting article of the week...")
    try:
        spotlight = build_spotlight(trending_articles, categories_out)
    except Exception as e:
        print(f"  warning: spotlight selection failed: {e}")
        spotlight = load_spotlight()

    if spotlight and spotlight.get("pmid") and not EVIDENCE.featurable({"pmid": spotlight["pmid"]}):
        print("  spotlight pick is no longer eligible (retracted/under investigation/unverified) - reselecting")
        try:
            save_spotlight({})
            spotlight = build_spotlight(trending_articles, categories_out)
        except Exception as e:
            print(f"  warning: spotlight reselection failed: {e}")
            spotlight = {}
        if spotlight and spotlight.get("pmid") and not EVIDENCE.featurable({"pmid": spotlight["pmid"]}):
            spotlight = {}

    print("Generating AI summaries...")
    try:
        enrich_with_ai(categories_out, trending_articles, foamed_articles, guideline_articles, preprint_articles, trial_articles, bottom_line_articles, ksa_articles)
    except Exception as e:
        print(f"  warning: AI summarization failed: {e}")

    print("Generating embeddings for semantic search...")
    try:
        enrich_with_embeddings(categories_out, trending_articles, foamed_articles, guideline_articles, preprint_articles, trial_articles, bottom_line_articles, ksa_articles)
    except Exception as e:
        print(f"  warning: embedding generation failed: {e}")

    print("Checking for broken links...")
    try:
        link_targets = []
        for cat in categories_out:
            for a in cat["articles"]:
                if a.get("doi"):
                    link_targets.append((f"doi:{a['doi']}", f"https://doi.org/{a['doi']}", a))
        for a in trending_articles:
            if a.get("doi"):
                link_targets.append((f"doi:{a['doi']}", f"https://doi.org/{a['doi']}", a))
        for a in guideline_articles:
            if a.get("doi"):
                link_targets.append((f"doi:{a['doi']}", f"https://doi.org/{a['doi']}", a))
        for a in foamed_articles:
            link_targets.append((f"url:{a['url']}", a["url"], a))
        for a in preprint_articles:
            link_targets.append((f"url:{a['url']}", a["url"], a))
        for a in trial_articles:
            link_targets.append((f"url:{a['url']}", a["url"], a))
        for a in bottom_line_articles:
            link_targets.append((f"url:{a['url']}", a["url"], a))
        for a in ksa_articles:
            if a.get("doi"):
                link_targets.append((f"doi:{a['doi']}", f"https://doi.org/{a['doi']}", a))
        check_links(link_targets)
    except Exception as e:
        print(f"  warning: link check failed: {e}")

    # Pull this week's articles out of their organ-system category into
    # their own shelf. Recomputed fresh every run from each article's own
    # pubdate, so this naturally "graduates" articles back into their
    # category once they're no longer within the window -- nothing needs
    # to track when an article last moved.
    this_week_articles = []
    this_week_by_id = {}
    for cat in categories_out:
        remaining = []
        for a in cat["articles"]:
            if is_recent(a, THIS_WEEK_DAYS) and EVIDENCE.promotable(a):
                # The same paper may match multiple organ-system queries.
                # Keep one card on the shared shelf, while preserving every
                # matching category for dashboard/filter bookkeeping.
                identity = article_identity(a)
                existing = this_week_by_id.get(identity)
                if existing is None:
                    a["category_id"] = cat["id"]
                    a["category_label"] = cat["label"]
                    a["category_ids"] = [cat["id"]]
                    a["category_labels"] = [cat["label"]]
                    this_week_by_id[identity] = a
                    this_week_articles.append(a)
                else:
                    if cat["id"] not in existing.setdefault("category_ids", []):
                        existing["category_ids"].append(cat["id"])
                    if cat["label"] not in existing.setdefault("category_labels", []):
                        existing["category_labels"].append(cat["label"])
            else:
                remaining.append(a)
        cat["articles"] = remaining
    this_week_articles.sort(key=lambda a: parsed_pubdate_for_sort(a.get("pubdate", "")), reverse=True)

    # ---- AI validation + public evidence stamping (after all AI/enrichment steps) ----
    all_articles = []
    for lst in ([c["articles"] for c in categories_out] + [trending_articles, foamed_articles, bottom_line_articles, guideline_articles,
                ksa_articles, preprint_articles, trial_articles, this_week_articles]):
        all_articles.extend(lst)
    EVIDENCE.finalize_ai(all_articles)
    if spotlight and spotlight.get("pmid"):
        sp_rec = EVIDENCE.rec_for({"pmid": spotlight["pmid"]})
        if sp_rec:
            spotlight = {**spotlight, "evidence": ev_publish.public_evidence(sp_rec)}

    output = {
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "window_days": RELDATE_DAYS,
        "trending": {
            "window_days": TRENDING_DAYS,
            "articles": trending_articles,
        },
        "foamed": {
            "window_days": FOAMED_DAYS,
            "articles": foamed_articles,
        },
        "bottom_line": {
            "window_days": BOTTOM_LINE_DAYS,
            "articles": bottom_line_articles,
        },
        "guidelines": {
            "window_days": GUIDELINE_DAYS,
            "articles": guideline_articles,
        },
        "ksa": {
            "window_days": KSA_DAYS,
            "articles": ksa_articles,
        },
        "this_week": {
            "window_days": THIS_WEEK_DAYS,
            "articles": this_week_articles,
        },
        "preprints": {
            "window_days": PREPRINT_DAYS,
            "articles": preprint_articles,
        },
        "trials": {
            "window_days": TRIALS_DAYS,
            "articles": trial_articles,
        },
        "spotlight": spotlight,
        "categories": categories_out,
    }

    out_path = os.path.join(os.path.dirname(__file__), "..", "data", "articles.json")

    # ---- Critical safety gate: a failure blocks publication and leaves the currently
    # deployed articles.json untouched (it is only replaced atomically after passing).
    EVIDENCE.persist()
    written, findings = ev_publish.publish_if_safe(output, EVIDENCE.ledger, out_path)
    try:
        finalize_discovery(output, archive, written)
    except Exception as e:      # the monitor must never mask the primary result, but its failure is loud
        print(f"  ERROR: discovery finalization failed: {type(e).__name__}: {e}", file=sys.stderr)
    if not written:
        for f in [f for f in findings if f["severity"] == "critical"][:25]:
            print(f"  CRITICAL {f['code']}: {f['message']} ({f['ref']})")
        print("Evidence safety gate FAILED: articles.json NOT updated; previous verified content left intact.", file=sys.stderr)
        raise SystemExit(3)
    try:
        import evidence_cli
        evidence_cli.save_alerts(EVIDENCE.alerts)
        evidence_cli.write_run_metrics(EVIDENCE, RUN_STARTED, "fetch")
        evidence_cli.write_issue_file(EVIDENCE.alerts, os.environ.get("EVIDENCE_ISSUE_FILE", ""))
    except Exception as e:
        print(f"  warning: could not write evidence alerts/metrics: {e}")

    try:
        build_rss_feed(categories_out, foamed_articles, preprint_articles, trial_articles, bottom_line_articles, this_week_articles)
    except Exception as e:
        print(f"  warning: RSS feed generation failed: {e}")

    total = sum(len(c["articles"]) for c in categories_out)
    print(f"Wrote {total} articles across {len(categories_out)} categories "
          f"({len(this_week_articles)} in This Week), "
          f"{len(trending_articles)} trending, {len(foamed_articles)} FOAMed posts, "
          f"{len(guideline_articles)} guidelines, {len(preprint_articles)} preprints, "
          f"{len(trial_articles)} trials, {len(bottom_line_articles)} Bottom Line posts, and "
          f"{len(ksa_articles)} KSA research articles to {out_path}")


if __name__ == "__main__":
    main()
