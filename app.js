(function () {
  // Set this to your deployed Cloudflare Worker URL to enable the
  // "Ask about this article" and "Semantic search" features (see
  // cloudflare-worker/ + README). Left blank, both features stay hidden —
  // no broken UI for anyone who hasn't set up the Worker.
  const WORKER_ENDPOINT = "";

  const nav = document.getElementById("category-nav");
  const content = document.getElementById("content");
  const updatedLine = document.getElementById("updated-line");
  const filterStatus = document.getElementById("filter-status");
  const ksaSection = document.getElementById("ksa-section");
  const ksaBody = document.getElementById("ksa-body");
  const ksaList = document.getElementById("ksa-list");
  const ksaCount = document.getElementById("ksa-count");
  const ksaWindow = document.getElementById("ksa-window");
  const trendingSection = document.getElementById("trending-section");
  const trendingBody = document.getElementById("trending-body");
  const trendingList = document.getElementById("trending-list");
  const trendingCount = document.getElementById("trending-count");
  const foamedSection = document.getElementById("foamed-section");
  const foamedBody = document.getElementById("foamed-body");
  const foamedList = document.getElementById("foamed-list");
  const foamedCount = document.getElementById("foamed-count");
  const bottomLineSection = document.getElementById("bottom-line-section");
  const bottomLineBody = document.getElementById("bottom-line-body");
  const bottomLineList = document.getElementById("bottom-line-list");
  const bottomLineCount = document.getElementById("bottom-line-count");
  const trialResultsSection = document.getElementById("trial-results-section");
  const trialResultsBody = document.getElementById("trial-results-body");
  const trialResultsList = document.getElementById("trial-results-list");
  const trialResultsCount = document.getElementById("trial-results-count");
  const preprintSection = document.getElementById("preprint-section");
  const preprintBody = document.getElementById("preprint-body");
  const preprintList = document.getElementById("preprint-list");
  const preprintCount = document.getElementById("preprint-count");
  const preprintWindow = document.getElementById("preprint-window");
  const trialSection = document.getElementById("trial-section");
  const trialBody = document.getElementById("trial-body");
  const trialList = document.getElementById("trial-list");
  const trialCount = document.getElementById("trial-count");
  const trialWindow = document.getElementById("trial-window");
  const classicsSection = document.getElementById("classics-section");
  const classicsBody = document.getElementById("classics-body");
  const classicsList = document.getElementById("classics-list");
  const guidelineSection = document.getElementById("guideline-section");
  const guidelineBody = document.getElementById("guideline-body");
  const guidelineList = document.getElementById("guideline-list");
  const guidelineCount = document.getElementById("guideline-count");
  const guidelineWindow = document.getElementById("guideline-window");
  const spotlightSection = document.getElementById("spotlight-section");
  const spotlightBody = document.getElementById("spotlight-body");
  const spotlightWeek = document.getElementById("spotlight-week");
  const thisWeekSection = document.getElementById("this-week-section");
  const thisWeekBody = document.getElementById("this-week-body");
  const thisWeekList = document.getElementById("this-week-list");
  const thisWeekCount = document.getElementById("this-week-count");
  const thisWeekWindow = document.getElementById("this-week-window");
  const savedSection = document.getElementById("saved-section");
  const savedBody = document.getElementById("saved-body");
  const savedList = document.getElementById("saved-list");
  const savedCount = document.getElementById("saved-count");
  const savedCountBadge = document.getElementById("saved-count-badge");
  const savedToggle = document.getElementById("saved-toggle");

  const COLLAPSIBLE_SECTIONS = [
    { id: "spotlight", body: spotlightBody, toggle: document.getElementById("spotlight-collapse-toggle") },
    { id: "this-week", body: thisWeekBody, toggle: document.getElementById("this-week-collapse-toggle") },
    { id: "saved", body: savedBody, toggle: document.getElementById("saved-collapse-toggle") },
    { id: "guideline", body: guidelineBody, toggle: document.getElementById("guideline-collapse-toggle") },
    { id: "ksa", body: ksaBody, toggle: document.getElementById("ksa-collapse-toggle") },
    { id: "trending", body: trendingBody, toggle: document.getElementById("trending-collapse-toggle") },
    { id: "foamed", body: foamedBody, toggle: document.getElementById("foamed-collapse-toggle") },
    { id: "bottom-line", body: bottomLineBody, toggle: document.getElementById("bottom-line-collapse-toggle") },
    { id: "trial-results", body: trialResultsBody, toggle: document.getElementById("trial-results-collapse-toggle") },
    { id: "preprint", body: preprintBody, toggle: document.getElementById("preprint-collapse-toggle") },
    { id: "trial", body: trialBody, toggle: document.getElementById("trial-collapse-toggle") },
    { id: "classics", body: classicsBody, toggle: document.getElementById("classics-collapse-toggle") },
  ];
  const themeToggle = document.getElementById("theme-toggle");
  const toolbar = document.getElementById("toolbar");
  const searchInput = document.getElementById("search-input");
  const windowFilter = document.getElementById("window-filter");
  const yearFilter = document.getElementById("year-filter");
  const organFilter = document.getElementById("organ-filter");
  const journalFilter = document.getElementById("journal-filter");
  const studyTypeFilter = document.getElementById("study-type-filter");
  const clearFiltersBtn = document.getElementById("clear-filters-btn");
  const quickFilters = document.getElementById("quick-filters");
  const hiddenCategoriesBar = document.getElementById("hidden-categories-bar");
  const hiddenCategoriesList = document.getElementById("hidden-categories-list");
  const dashboardStrip = document.getElementById("dashboard-strip");
  const dashNewCount = document.getElementById("dash-new-count");
  const dashTopCategory = document.getElementById("dash-top-category");
  const dashTopCategoryLink = document.getElementById("dash-top-category-link");
  const dashGuidelineCount = document.getElementById("dash-guideline-count");
  const dashTrialCount = document.getElementById("dash-trial-count");
  const dashOrganCount = document.getElementById("dash-organ-count");
  const dashSpotlightTile = document.getElementById("dash-spotlight-tile");
  const dashSpotlightTitle = document.getElementById("dash-spotlight-title");
  const densityToggle = document.getElementById("density-toggle");
  const digestBtn = document.getElementById("digest-btn");
  const spotlightPrintBtn = document.getElementById("spotlight-print-btn");
  const backToTopBtn = document.getElementById("back-to-top");
  const sectionJumpNav = document.getElementById("section-jump");
  const sectionJumpClose = document.getElementById("section-jump-close");
  const bottomNav = document.getElementById("bottom-nav");
  const bottomNavBackdrop = document.getElementById("bottom-nav-backdrop");
  const bottomNavTop = document.getElementById("bottom-nav-top");
  const bottomNavTrending = document.getElementById("bottom-nav-trending");
  const bottomNavSaved = document.getElementById("bottom-nav-saved");
  const bottomNavMore = document.getElementById("bottom-nav-more");
  const semanticSearchBtn = document.getElementById("semantic-search-btn");
  const semanticSection = document.getElementById("semantic-section");
  const semanticCount = document.getElementById("semantic-count");
  const semanticList = document.getElementById("semantic-list");
  const semanticCloseBtn = document.getElementById("semantic-close-btn");

  const SECTION_JUMP_TARGETS = [
    { sectionId: "spotlight", label: "Article of the Week", icon: "📌" },
    { sectionId: "this-week", label: "This Week's Articles", icon: "🗓️" },
    { sectionId: "saved", label: "Saved", icon: "🔖" },
    { sectionId: "guideline", label: "Guideline Watch", icon: "📋" },
    { sectionId: "ksa", label: "KSA Research", icon: "🇸🇦" },
    { sectionId: "trending", label: "Trending this month", icon: "🔥" },
    { sectionId: "foamed", label: "FOAMed & Blogs", icon: "📚" },
    { sectionId: "bottom-line", label: "The Bottom Line", icon: "🎯" },
    { sectionId: "trial-results", label: "Trial Results", icon: "✅" },
    { sectionId: "preprint", label: "Preprints", icon: "🧪" },
    { sectionId: "trial", label: "Trial Tracker", icon: "🔬" },
    { sectionId: "classics", label: "ICU Classics", icon: "🏛️" },
  ];

  const CATEGORY_ICONS = {
    cardiovascular: "❤️",
    respiratory: "🫁",
    neurology: "🧠",
    renal: "🫘",
    "gi-nutrition": "🍽️",
    "endocrine-metabolic": "🧪",
    "infectious-sepsis": "🦠",
    "hematology-coag": "🩸",
    "trauma-surgical": "🚑",
    "procedures-pocus": "🩺",
    pharmacology: "💊",
    "general-critical-care": "🏥",
  };

  const CATEGORY_COLORS = {
    cardiovascular: "#d6336c",
    respiratory: "#1c7ed6",
    neurology: "#7048e8",
    renal: "#c92a2a",
    "gi-nutrition": "#e8590c",
    "endocrine-metabolic": "#0ca678",
    "infectious-sepsis": "#2f9e44",
    "hematology-coag": "#e03131",
    "trauma-surgical": "#f08c00",
    "procedures-pocus": "#1098ad",
    pharmacology: "#9c36b5",
    "general-critical-care": "#495057",
  };

  // Plain-keyword approximation of the MeSH queries in fetch_articles.py's
  // CATEGORIES list, used to apply an organ-system filter to sections that
  // don't carry a category field of their own (Trending/Guideline/FOAMed/
  // Preprints/Trials only get a category via their per-organ feed).
  const ORGAN_KEYWORDS = {
    cardiovascular: ["cardiovascular", "shock", "cardiac arrest", "arrhythmia", "vasopressor", "hemodynamic"],
    respiratory: ["ards", "mechanical ventilation", "respiratory failure", "acute respiratory distress", "extubation", "weaning"],
    neurology: ["delirium", "traumatic brain injury", "stroke", "sedation", "status epilepticus", "brain injury", "neuro"],
    renal: ["acute kidney injury", "renal replacement", "crrt", "dialysis", "fluid balance", "renal"],
    "gi-nutrition": ["enteral nutrition", "gastrointestinal", "parenteral nutrition", "nutrition", "liver failure"],
    "endocrine-metabolic": ["glycemic", "hyperglycemia", "adrenal insufficiency", "thyroid", "metabolic acidosis"],
    "infectious-sepsis": ["sepsis", "septic shock", "antimicrobial", "ventilator-associated pneumonia", "bacteremia"],
    "hematology-coag": ["coagulopathy", "transfusion", "disseminated intravascular coagulation", "anticoagulation", "thrombocytopenia"],
    "trauma-surgical": ["trauma", "postoperative care", "surgical critical care", "polytrauma", "damage control"],
    "procedures-pocus": ["point-of-care ultrasound", "pocus", "ultrasonography", "intubation", "tracheostomy", "central venous", "chest tube", "bronchoscopy"],
    pharmacology: ["pharmacotherapy", "pharmacokinetics", "analgosedation", "drug dosing", "therapeutic drug monitoring"],
    "general-critical-care": ["critically ill", "intensive care", "critical care", "icu", "obstetric critical", "maternal"],
  };

  const ORGAN_LABELS = {
    cardiovascular: "❤️ Cardiovascular",
    respiratory: "🫁 Respiratory",
    neurology: "🧠 Neurology",
    renal: "🫘 Renal",
    "gi-nutrition": "🍽️ GI & Nutrition",
    "endocrine-metabolic": "🧪 Endocrine & Metabolic",
    "infectious-sepsis": "🦠 Infectious Disease & Sepsis",
    "hematology-coag": "🩸 Hematology & Coagulation",
    "trauma-surgical": "🚑 Trauma & Surgical",
    "procedures-pocus": "🩺 Procedures & POCUS",
    pharmacology: "💊 Pharmacology",
    "general-critical-care": "🏥 General Critical Care",
  };

  // Curated once, not part of the daily fetch pipeline. Each links to a
  // PubMed search on the trial's distinctive title rather than a hardcoded
  // PMID, since a mistyped PMID would silently point at the wrong paper.
  // Curated, hand-written editorial summaries with no verified PMID/DOI on record:
  // deliberately shown WITHOUT any verification badge until a reviewer links the source.
  const CLASSIC_EVIDENCE = {
    state: "published", class: "landmark_trial", class_label: "Curated landmark trial (editorial summary)",
    source_verified: false, full_text_reviewed: false, clinically_reviewed: false, ai_status: "none",
    retraction_status: "unknown", notices: [], unverified_legacy: true,
  };
  const CLASSIC_TRIALS = [
    {
      title: "ARDSNet ARMA: Lower tidal volumes for ARDS",
      journal: "New England Journal of Medicine",
      pubdate: "2000",
      authors: ["ARDS Network"],
      doi: null,
      abstract: "Established that ventilating with 6 mL/kg predicted body weight instead of the traditional 12 mL/kg reduced mortality in acute lung injury/ARDS — the trial that made low tidal volume ventilation standard of care.",
      citation_count: 0,
      is_top_journal: true,
      is_open_access: false,
      study_type: "Landmark Trial",
      url: "https://pubmed.ncbi.nlm.nih.gov/?term=ventilation+lower+tidal+volumes+acute+respiratory+distress+syndrome+network",
    },
    {
      title: "Rivers et al.: Early Goal-Directed Therapy in septic shock",
      journal: "New England Journal of Medicine",
      pubdate: "2001",
      authors: ["Rivers E", "et al."],
      doi: null,
      abstract: "A single-center trial that popularized protocolized hemodynamic resuscitation (EGDT) for early severe sepsis/septic shock. Later multicenter trials (ProCESS, ARISE, ProMISe) failed to reproduce its mortality benefit, but it reshaped a generation of sepsis care.",
      citation_count: 0,
      is_top_journal: true,
      is_open_access: false,
      study_type: "Landmark Trial",
      url: "https://pubmed.ncbi.nlm.nih.gov/?term=early+goal-directed+therapy+treatment+severe+sepsis+septic+shock+rivers",
    },
    {
      title: "NICE-SUGAR: Intensive vs conventional glucose control",
      journal: "New England Journal of Medicine",
      pubdate: "2009",
      authors: ["NICE-SUGAR Study Investigators"],
      doi: null,
      abstract: "Found that tight glycemic control (81-108 mg/dL) increased mortality compared to a more conventional target (<180 mg/dL) in critically ill adults, reversing the prior push toward intensive insulin therapy.",
      citation_count: 0,
      is_top_journal: true,
      is_open_access: false,
      study_type: "Landmark Trial",
      url: "https://pubmed.ncbi.nlm.nih.gov/?term=intensive+versus+conventional+glucose+control+critically+ill+patients+NICE-SUGAR",
    },
    {
      title: "PROSEVA: Prone positioning in severe ARDS",
      journal: "New England Journal of Medicine",
      pubdate: "2013",
      authors: ["Guerin C", "et al."],
      doi: null,
      abstract: "Showed a substantial mortality reduction with early, prolonged prone positioning in severe ARDS, establishing prone ventilation as standard practice for this population.",
      citation_count: 0,
      is_top_journal: true,
      is_open_access: false,
      study_type: "Landmark Trial",
      url: "https://pubmed.ncbi.nlm.nih.gov/?term=prone+positioning+severe+acute+respiratory+distress+syndrome+guerin",
    },
    {
      title: "TTM Trial: Targeted temperature management after cardiac arrest",
      journal: "New England Journal of Medicine",
      pubdate: "2013",
      authors: ["Nielsen N", "et al."],
      doi: null,
      abstract: "Found no difference in outcomes between targeting 33°C vs 36°C after out-of-hospital cardiac arrest, challenging the assumption that deeper cooling is necessary and shifting practice toward fever avoidance/targeted normothermia.",
      citation_count: 0,
      is_top_journal: true,
      is_open_access: false,
      study_type: "Landmark Trial",
      url: "https://pubmed.ncbi.nlm.nih.gov/?term=targeted+temperature+management+33+36+degrees+after+cardiac+arrest+nielsen",
    },
    {
      title: "ProCESS: Protocol-based care for early septic shock",
      journal: "New England Journal of Medicine",
      pubdate: "2014",
      authors: ["ProCESS Investigators"],
      doi: null,
      abstract: "Along with ARISE and ProMISe, found no mortality benefit of protocolized EGDT over usual care in modern sepsis management, effectively retiring the strict Rivers protocol while keeping its underlying principles (early recognition, early antibiotics/fluids).",
      citation_count: 0,
      is_top_journal: true,
      is_open_access: false,
      study_type: "Landmark Trial",
      url: "https://pubmed.ncbi.nlm.nih.gov/?term=randomized+trial+protocol-based+care+early+septic+shock+ProCESS",
    },
    {
      title: "EOLIA: ECMO for severe ARDS",
      journal: "New England Journal of Medicine",
      pubdate: "2018",
      authors: ["Combes A", "et al."],
      doi: null,
      abstract: "A trial of early ECMO vs conventional ventilation (with crossover to ECMO as rescue) in very severe ARDS; the primary mortality endpoint was not statistically significant, but high crossover and post-hoc analyses kept ECMO's role in severe ARDS actively debated.",
      citation_count: 0,
      is_top_journal: true,
      is_open_access: false,
      study_type: "Landmark Trial",
      url: "https://pubmed.ncbi.nlm.nih.gov/?term=extracorporeal+membrane+oxygenation+severe+acute+respiratory+distress+syndrome+combes",
    },
    {
      title: "CRASH-2: Tranexamic acid in trauma hemorrhage",
      journal: "The Lancet",
      pubdate: "2010",
      authors: ["CRASH-2 Collaborators"],
      doi: null,
      abstract: "A large multicenter trial showing tranexamic acid reduced death from bleeding in trauma patients when given early, especially within 3 hours of injury — now standard in trauma resuscitation protocols worldwide.",
      citation_count: 0,
      is_top_journal: true,
      is_open_access: false,
      study_type: "Landmark Trial",
      url: "https://pubmed.ncbi.nlm.nih.gov/?term=effects+tranexamic+acid+death+vascular+occlusive+events+blood+transfusion+trauma+CRASH-2",
    },
    {
      title: "SAFE Study: Albumin vs saline for fluid resuscitation",
      journal: "New England Journal of Medicine",
      pubdate: "2004",
      authors: ["SAFE Study Investigators"],
      doi: null,
      abstract: "Found no overall mortality difference between 4% albumin and normal saline for ICU fluid resuscitation, though subgroup signals (traumatic brain injury did worse with albumin) still influence fluid choice today.",
      citation_count: 0,
      is_top_journal: true,
      is_open_access: false,
      study_type: "Landmark Trial",
      url: "https://pubmed.ncbi.nlm.nih.gov/?term=comparison+albumin+saline+fluid+resuscitation+intensive+care+unit+SAFE+study",
    },
    {
      title: "ADRENAL: Hydrocortisone in septic shock",
      journal: "New England Journal of Medicine",
      pubdate: "2018",
      authors: ["ADRENAL Trial Investigators"],
      doi: null,
      abstract: "Found hydrocortisone sped resolution of septic shock and reduced time on ventilation/ICU length of stay, without a statistically significant 90-day mortality benefit — informing current selective-use steroid practice in refractory septic shock.",
      citation_count: 0,
      is_top_journal: true,
      is_open_access: false,
      study_type: "Landmark Trial",
      url: "https://pubmed.ncbi.nlm.nih.gov/?term=adjunctive+glucocorticoid+therapy+patients+septic+shock+ADRENAL",
    },
  ];

  let rawData = null;
  let currentSearchTerm = "";
  let scrollHandler = null;
  const categorySort = {}; // category id -> "newest" | "cited"
  let previousSeenIds = new Set();
  let isFirstVisit = true;
  let currentSessionIds = new Set();
  let bookmarkedIds = new Set();
  let hiddenCategories = new Set();
  let embeddingsPromise = null;
  let embeddingsCache = null;

  const SUN_ICON = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="4.2" stroke="currentColor" stroke-width="1.8"/><path d="M12 2.5v2.4M12 19.1v2.4M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M2.5 12h2.4M19.1 12h2.4M4.9 19.1l1.7-1.7M17.4 6.6l1.7-1.7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  const MOON_ICON = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M20 14.2A8.5 8.5 0 1 1 9.8 4a6.8 6.8 0 0 0 10.2 10.2Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>';

  function initTheme() {
    const saved = localStorage.getItem("icu-scope-theme");
    const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const effective = saved || (prefersDark ? "dark" : "light");
    themeToggle.innerHTML = effective === "dark" ? SUN_ICON : MOON_ICON;
    themeToggle.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme")
        || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
      const next = current === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      localStorage.setItem("icu-scope-theme", next);
      themeToggle.innerHTML = next === "dark" ? SUN_ICON : MOON_ICON;
    });
  }

  const DENSITY_LEVELS = ["comfortable", "compact", "ultra"];
  const DENSITY_LABELS = {
    comfortable: "☰ Comfortable",
    compact: "☰ Compact",
    ultra: "☰ Ultra Compact",
  };

  function applyDensity(level) {
    if (level === "comfortable") {
      delete document.body.dataset.density;
    } else {
      document.body.dataset.density = level;
    }
    densityToggle.textContent = DENSITY_LABELS[level];
    densityToggle.setAttribute("aria-label", `Layout density: ${level}. Tap to change.`);
  }

  function initDensity() {
    let saved = localStorage.getItem("icu-scope-density");
    if (!saved) {
      // Carry the old boolean "Compact view" (which hid AI summaries and
      // abstracts) forward as the closest new tier, rather than silently
      // resetting anyone who had it on back to Comfortable.
      saved = localStorage.getItem("icu-scope-compact") === "1" ? "ultra" : "comfortable";
    }
    if (!DENSITY_LEVELS.includes(saved)) saved = "comfortable";
    applyDensity(saved);

    densityToggle.addEventListener("click", () => {
      const current = document.body.dataset.density || "comfortable";
      const next = DENSITY_LEVELS[(DENSITY_LEVELS.indexOf(current) + 1) % DENSITY_LEVELS.length];
      applyDensity(next);
      localStorage.setItem("icu-scope-density", next);
    });
  }

  function loadSeenIds() {
    try {
      const raw = localStorage.getItem("icu-scope-seen");
      if (raw === null) {
        isFirstVisit = true;
        return new Set();
      }
      isFirstVisit = false;
      return new Set(JSON.parse(raw));
    } catch (e) {
      return new Set();
    }
  }

  function saveSeenIds(ids) {
    try {
      localStorage.setItem("icu-scope-seen", JSON.stringify([...ids]));
    } catch (e) {
      /* localStorage unavailable, skip */
    }
  }

  function loadBookmarks() {
    try {
      return new Set(JSON.parse(localStorage.getItem("icu-scope-bookmarks") || "[]"));
    } catch (e) {
      return new Set();
    }
  }

  function saveBookmarks() {
    try {
      localStorage.setItem("icu-scope-bookmarks", JSON.stringify([...bookmarkedIds]));
    } catch (e) {
      /* localStorage unavailable, skip */
    }
  }

  function loadCollapseState() {
    try {
      return JSON.parse(localStorage.getItem("icu-scope-collapsed") || "{}");
    } catch (e) {
      return {};
    }
  }

  function saveCollapseState(state) {
    try {
      localStorage.setItem("icu-scope-collapsed", JSON.stringify(state));
    } catch (e) {
      /* localStorage unavailable, skip */
    }
  }

  // Distinct from collapse/expand (which still shows the heading) —
  // hiding removes the category from the page entirely until restored
  // from the "Hidden categories" control in the toolbar.
  function loadHiddenCategories() {
    try {
      return new Set(JSON.parse(localStorage.getItem("icu-scope-hidden-categories") || "[]"));
    } catch (e) {
      return new Set();
    }
  }

  function saveHiddenCategories(ids) {
    try {
      localStorage.setItem("icu-scope-hidden-categories", JSON.stringify([...ids]));
    } catch (e) {
      /* localStorage unavailable, skip */
    }
  }

  function setSectionCollapsed(entry, collapsed) {
    if (!entry || !entry.body || !entry.toggle) return;
    const body = entry.body;

    body.hidden = collapsed;
    body.classList.toggle("collapsed", collapsed);
    body.inert = collapsed;
    // Explicit fallback so dashboard/grid CSS can never force a collapsed
    // section body to remain visible.
    body.style.display = collapsed ? "none" : "";
    body.style.maxHeight = "";
    body.style.opacity = "";

    entry.toggle.setAttribute("aria-expanded", String(!collapsed));
    entry.toggle.textContent = collapsed ? "▸" : "▾";
  }

  function toggleCollapsibleSection(entry) {
    if (!entry || !entry.body || !entry.toggle) return;
    const nowCollapsed = !entry.body.classList.contains("collapsed");
    setSectionCollapsed(entry, nowCollapsed);
    const current = loadCollapseState();
    current[entry.id] = nowCollapsed;
    saveCollapseState(current);
  }

  function initCollapsibleSections() {
    const state = loadCollapseState();
    const DEFAULT_OPEN_SECTIONS = new Set(["spotlight", "this-week", "trending", "bottom-line"]);
    COLLAPSIBLE_SECTIONS.forEach((entry) => {
      if (!entry || !entry.body || !entry.toggle) return;
      const collapsed = state[entry.id] === undefined ? !DEFAULT_OPEN_SECTIONS.has(entry.id) : state[entry.id];
      setSectionCollapsed(entry, collapsed);

      // Give the arrow its own handler and stop bubbling so one click can
      // never toggle twice through the parent heading.
      entry.toggle.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleCollapsibleSection(entry);
      });

      const heading = entry.toggle.closest(".trending-heading");
      if (heading) {
        heading.addEventListener("click", (e) => {
          if (e.target.closest("button, a, input, select, textarea, label")) return;
          toggleCollapsibleSection(entry);
        });
      }
    });
  }

  function jumpToSection(sectionId) {
    const entry = COLLAPSIBLE_SECTIONS.find((e) => e.id === sectionId);
    const sectionEl = document.getElementById(`${sectionId}-section`);
    if (!sectionEl || sectionEl.hidden) return;
    if (entry && entry.body.classList.contains("collapsed")) {
      setSectionCollapsed(entry, false);
      const current = loadCollapseState();
      current[sectionId] = false;
      saveCollapseState(current);
    }
    sectionEl.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
  }

  function closeSectionJumpMenu() {
    const wasOpen = sectionJumpNav.classList.contains("open");
    sectionJumpNav.classList.remove("open");
    bottomNavBackdrop.hidden = true;
    bottomNavMore.setAttribute("aria-expanded", "false");
    // Only steal focus back if the sheet was actually open (this also
    // runs on desktop's non-modal sidebar via initSectionJump's button
    // clicks, where yanking focus to the mobile-only "More" button would
    // be jarring and pointless -- it's not even visible there).
    if (wasOpen && sectionJumpNav.contains(document.activeElement)) {
      bottomNavMore.focus();
    }
  }

  function initSectionJump() {
    sectionJumpNav.querySelectorAll(".section-jump-btn").forEach((btn) => { btn.remove(); });
    SECTION_JUMP_TARGETS.forEach((target) => {
      const btn = document.createElement("button");
      btn.className = "section-jump-btn";
      btn.type = "button";
      btn.dataset.sectionId = target.sectionId;
      btn.innerHTML = `<span>${target.icon}</span><span>${escapeHtml(target.label)}</span>`;
      btn.addEventListener("click", () => {
        jumpToSection(target.sectionId);
        closeSectionJumpMenu();
      });
      sectionJumpNav.appendChild(btn);
    });
    updateSectionJumpHeight();
    updateSectionJumpAvailability();
  }

  // Some jump targets (Preprints, Trial Results, ICU Classics...) start
  // hidden and only appear once their section has data to show -- before
  // that, jumpToSection() silently no-ops for them. Dim + disable the
  // button instead of leaving it looking clickable but doing nothing.
  function updateSectionJumpAvailability() {
    sectionJumpNav.querySelectorAll(".section-jump-btn").forEach((btn) => {
      const sectionEl = document.getElementById(`${btn.dataset.sectionId}-section`);
      btn.disabled = !sectionEl || sectionEl.hidden;
    });
  }

  // Only measured at >=1100px, where #section-jump is the fixed desktop
  // sidebar its offsetHeight is meaningful for. Below that it's a
  // translateY(100%) bottom sheet, and measuring it there would poison
  // --section-jump-height with a bogus value.
  function updateSectionJumpHeight() {
    if (!window.matchMedia("(min-width: 1100px)").matches) return;
    document.documentElement.style.setProperty("--section-jump-height", `${sectionJumpNav.offsetHeight}px`);
  }

  // Lets the mobile category-nav row stick directly beneath the toolbar
  // instead of a hardcoded guess — the toolbar's own height varies as its
  // buttons/filters wrap differently across widths.
  function updateToolbarHeight() {
    document.documentElement.style.setProperty("--toolbar-height", `${toolbar.offsetHeight}px`);
  }

  function articleId(article) {
    return article.pmid ? `pmid:${article.pmid}` : `url:${article.url}`;
  }

  // The same PubMed record can legitimately match more than one organ-system
  // query. The backend normally collapses those matches for the shared
  // “This Week” shelf, but keep a frontend guard as well so stale/cached data
  // can never render duplicate cards. Prefer stable identifiers, then fall
  // back to a normalized title/journal key for records without PMID/DOI/URL.
  function articleDedupeKey(article) {
    const pmid = String(article && article.pmid || "").trim();
    if (pmid) return `pmid:${pmid}`;

    const doi = String(article && article.doi || "")
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\/(?:dx\.)?doi\.org\//, "");
    if (doi) return `doi:${doi}`;

    const url = String(article && article.url || "")
      .trim()
      .toLowerCase()
      .replace(/#.*$/, "")
      .replace(/\/$/, "");
    if (url) return `url:${url}`;

    const title = String(article && article.title || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
    const journal = String(article && article.journal || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
    return `title:${title}|journal:${journal}`;
  }

  function dedupeArticles(articles) {
    const seen = new Set();
    return (articles || []).filter((article) => {
      const key = articleDedupeKey(article);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function collectAllIds(data) {
    const ids = new Set();
    (data.trending && data.trending.articles || []).forEach((a) => ids.add(articleId(a)));
    (data.foamed && data.foamed.articles || []).forEach((a) => ids.add(`url:${a.url}`));
    (data.bottom_line && data.bottom_line.articles || []).forEach((a) => ids.add(`url:${a.url}`));
    (data.preprints && data.preprints.articles || []).forEach((a) => ids.add(`url:${a.url}`));
    (data.trials && data.trials.articles || []).forEach((a) => ids.add(`url:${a.url}`));
    CLASSIC_TRIALS.forEach((a) => ids.add(articleId(a)));
    (data.guidelines && data.guidelines.articles || []).forEach((a) => ids.add(articleId(a)));
    (data.ksa && data.ksa.articles || []).forEach((a) => ids.add(articleId(a)));
    (data.this_week && data.this_week.articles || []).forEach((a) => ids.add(articleId(a)));
    (data.categories || []).forEach((c) => c.articles.forEach((a) => ids.add(articleId(a))));
    return ids;
  }

  function buildArticleIndex(data) {
    const map = new Map();
    const add = (a) => {
      const id = articleId(a);
      if (!map.has(id)) map.set(id, a);
    };
    (data.trending && data.trending.articles || []).forEach(add);
    ((data.foamed && data.foamed.articles) || []).map(foamedToArticle).forEach(add);
    ((data.bottom_line && data.bottom_line.articles) || []).map(bottomLineToArticle).forEach(add);
    ((data.preprints && data.preprints.articles) || []).map(preprintToArticle).forEach(add);
    ((data.trials && data.trials.articles) || []).map(trialToArticle).forEach(add);
    CLASSIC_TRIALS.forEach(add);
    (data.guidelines && data.guidelines.articles || []).forEach(add);
    (data.ksa && data.ksa.articles || []).forEach(add);
    (data.this_week && data.this_week.articles || []).forEach(add);
    (data.categories || []).forEach((c) => c.articles.forEach(add));
    return map;
  }

  function loadEmbeddings() {
    if (!embeddingsPromise) {
      embeddingsPromise = fetch("data/embeddings.json")
        .then((res) => (res.ok ? res.json() : {}))
        .catch(() => ({}))
        .then((data) => {
          embeddingsCache = data;
          return data;
        });
    }
    return embeddingsPromise;
  }

  // Uses the cache synchronously once loadEmbeddings() has resolved once —
  // powers both semantic search and each card's "Similar articles" list.
  function findSimilarArticles(id, count) {
    if (!embeddingsCache || !embeddingsCache[id] || !rawData) return [];
    const vector = embeddingsCache[id];
    const index = buildArticleIndex(rawData);
    const scored = [];
    for (const otherId of Object.keys(embeddingsCache)) {
      if (otherId === id) continue;
      const article = index.get(otherId);
      if (!article) continue;
      scored.push({ article, score: cosineSimilarity(vector, embeddingsCache[otherId]) });
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, count).map((s) => s.article);
  }

  // Rough evidence-hierarchy color coding, derived from the study_type
  // string already computed server-side. Approximate by design: the
  // underlying PubMed publication types don't cleanly separate e.g.
  // "cohort" from other observational designs, so this maps to the
  // closest bucket rather than inventing precision the data doesn't have.
  function evidenceTierDot(studyType) {
    const type = (studyType || "").toLowerCase();
    if (!type || type.includes("foamed") || type.includes("preprint")) return "";
    if (type.includes("randomized")) return "🔵";
    if (type.includes("meta-analysis") || type.includes("systematic review")) return "🟢";
    if (type.includes("landmark") || type.includes("trial")) return "🔵";
    if (type.includes("multicenter") || type.includes("observational") || type.includes("comparative")) return "🟡";
    if (type.includes("case report")) return "🟠";
    return "⚪";
  }

  const IMPACT_LABELS = {
    5: "★★★★★ Practice changing",
    4: "★★★★ Strong evidence",
    3: "★★★ Interesting",
    2: "★★ Research only",
    1: "★ Hypothesis generating",
  };

  // Mirrors scripts/fetch_articles.py's APPRAISAL_FIELDS — a structured,
  // Bottom-Line-style critical appraisal generated for RCT articles instead
  // of the plain AI summary.
  const APPRAISAL_FIELDS = [
    ["clinical_question", "Clinical question"],
    ["background", "Background"],
    ["design", "Design"],
    ["setting", "Setting"],
    ["population", "Population"],
    ["intervention", "Intervention"],
    ["management_common_to_both_groups", "Management common to both groups"],
    ["intervention_fidelity", "Intervention fidelity"],
    ["outcome", "Outcome"],
    ["author_conclusion", "Author's conclusion"],
    ["strengths", "Strengths"],
    ["weaknesses", "Weaknesses"],
  ];

  function buildAppraisalBlock(appraisal, label, practiceApproved) {
    const rows = APPRAISAL_FIELDS
      .filter(([key]) => appraisal[key])
      .map(([key, label]) => `<dt>${escapeHtml(label)}</dt><dd>${escapeHtml(appraisal[key])}</dd>`)
      .join("");
    return `<div class="ai-summary ai-appraisal">
        <div class="ai-summary-label">${escapeHtml(label || "🔬 AI-assisted trial appraisal")}</div>
        ${(appraisal.bottom_line && practiceApproved) ? `<p class="ai-rounds-takeaway">🎯 <strong>Bottom line:</strong> ${escapeHtml(appraisal.bottom_line)}</p>` : ""}
        ${rows ? `<dl class="ai-summary-text appraisal-fields">${rows}</dl>` : ""}
        ${rows ? `<button class="ai-summary-toggle" type="button">Show full appraisal</button>` : ""}
        <p class="ai-disclaimer">AI-generated from the abstract only; it is an interpretation, not the trial's own conclusion. Verify against the original paper before relying on it clinically.</p>
      </div>`;
  }

  // A deterministic estimate from study design, journal tier, and citation
  // count — NOT an AI judgment of quality, and not a substitute for reading
  // and critically appraising the actual paper. Null means "not applicable"
  // (FOAMed commentary, trial registrations with no results yet).
  function impactScore(article) {
    if (article.is_trial || article.is_foamed || article.is_bottom_line) return null;
    if (article.is_preprint) return 1;
    const type = (article.study_type || "").toLowerCase();
    const notable = article.is_top_journal || (article.citation_count || 0) >= 10;
    if (type.includes("landmark")) return 5;
    if (type.includes("guideline")) return 5;
    if (type.includes("meta-analysis") || type.includes("systematic review")) return notable ? 5 : 4;
    if (type.includes("randomized")) return notable ? 5 : 4;
    if (type.includes("trial")) return notable ? 4 : 3;
    if (type.includes("multicenter") || type.includes("comparative") || type.includes("observational")) return 3;
    if (type.includes("case report")) return 2;
    if (type.includes("review")) return 2;
    return 2;
  }

  function cosineSimilarity(a, b) {
    let dot = 0, magA = 0, magB = 0;
    const len = Math.min(a.length, b.length);
    for (let i = 0; i < len; i++) {
      dot += a[i] * b[i];
      magA += a[i] * a[i];
      magB += b[i] * b[i];
    }
    if (!magA || !magB) return 0;
    return dot / (Math.sqrt(magA) * Math.sqrt(magB));
  }

  async function runSemanticSearch(query) {
    if (!WORKER_ENDPOINT || !rawData) return;
    semanticSection.hidden = false;
    semanticSection.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
    semanticList.innerHTML = "";
    semanticCount.textContent = "Searching…";
    semanticSearchBtn.disabled = true;
    try {
      const [embeddings, queryResult] = await Promise.all([
        loadEmbeddings(),
        fetch(WORKER_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "embed", text: query }),
        }).then((res) => res.json().then((data) => ({ ok: res.ok, data }))),
      ]);

      if (!queryResult.ok || !queryResult.data || !queryResult.data.vector) {
        semanticCount.textContent = (queryResult.data && queryResult.data.error) || "Semantic search failed.";
        return;
      }
      if (!embeddings || !Object.keys(embeddings).length) {
        semanticCount.textContent = "No article embeddings are available yet.";
        return;
      }

      const queryVector = queryResult.data.vector;
      const index = buildArticleIndex(rawData);
      const scored = [];
      for (const [id, vector] of Object.entries(embeddings)) {
        const article = index.get(id);
        if (!article) continue;
        scored.push({ article, score: cosineSimilarity(queryVector, vector) });
      }
      scored.sort((a, b) => b.score - a.score);
      const top = scored.slice(0, 20);

      if (!top.length) {
        semanticCount.textContent = "No matches found.";
        return;
      }

      semanticCount.textContent = `Top ${top.length} match${top.length === 1 ? "" : "es"} for "${query}"`;
      top.forEach(({ article, score }) => {
        const card = articleCard(article);
        const badge = document.createElement("span");
        badge.className = "similarity-badge";
        badge.textContent = `${Math.round(score * 100)}% match`;
        const titleEl = card.querySelector(".article-title");
        if (titleEl) titleEl.appendChild(badge);
        semanticList.appendChild(card);
      });
    } catch (e) {
      semanticCount.textContent = "Couldn't reach the semantic search service. Try again later.";
    } finally {
      semanticSearchBtn.disabled = false;
    }
  }

  function formatUpdatedAt(iso, windowDays) {
    if (!iso) {
      updatedLine?.classList.remove("is-fresh", "is-delayed", "is-stale");
      return "Literature update status unavailable";
    }

    const d = new Date(iso);
    const ageMs = Date.now() - d.getTime();
    const ageHours = Math.max(0, ageMs / 36e5);
    const formatted = d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

    updatedLine?.classList.remove("is-fresh", "is-delayed", "is-stale");
    // The literature is published as one weekly edition (Fridays 06:00 KSA), so a feed is healthy for 7 days
    // plus a day and a half of grace (204 h), delayed for the following 3.5 days, and stale after that.
    let health = "Weekly edition current";
    if (ageHours > 288) {
      health = "Update stale — weekly refresh needs attention";
      updatedLine?.classList.add("is-stale");
    } else if (ageHours > 204) {
      health = "Refresh delayed";
      updatedLine?.classList.add("is-delayed");
    } else {
      updatedLine?.classList.add("is-fresh");
    }

    const windowText = Number.isFinite(Number(windowDays))
      ? ` · scanning the last ${windowDays} day${Number(windowDays) === 1 ? "" : "s"}`
      : "";
    return `Last literature refresh: ${formatted} · ${health}${windowText}`;
  }

  function journalHue(name) {
    let hash = 0;
    const str = name || "unknown";
    for (let i = 0; i < str.length; i++) {
      hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
    }
    return hash % 360;
  }

  function scrollBehavior() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  function highlightMatch(str, term) {
    const escaped = escapeHtml(str);
    if (!term) return escaped;
    const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return escaped.replace(new RegExp(`(${escapedTerm})`, "ig"), "<mark>$1</mark>");
  }

  function parsePubDate(str) {
    if (!str) return null;
    const d = new Date(str);
    return isNaN(d.getTime()) ? null : d;
  }

  function matchesSearch(article, term) {
    if (!term) return true;
    const hay = `${article.title} ${article.journal || ""} ${article.abstract || ""} ${article.ai_summary || ""} ${article.ai_significance || ""} ${(article.authors || []).join(" ")}`.toLowerCase();
    return hay.includes(term);
  }

  function withinWindow(article, days) {
    if (!days) return true;
    const d = parsePubDate(article.pubdate);
    if (!d) return false;
    const cutoff = Date.now() - days * 86400000;
    return d.getTime() >= cutoff;
  }

  // "Trials" is a broader, aggregate match (not a single literal study_type
  // string) — it pulls together every trial-shaped article from every
  // section, including the Trial Tracker's dynamically status-suffixed
  // entries like "Clinical Trial (RECRUITING)". Deliberately excludes
  // "Multicenter Study" — that pubtype just means multiple sites, not
  // randomization, so it also tags plain multicenter cohort studies.
  const TRIAL_STUDY_TYPES = new Set([
    "Randomized Controlled Trial",
    "Clinical Trial",
    "Landmark Trial",
  ]);

  function matchesStudyType(article, type) {
    if (!type || type === "all") return true;
    if (type === "__trials__") {
      const st = article.study_type || "Study";
      return TRIAL_STUDY_TYPES.has(st) || st.startsWith("Clinical Trial (");
    }
    return (article.study_type || "Study") === type;
  }

  function matchesYear(article, year) {
    if (!year || year === "all") return true;
    const match = (article.pubdate || "").match(/\d{4}/);
    return !!match && match[0] === year;
  }

  function matchesJournal(article, journal) {
    if (!journal || journal === "all") return true;
    return (article.journal || "") === journal;
  }

  function matchesOrgan(article, organId) {
    if (!organId || organId === "all") return true;
    // ``this_week`` records can belong to several source categories after
    // backend de-duplication. Use those explicit memberships first instead
    // of relying only on keyword heuristics.
    const categoryIds = Array.isArray(article.category_ids)
      ? article.category_ids
      : (article.category_id ? [article.category_id] : []);
    if (categoryIds.includes(organId)) return true;

    const keywords = ORGAN_KEYWORDS[organId];
    if (!keywords) return true;
    const hay = `${article.title || ""} ${article.abstract || ""} ${article.summary || ""}`.toLowerCase();
    return keywords.some((k) => hay.includes(k));
  }

  function filterList(list, term, days, studyType, year, journal, organId) {
    return list.filter((a) =>
      matchesSearch(a, term) &&
      withinWindow(a, days) &&
      matchesStudyType(a, studyType) &&
      matchesYear(a, year) &&
      matchesJournal(a, journal) &&
      matchesOrgan(a, organId)
    );
  }

  function sortArticles(mode, articles) {
    const copy = articles.slice();
    if (mode === "cited") {
      copy.sort((a, b) => (b.citation_count || 0) - (a.citation_count || 0));
    } else {
      copy.sort((a, b) => {
        const da = parsePubDate(a.pubdate);
        const db = parsePubDate(b.pubdate);
        if (!da && !db) return 0;
        if (!da) return 1;
        if (!db) return -1;
        return db - da;
      });
    }
    return copy;
  }

  function formatCitation(article) {
    if (article.is_foamed) {
      const author = (article.authors && article.authors[0]) || article.journal || "Unknown author";
      return `${author}. ${article.title} [Internet]. ${article.journal || ""}; ${article.pubdate || ""}. Available from: ${article.url}`;
    }
    const authors = article.authors && article.authors.length ? article.authors.join(", ") : "[Author unavailable]";
    const yearMatch = (article.pubdate || "").match(/\d{4}/);
    const year = yearMatch ? yearMatch[0] : "";
    let citation = `${authors}. ${article.title} ${article.journal || ""}. ${year}`;
    if (article.volume) citation += `;${article.volume}`;
    if (article.issue) citation += `(${article.issue})`;
    if (article.pages) citation += `:${article.pages}`;
    citation += ".";
    if (article.doi) citation += ` doi:${article.doi}`;
    return citation;
  }

  function buildDigestText(data) {
    if (!data) return "";
    const lines = [`ICU Scope — Weekly Digest (${new Date().toLocaleDateString()})`, ""];

    if (data.spotlight && data.spotlight.title) {
      lines.push(`📌 Article of the Week: ${data.spotlight.title}`);
      if (data.spotlight.why_selected) lines.push(`   ${data.spotlight.why_selected}`);
      lines.push(`   ${data.spotlight.url}`, "");
    }

    const thisWeek = ((data.this_week && data.this_week.articles) || []).slice(0, 5);
    if (thisWeek.length) {
      lines.push("🗓️ This Week's Articles:");
      thisWeek.forEach((a) => {
        lines.push(`- ${a.title} (${a.category_label || ""})`);
        lines.push(`  ${a.url}`);
      });
      lines.push("");
    }

    const trending = ((data.trending && data.trending.articles) || []).slice(0, 5);
    if (trending.length) {
      lines.push("🔥 Trending this month:");
      trending.forEach((a) => {
        lines.push(`- ${a.title} (${a.journal || ""}, ${a.pubdate || ""})`);
        if (a.ai_significance) lines.push(`  ${a.ai_significance}`);
        lines.push(`  ${a.url}`);
      });
      lines.push("");
    }

    const guidelines = ((data.guidelines && data.guidelines.articles) || []).slice(0, 5);
    if (guidelines.length) {
      lines.push("📋 Guideline Watch:");
      guidelines.forEach((a) => {
        lines.push(`- ${a.title}${a.society ? ` (${a.society})` : ""}`);
        lines.push(`  ${a.url}`);
      });
    }

    return lines.join("\n").trim();
  }


  // ---- Clinical evidence quality labels ---------------------------------------
  // Everything below is driven ONLY by the server-side `evidence` block produced by
  // scripts/evidence (single verification pipeline). A badge is rendered only if the
  // corresponding verification actually occurred; nothing is inferred client-side.
  const EV_LIMITATIONS = {
    "Preprint (not peer-reviewed)": "Not peer-reviewed",
    "Observational Study": "Observational design — association, not causation",
    "Case Reports": "Case report — hypothesis generating only",
    "Multicenter Study": "Design not specified by PubMed — check methods",
    "Study": "Design not specified by PubMed — check methods",
  };

  function evidenceNoticeLinks(ev) {
    return (ev.notices || [])
      .map((n) => {
        const label = escapeHtml(String(n.type || "").replace(/_/g, " "));
        const doi = n.doi && /^10\.\d{4,9}\/\S+$/.test(n.doi) ? `https://doi.org/${encodeURIComponent(n.doi).replace(/%2F/g, "/")}` : "";
        const pmid = n.pmid && /^\d+$/.test(n.pmid) ? `https://pubmed.ncbi.nlm.nih.gov/${n.pmid}/` : "";
        const href = doi || pmid;
        return href ? `<a href="${href}" target="_blank" rel="noopener">${label}${n.date ? " (" + escapeHtml(n.date) + ")" : ""}</a>` : label;
      })
      .join(" · ");
  }

  function evidenceBanner(ev) {
    if (!ev) return "";
    const links = evidenceNoticeLinks(ev);
    const tail = links ? ` Notices: ${links}.` : "";
    if (ev.state === "retracted" || ev.retraction_status === "retracted") {
      return `<div class="ev-banner ev-retracted" role="alert"><strong>⛔ Retracted publication.</strong> This article has been retracted. Its findings must not be used to support clinical decisions; any summaries are withheld. It is kept here only as a historical record.${tail}</div>`;
    }
    if (ev.state === "under_investigation" || ev.retraction_status === "expression_of_concern") {
      return `<div class="ev-banner ev-concern" role="alert"><strong>⚠ Under investigation.</strong> An expression of concern or unresolved verification problem affects this publication. Do not rely on it until reassessed; summaries are withheld.${tail}</div>`;
    }
    if (ev.retraction_status === "corrected" || ev.retraction_status === "updated" || ev.needs_reassessment) {
      return `<div class="ev-banner ev-corrected"><strong>✎ Corrected publication.</strong> A correction or update notice exists for this article${ev.needs_reassessment ? "; ICU Scope summaries are withheld until it is re-reviewed" : ""}.${tail}</div>`;
    }
    return "";
  }

  function evidenceBadges(article) {
    const ev = article.evidence;
    if (!ev) return `<span class="ev-chip ev-neutral" title="No verification record is available for this item.">Verification pending</span>`;
    const chips = [];
    if (ev.class_label) chips.push(`<span class="ev-chip ev-class">${escapeHtml(ev.class_label)}</span>`);
    if (ev.source_verified) {
      chips.push(`<span class="ev-chip ev-ok" title="Bibliographic metadata (identifiers, title, journal, date, trial registration, retraction status) was cross-checked against PubMed, Crossref and/or ClinicalTrials.gov. This is not a review of the full text.">✓ Source verified</span>`);
    } else if (ev.unverified_legacy) {
      chips.push(`<span class="ev-chip ev-neutral" title="This item has not yet passed ICU Scope source verification.">Not yet verified</span>`);
    }
    if (ev.full_text_reviewed) chips.push(`<span class="ev-chip ev-ok" title="An ICU Scope reviewer recorded a full-text review.">Full text reviewed</span>`);
    if (ev.clinically_reviewed) chips.push(`<span class="ev-chip ev-ok" title="A named clinical reviewer completed an editorial review.">Clinically reviewed</span>`);
    if (ev.appraisal && ev.appraisal.framework) chips.push(`<span class="ev-chip ev-ok" title="A named reviewer completed a structured appraisal against this checklist.">Appraised: ${escapeHtml(ev.appraisal.framework.split(" (")[0])}</span>`);
    if (ev.retraction_status === "corrected") chips.push(`<span class="ev-chip ev-warn">Corrected publication</span>`);
    if (ev.retraction_status === "retracted") chips.push(`<span class="ev-chip ev-bad">Retracted publication</span>`);
    const lim = EV_LIMITATIONS[article.study_type] || (ev.class === "registry_record" ? "Registration only — no results" : "");
    if (lim) chips.push(`<span class="ev-chip ev-limit" title="Evidence limitation">Evidence limitation: ${escapeHtml(lim)}</span>`);
    if (ev.source_verified && ev.last_verified) chips.push(`<span class="ev-date">Last verified ${escapeHtml(ev.last_verified)}</span>`);
    return chips.join("");
  }

  function aiAllowed(article) {
    const st = article.evidence && article.evidence.ai_status;
    return st === "auto_validated" || st === "editor_approved";
  }

  function aiLabel(article) {
    const st = article.evidence && article.evidence.ai_status;
    return st === "editor_approved"
      ? "✨ AI-assisted summary · editorially approved"
      : "✨ AI-assisted summary · automated source check passed · not clinically reviewed";
  }

  function articleCard(article) {
    const id = articleId(article);
    const isNew = !isFirstVisit && !previousSeenIds.has(id);
    const isBookmarked = bookmarkedIds.has(id);
    currentSessionIds.add(id);

    const authors = article.authors && article.authors.length
      ? article.authors.slice(0, 4).join(", ") + (article.authors.length > 4 ? ", et al." : "")
      : "Authors unavailable";
    const doiLink = article.doi
      ? `<a href="https://doi.org/${encodeURIComponent(article.doi)}" target="_blank" rel="noopener">DOI</a>`
      : "";
    const hasAiSummary = aiAllowed(article) && !!(article.ai_summary || article.ai_significance || article.ai_appraisal);
    const abstractToggleLabel = hasAiSummary ? "Show original text" : "Show more";
    const abstractBlock = article.abstract
      ? `<p class="article-abstract">${highlightMatch(article.abstract, currentSearchTerm)}</p>
         <button class="abstract-toggle" type="button">${abstractToggleLabel}</button>`
      : "";
    const askContext = article.abstract || article.summary || "";
    const askBlock = (WORKER_ENDPOINT && askContext)
      ? `<div class="ask-ai">
           <button class="ask-toggle" type="button">💬 Ask about this article</button>
           <div class="ask-panel" hidden>
             <div class="ask-input-row">
               <input type="text" class="ask-input" placeholder="e.g. What was the sample size?" maxlength="300" />
               <button class="ask-submit" type="button">Ask</button>
             </div>
             <p class="ask-answer" hidden></p>
             <p class="ai-disclaimer">AI-generated from this article's abstract only — verify against the source.</p>
           </div>
         </div>`
      : "";
    const aiBlock = (article.ai_appraisal && aiAllowed(article))
      ? buildAppraisalBlock(article.ai_appraisal, aiLabel(article).replace('✨', '🔬').replace('summary', 'trial appraisal'), !!(article.evidence && article.evidence.ai_practice_approved))
      : hasAiSummary
        ? `<div class="ai-summary">
             <div class="ai-summary-label">${aiLabel(article)}</div>
             ${(article.ai_rounds_takeaway && article.evidence && article.evidence.ai_practice_approved) ? `<p class="ai-rounds-takeaway">🩺 <strong>Rounds takeaway:</strong> ${escapeHtml(article.ai_rounds_takeaway)}</p>` : ""}
             ${article.ai_key_stats ? `<p class="ai-key-stats">${escapeHtml(article.ai_key_stats)}</p>` : ""}
             ${article.ai_significance ? `<p class="ai-significance"><strong>Why it matters:</strong> ${escapeHtml(article.ai_significance)}</p>` : ""}
             ${article.ai_summary ? `<p class="ai-summary-text">${escapeHtml(article.ai_summary)}</p>` : ""}
             ${article.ai_summary ? `<button class="ai-summary-toggle" type="button">Show full summary</button>` : ""}
             <p class="ai-disclaimer">AI-generated from the cited abstract only — it is not the study's own conclusion. Verify against the original source before relying on it clinically.</p>
           </div>`
        : "";
    const citationBadge = article.citation_count > 0
      ? `<span class="citation-badge">cited ${article.citation_count}×</span>`
      : "";
    const topJournalBadge = article.is_top_journal
      ? `<span class="top-journal-badge">★ Top Journal</span>`
      : "";
    const foamedBadge = article.is_foamed
      ? `<span class="foamed-badge">FOAMed</span>`
      : "";
    const newBadge = isNew ? `<span class="new-badge">● New</span>` : "";
    const evidenceDot = evidenceTierDot(article.study_type);
    const studyTypeBadge = article.study_type
      ? `<span class="study-type-badge">${evidenceDot ? `${evidenceDot} ` : ""}${escapeHtml(article.study_type)}</span>`
      : "";
    const impact = impactScore(article);
    const impactBadge = impact
      ? `<span class="impact-score-badge" title="Estimated from study design, journal tier, and citation count — not an AI judgment, and not a substitute for appraising the paper yourself.">${IMPACT_LABELS[impact]}</span>`
      : "";
    const societyBadge = article.society
      ? `<span class="society-badge">${escapeHtml(article.society)}</span>`
      : "";
    const oaBadge = article.is_open_access
      ? `<span class="oa-badge">🔓 Open Access</span>`
      : "";
    const brokenBadge = article.link_broken
      ? article.link_broken_kind === "doi"
        ? `<span class="broken-link-badge" title="The publisher DOI link may no longer resolve — the PubMed link itself is unaffected">⚠ DOI link may be broken</span>`
        : `<span class="broken-link-badge" title="This link may no longer resolve">⚠ Link may be broken</span>`
      : "";
    const fullTextLink = article.pmc_url
      ? `<a href="${article.pmc_url}" target="_blank" rel="noopener">Free full text</a>`
      : "";
    const readLabel = article.is_foamed
      ? "Read post"
      : article.is_bottom_line
        ? "Read appraisal"
        : article.is_preprint
          ? "Read preprint"
          : article.is_trial
            ? "ClinicalTrials.gov"
            : "PubMed";

    // Only offer this when the article actually has a cached embedding —
    // embeddingsCache is resolved before the first render (see the initial
    // fetch chain), so this is accurate from the start, not just after a
    // later re-render.
    const similarBlock = (embeddingsCache && embeddingsCache[id])
      ? `<div class="similar-articles">
           <button class="similar-toggle" type="button">🔗 Similar articles</button>
           <div class="similar-list" hidden></div>
         </div>`
      : "";

    const card = document.createElement("article");
    card.className = "article-card" + (isNew ? " is-new" : "");
    card.innerHTML = `
      ${studyTypeBadge ? `<div class="article-eyebrow">${studyTypeBadge}</div>` : ""}
      <h3 class="article-title"><a href="${article.url}" target="_blank" rel="noopener">${highlightMatch(article.title, currentSearchTerm)}</a>${newBadge}${topJournalBadge}${foamedBadge}${citationBadge}</h3>
      <div class="article-meta">
        <span class="journal" style="--journal-hue: ${journalHue(article.journal)}">${escapeHtml(article.journal || "")}</span> · ${escapeHtml(article.pubdate || "")}<br/>
        ${escapeHtml(authors)}
      </div>
      ${evidenceBanner(article.evidence)}
      <div class="ev-badges">${evidenceBadges(article)}</div>
      <div class="article-tags">${impactBadge}${societyBadge}${oaBadge}${brokenBadge}</div>
      ${aiBlock}
      ${abstractBlock}
      ${askBlock}
      ${similarBlock}
      <div class="article-links">
        <a href="${article.url}" target="_blank" rel="noopener">${readLabel}</a>
        ${doiLink}
        ${fullTextLink}
        <button class="cite-btn" type="button">Cite</button>
        <button class="bookmark-btn${isBookmarked ? " active" : ""}" type="button" aria-pressed="${isBookmarked}" aria-label="${isBookmarked ? "Remove from saved" : "Save article"}">
          <svg viewBox="0 0 24 24" fill="${isBookmarked ? "currentColor" : "none"}" aria-hidden="true"><path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4V4Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>
          ${isBookmarked ? "Saved" : "Save"}
        </button>
      </div>
    `;

    const toggle = card.querySelector(".abstract-toggle");
    const abstractEl = card.querySelector(".article-abstract");
    if (toggle && abstractEl) {
      toggle.addEventListener("click", () => {
        const expanded = abstractEl.classList.toggle("expanded");
        toggle.textContent = expanded ? "Show less" : abstractToggleLabel;
      });
    }

    const aiToggle = card.querySelector(".ai-summary-toggle");
    const aiSummaryEl = card.querySelector(".ai-summary-text");
    if (aiToggle && aiSummaryEl) {
      const showLabel = aiToggle.textContent;
      const hideLabel = showLabel.replace("Show", "Hide");
      aiToggle.addEventListener("click", () => {
        const expanded = aiSummaryEl.classList.toggle("expanded");
        aiToggle.textContent = expanded ? hideLabel : showLabel;
        // max-height can't transition to/from "none" -- set a real
        // pixel value so the CSS transition actually animates, same
        // technique as setSectionCollapsed.
        if (expanded) {
          aiSummaryEl.style.maxHeight = `${aiSummaryEl.scrollHeight}px`;
          aiSummaryEl.addEventListener("transitionend", function onEnd(e) {
            if (e.propertyName === "max-height") {
              aiSummaryEl.style.maxHeight = "none";
              aiSummaryEl.removeEventListener("transitionend", onEnd);
            }
          });
        } else {
          aiSummaryEl.style.maxHeight = `${aiSummaryEl.scrollHeight}px`;
          aiSummaryEl.offsetHeight; // force layout so the start height registers
          aiSummaryEl.style.maxHeight = "0px";
        }
      });
    }

    const askToggle = card.querySelector(".ask-toggle");
    const askPanel = card.querySelector(".ask-panel");
    if (askToggle && askPanel) {
      askToggle.addEventListener("click", () => {
        askPanel.hidden = !askPanel.hidden;
      });
      const askInput = card.querySelector(".ask-input");
      const askSubmit = card.querySelector(".ask-submit");
      const askAnswer = card.querySelector(".ask-answer");
      const submitQuestion = () => {
        const question = askInput.value.trim();
        if (!question) return;
        askSubmit.disabled = true;
        askInput.disabled = true;
        askAnswer.hidden = false;
        askAnswer.textContent = "Thinking…";
        fetch(WORKER_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question, title: article.title, context: askContext }),
        })
          .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
          .then(({ ok, data }) => {
            askAnswer.textContent = ok ? (data.answer || "No answer generated.") : (data.error || "Something went wrong.");
          })
          .catch(() => {
            askAnswer.textContent = "Couldn't reach the AI service. Try again later.";
          })
          .finally(() => {
            askSubmit.disabled = false;
            askInput.disabled = false;
          });
      };
      askSubmit.addEventListener("click", submitQuestion);
      askInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") submitQuestion();
      });
    }

    const similarToggle = card.querySelector(".similar-toggle");
    const similarList = card.querySelector(".similar-list");
    if (similarToggle && similarList) {
      similarToggle.addEventListener("click", () => {
        const opening = similarList.hidden;
        similarList.hidden = !opening;
        if (opening && !similarList.childElementCount) {
          const related = findSimilarArticles(id, 3);
          if (!related.length) {
            similarList.innerHTML = `<p class="empty">No similar articles found.</p>`;
          } else {
            related.forEach((related_article) => {
              const item = document.createElement("a");
              item.className = "similar-item";
              item.href = related_article.url;
              item.target = "_blank";
              item.rel = "noopener";
              item.innerHTML = `<span class="similar-item-title">${escapeHtml(related_article.title)}</span><span class="similar-item-journal">${escapeHtml(related_article.journal || "")}</span>`;
              similarList.appendChild(item);
            });
          }
        }
      });
    }

    const citeBtn = card.querySelector(".cite-btn");
    citeBtn.addEventListener("click", () => {
      const text = formatCitation(article);
      const original = citeBtn.textContent;
      const flash = (label) => {
        citeBtn.textContent = label;
        setTimeout(() => { citeBtn.textContent = original; }, 1500);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(() => flash("Copied!")).catch(() => flash("Copy failed"));
      } else {
        flash("Copy unsupported");
      }
    });

    const bookmarkBtn = card.querySelector(".bookmark-btn");
    bookmarkBtn.addEventListener("click", () => {
      if (bookmarkedIds.has(id)) {
        bookmarkedIds.delete(id);
      } else {
        bookmarkedIds.add(id);
      }
      saveBookmarks();
      applyFiltersAndRender();
    });

    return card;
  }

  function foamedToArticle(item) {
    return {
      title: item.title,
      journal: item.source,
      pubdate: item.pubdate,
      authors: item.author ? [item.author] : [],
      doi: null,
      abstract: item.summary,
      ai_key_stats: item.ai_key_stats,
      ai_summary: item.ai_summary,
      ai_significance: item.ai_significance,
      ai_rounds_takeaway: item.ai_rounds_takeaway,
      evidence: item.evidence,
      citation_count: 0,
      is_top_journal: false,
      is_foamed: true,
      is_open_access: item.is_open_access !== false,
      study_type: item.study_type || "FOAMed/Blog",
      url: item.url,
    };
  }

  function bottomLineToArticle(item) {
    return {
      title: item.title,
      journal: item.source,
      pubdate: item.pubdate,
      authors: item.author ? [item.author] : [],
      doi: null,
      abstract: item.summary,
      ai_key_stats: item.ai_key_stats,
      ai_summary: item.ai_summary,
      ai_significance: item.ai_significance,
      ai_rounds_takeaway: item.ai_rounds_takeaway,
      evidence: item.evidence,
      citation_count: 0,
      is_top_journal: false,
      is_bottom_line: true,
      is_open_access: item.is_open_access !== false,
      study_type: item.study_type || "EBM Summary",
      url: item.url,
    };
  }

  function preprintToArticle(item) {
    return {
      title: item.title,
      journal: item.source,
      pubdate: item.pubdate,
      authors: item.author ? [item.author] : [],
      doi: null,
      abstract: item.summary,
      ai_key_stats: item.ai_key_stats,
      ai_summary: item.ai_summary,
      ai_significance: item.ai_significance,
      ai_rounds_takeaway: item.ai_rounds_takeaway,
      evidence: item.evidence,
      citation_count: 0,
      is_top_journal: false,
      is_open_access: true,
      is_preprint: true,
      study_type: item.study_type || "Preprint (not peer-reviewed)",
      url: item.url,
    };
  }

  function trialToArticle(item) {
    return {
      title: item.title,
      journal: item.source,
      pubdate: item.pubdate,
      authors: [],
      doi: null,
      abstract: item.summary,
      ai_key_stats: item.ai_key_stats,
      ai_summary: item.ai_summary,
      ai_significance: item.ai_significance,
      ai_rounds_takeaway: item.ai_rounds_takeaway,
      evidence: item.evidence,
      citation_count: 0,
      is_top_journal: false,
      is_open_access: true,
      is_trial: true,
      study_type: item.study_type || "Clinical Trial",
      url: item.url,
    };
  }

  function renderTrending(trending, term, days, studyType, year, journal, organId) {
    const articles = filterList((trending && trending.articles) || [], term, days, studyType, year, journal, organId);
    if (!articles.length) {
      trendingSection.hidden = true;
      return;
    }
    trendingSection.hidden = false;
    trendingCount.textContent = `${articles.length} article${articles.length === 1 ? "" : "s"} · last ${trending.window_days} days`;
    trendingList.innerHTML = "";
    articles.forEach((article) => trendingList.appendChild(articleCard(article)));
  }

  function renderFoamed(foamed, term, days, studyType, year, journal, organId) {
    const posts = filterList(((foamed && foamed.articles) || []).map(foamedToArticle), term, days, studyType, year, journal, organId);
    if (!posts.length) {
      foamedSection.hidden = true;
      return;
    }
    foamedSection.hidden = false;
    foamedCount.textContent = `${posts.length} post${posts.length === 1 ? "" : "s"} · last ${foamed.window_days} days`;
    foamedList.innerHTML = "";
    posts.forEach((item) => foamedList.appendChild(articleCard(item)));
  }

  function renderBottomLine(bottomLine, term, days, studyType, year, journal, organId) {
    const posts = filterList(((bottomLine && bottomLine.articles) || []).map(bottomLineToArticle), term, days, studyType, year, journal, organId);
    if (!posts.length) {
      bottomLineSection.hidden = true;
      return;
    }
    bottomLineSection.hidden = false;
    bottomLineCount.textContent = `${posts.length} post${posts.length === 1 ? "" : "s"} · last ${bottomLine.window_days} days`;
    bottomLineList.innerHTML = "";
    posts.forEach((item) => bottomLineList.appendChild(articleCard(item)));
  }

  // Aggregates every published trial-shaped article — RCTs and plain
  // "Clinical Trial" pubtype — from every section into one consolidated
  // list. Deliberately excludes the curated ICU Classics landmark trials
  // (those have their own dedicated section and shouldn't be mixed in
  // with the current literature feed), Trial Tracker's ClinicalTrials.gov
  // registrations (those are ongoing/planned, not results), and
  // "Multicenter Study" (that pubtype just means multiple sites, not
  // randomization — it also tags plain cohort studies, so including it
  // let non-trial content sneak in here).
  function collectTrialResultArticles(data) {
    const seen = new Set();
    const result = [];
    const consider = (article) => {
      if (!article || !TRIAL_STUDY_TYPES.has(article.study_type)) return;
      const id = articleId(article);
      if (seen.has(id)) return;
      seen.add(id);
      result.push(article);
    };
    (data.trending && data.trending.articles || []).forEach(consider);
    (data.guidelines && data.guidelines.articles || []).forEach(consider);
    ((data.preprints && data.preprints.articles) || []).map(preprintToArticle).forEach(consider);
    (data.this_week && data.this_week.articles || []).forEach(consider);
    (data.categories || []).forEach((c) => c.articles.forEach(consider));
    return sortArticles("newest", result);
  }

  function renderTrialResults(data, term, days, studyType, year, journal, organId) {
    const articles = filterList(collectTrialResultArticles(data), term, days, studyType, year, journal, organId);
    if (!articles.length) {
      trialResultsSection.hidden = true;
      return;
    }
    trialResultsSection.hidden = false;
    trialResultsCount.textContent = `${articles.length} trial${articles.length === 1 ? "" : "s"}`;
    trialResultsList.innerHTML = "";
    articles.forEach((article) => trialResultsList.appendChild(articleCard(article)));
  }

  function renderPreprints(preprints, term, days, studyType, year, journal, organId) {
    const articles = filterList(((preprints && preprints.articles) || []).map(preprintToArticle), term, days, studyType, year, journal, organId);
    preprintWindow.textContent = preprints ? preprints.window_days : "";
    if (!articles.length) {
      preprintSection.hidden = true;
      return;
    }
    preprintSection.hidden = false;
    preprintCount.textContent = `${articles.length} preprint${articles.length === 1 ? "" : "s"}`;
    preprintList.innerHTML = "";
    articles.forEach((article) => preprintList.appendChild(articleCard(article)));
  }

  function renderTrials(trials, term, days, studyType, year, journal, organId) {
    const articles = filterList(((trials && trials.articles) || []).map(trialToArticle), term, days, studyType, year, journal, organId);
    trialWindow.textContent = trials ? trials.window_days : "";
    if (!articles.length) {
      trialSection.hidden = true;
      return;
    }
    trialSection.hidden = false;
    trialCount.textContent = `${articles.length} trial${articles.length === 1 ? "" : "s"}`;
    trialList.innerHTML = "";
    articles.forEach((article) => trialList.appendChild(articleCard(article)));
  }

  function renderGuidelines(guidelines, term, days, studyType, year, journal, organId) {
    const articles = filterList((guidelines && guidelines.articles) || [], term, days, studyType, year, journal, organId);
    guidelineWindow.textContent = guidelines ? guidelines.window_days : "";
    if (!articles.length) {
      guidelineSection.hidden = true;
      return;
    }
    guidelineSection.hidden = false;
    guidelineCount.textContent = `${articles.length} guideline${articles.length === 1 ? "" : "s"}`;
    guidelineList.innerHTML = "";
    articles.forEach((article) => guidelineList.appendChild(articleCard(article)));
  }

  function renderKsa(ksa, term, days, studyType, year, journal, organId) {
    const articles = filterList((ksa && ksa.articles) || [], term, days, studyType, year, journal, organId);
    ksaWindow.textContent = ksa ? ksa.window_days : "";
    if (!articles.length) {
      ksaSection.hidden = true;
      return;
    }
    ksaSection.hidden = false;
    ksaCount.textContent = `${articles.length} article${articles.length === 1 ? "" : "s"}`;
    ksaList.innerHTML = "";
    articles.forEach((article) => ksaList.appendChild(articleCard(article)));
  }

  function renderThisWeek(thisWeek, term, days, studyType, year, journal, organId) {
    const uniqueArticles = dedupeArticles((thisWeek && thisWeek.articles) || []);
    const articles = filterList(uniqueArticles, term, days, studyType, year, journal, organId);
    thisWeekWindow.textContent = thisWeek ? thisWeek.window_days : "";
    if (!articles.length) {
      thisWeekSection.hidden = true;
      return;
    }
    thisWeekSection.hidden = false;
    thisWeekCount.textContent = `${articles.length} article${articles.length === 1 ? "" : "s"}`;
    thisWeekList.innerHTML = "";
    articles.forEach((article) => thisWeekList.appendChild(articleCard(article)));
  }

  function renderSpotlight(spotlight) {
    if (!spotlight || !spotlight.title) {
      spotlightSection.hidden = true;
      return;
    }
    spotlightSection.hidden = false;
    spotlightWeek.textContent = spotlight.week
      ? `Week of ${new Date(`${spotlight.week}T00:00:00Z`).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" })}`
      : "";
    const prompts = (spotlight.discussion_prompts || []).map((p) => `<li>${escapeHtml(p)}</li>`).join("");
    const id = articleId(spotlight);
    const isBookmarked = bookmarkedIds.has(id);
    spotlightBody.innerHTML = `
      <div class="article-card spotlight-card">
        ${spotlight.study_type ? `<div class="article-eyebrow"><span class="study-type-badge">${escapeHtml(evidenceTierDot(spotlight.study_type))} ${escapeHtml(spotlight.study_type)}</span></div>` : ""}
        <h3 class="article-title"><a href="${spotlight.url}" target="_blank" rel="noopener">${escapeHtml(spotlight.title)}</a></h3>
        <div class="article-meta">
          <span class="journal" style="--journal-hue: ${journalHue(spotlight.journal)}">${escapeHtml(spotlight.journal || "")}</span> · ${escapeHtml(spotlight.pubdate || "")}
        </div>
        ${spotlight.evidence ? `${evidenceBanner(spotlight.evidence)}<div class="ev-badges">${evidenceBadges(spotlight)}</div>` : ""}
        ${spotlight.why_selected ? `<div class="ai-summary"><div class="ai-summary-label">✨ Editorial selection note (automated)</div><p class="ai-significance">${escapeHtml(spotlight.why_selected)}</p></div>` : ""}
        ${prompts ? `<div class="discussion-prompts"><strong>Discussion prompts:</strong><ul>${prompts}</ul></div>` : ""}
        <div class="article-links">
          <a href="${spotlight.url}" target="_blank" rel="noopener">PubMed</a>
          <button class="bookmark-btn${isBookmarked ? " active" : ""}" type="button" aria-pressed="${isBookmarked}" aria-label="${isBookmarked ? "Remove from saved" : "Save article"}">
            <svg viewBox="0 0 24 24" fill="${isBookmarked ? "currentColor" : "none"}" aria-hidden="true"><path d="M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4V4Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>
            ${isBookmarked ? "Saved" : "Save"}
          </button>
        </div>
      </div>
    `;
    const bookmarkBtn = spotlightBody.querySelector(".bookmark-btn");
    bookmarkBtn.addEventListener("click", () => {
      if (bookmarkedIds.has(id)) {
        bookmarkedIds.delete(id);
      } else {
        bookmarkedIds.add(id);
      }
      saveBookmarks();
      applyFiltersAndRender();
    });
  }

  function renderDashboard(data) {
    const categories = data.categories || [];
    if (!categories.length) {
      dashboardStrip.hidden = true;
      return;
    }
    dashboardStrip.hidden = false;

    // Recent articles now live in data.this_week (moved out of their
    // category server-side, tagged with category_id/category_label) rather
    // than staying in cat.articles, so count from there instead of
    // re-deriving "recent" from pubdate here.
    const thisWeekArticles = dedupeArticles((data.this_week && data.this_week.articles) || []);
    const countByCategory = {};
    thisWeekArticles.forEach((a) => {
      const categoryIds = Array.isArray(a.category_ids) && a.category_ids.length
        ? a.category_ids
        : (a.category_id ? [a.category_id] : []);
      categoryIds.forEach((categoryId) => {
        countByCategory[categoryId] = (countByCategory[categoryId] || 0) + 1;
      });
    });
    let topCategory = null;
    let topCategoryCount = -1;
    categories.forEach((cat) => {
      const count = countByCategory[cat.id] || 0;
      if (count > topCategoryCount) {
        topCategoryCount = count;
        topCategory = cat;
      }
    });

    dashNewCount.textContent = String(thisWeekArticles.length);
    dashTopCategory.textContent = topCategory && topCategoryCount > 0
      ? `${CATEGORY_ICONS[topCategory.id] || ""} ${topCategory.label}`
      : "–";
    dashTopCategoryLink.href = topCategory ? `#cat-${topCategory.id}` : "#";
    dashTopCategoryLink.dataset.catId = topCategory ? topCategory.id : "";
    dashGuidelineCount.textContent = String((data.guidelines && data.guidelines.articles && data.guidelines.articles.length) || 0);
    dashTrialCount.textContent = String(collectTrialResultArticles(data).length);
    dashOrganCount.textContent = String(categories.length);

    if (data.spotlight && data.spotlight.title) {
      dashSpotlightTile.hidden = false;
      dashSpotlightTitle.textContent = data.spotlight.title;
    } else {
      dashSpotlightTile.hidden = true;
    }
  }

  function renderClassics() {
    classicsSection.hidden = false;
    classicsList.innerHTML = "";
    CLASSIC_TRIALS.forEach((trial) => classicsList.appendChild(articleCard({ ...trial, evidence: CLASSIC_EVIDENCE })));
  }

  function renderSaved(articleIndex) {
    const saved = [...bookmarkedIds].map((id) => articleIndex.get(id)).filter(Boolean);
    savedCountBadge.textContent = String(saved.length);
    // Shown (not hidden) even when empty, with its own empty state --
    // otherwise the "Saved" jump-to-section link would silently do nothing
    // the first time someone clicks it before saving anything.
    savedSection.hidden = false;
    savedCount.textContent = `${saved.length} article${saved.length === 1 ? "" : "s"}`;
    savedList.innerHTML = "";
    if (!saved.length) {
      savedList.innerHTML = `<div class="empty-state">
        <div class="empty-state-icon">🔖</div>
        <div class="empty-state-title">No saved articles yet</div>
        <div class="empty-state-text">Tap Save on any article to keep it here for later.</div>
      </div>`;
      return;
    }
    saved.forEach((a) => savedList.appendChild(articleCard(a)));
  }

  function collectAllArticlesFlat(data) {
    const all = [];
    all.push(...((data.trending && data.trending.articles) || []));
    all.push(...(((data.foamed && data.foamed.articles) || []).map(foamedToArticle)));
    all.push(...(((data.bottom_line && data.bottom_line.articles) || []).map(bottomLineToArticle)));
    all.push(...(((data.preprints && data.preprints.articles) || []).map(preprintToArticle)));
    all.push(...(((data.trials && data.trials.articles) || []).map(trialToArticle)));
    all.push(...((data.guidelines && data.guidelines.articles) || []));
    all.push(...((data.ksa && data.ksa.articles) || []));
    all.push(...((data.this_week && data.this_week.articles) || []));
    (data.categories || []).forEach((c) => all.push(...c.articles));
    return all;
  }

  function populateFilterOptions(data) {
    const allArticles = collectAllArticlesFlat(data);

    const types = new Set();
    const journals = new Set();
    const years = new Set();
    allArticles.forEach((a) => {
      types.add(a.study_type || "Study");
      if (a.journal) journals.add(a.journal);
      const yearMatch = (a.pubdate || "").match(/\d{4}/);
      if (yearMatch) years.add(yearMatch[0]);
    });

    const sortedTypes = [...types].sort();
    studyTypeFilter.innerHTML = '<option value="all">All study types</option>'
      + '<option value="__trials__">Trials (RCT/Clinical/Landmark)</option>'
      + sortedTypes.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join("");

    const sortedJournals = [...journals].sort();
    journalFilter.innerHTML = '<option value="all">All journals</option>'
      + sortedJournals.map((j) => `<option value="${escapeHtml(j)}">${escapeHtml(j)}</option>`).join("");

    const sortedYears = [...years].sort().reverse();
    yearFilter.innerHTML = '<option value="all">All years</option>'
      + sortedYears.map((y) => `<option value="${escapeHtml(y)}">${escapeHtml(y)}</option>`).join("");

    organFilter.innerHTML = '<option value="all">All organ systems</option>'
      + (data.categories || []).map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(ORGAN_LABELS[c.id] || c.label)}</option>`).join("");
  }

  function renderHiddenCategoriesBar(categories) {
    const hidden = categories.filter((c) => hiddenCategories.has(c.id));
    if (!hidden.length) {
      hiddenCategoriesBar.hidden = true;
      return;
    }
    hiddenCategoriesBar.hidden = false;
    hiddenCategoriesList.innerHTML = "";
    hidden.forEach((cat) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "hidden-category-chip";
      chip.title = `Show ${cat.label} again`;
      chip.textContent = `${CATEGORY_ICONS[cat.id] || ""} ${cat.label} ✕`;
      chip.addEventListener("click", () => {
        hiddenCategories.delete(cat.id);
        saveHiddenCategories(hiddenCategories);
        applyFiltersAndRender();
      });
      hiddenCategoriesList.appendChild(chip);
    });
  }

  function renderCategories(categories, term, days, studyType, year, journal, organId) {
    // Only the chips, not nav's whole innerHTML — preserves the static
    // "Organ Systems" sidebar label that lives alongside them.
    nav.querySelectorAll(".nav-chip").forEach((chip) => chip.remove());
    content.innerHTML = "";

    hiddenCategories = loadHiddenCategories();
    renderHiddenCategoriesBar(categories);

    const organScoped = (!organId || organId === "all") ? categories : categories.filter((c) => c.id === organId);
    // An explicit organ-filter selection overrides hiding — if you picked
    // this category from the dropdown, you clearly want to see it.
    const scoped = (!organId || organId === "all")
      ? organScoped.filter((c) => !hiddenCategories.has(c.id))
      : organScoped;
    const filtered = scoped.map((cat) => ({
      ...cat,
      articles: sortArticles(categorySort[cat.id] || "newest", filterList(cat.articles, term, days, studyType, year, journal)),
    }));

    const collapseState = loadCollapseState();

    filtered.forEach((cat, idx) => {
      const icon = CATEGORY_ICONS[cat.id] || "";
      const collapseId = `category-${cat.id}`;
      const bodyId = `cat-body-${cat.id}`;
      const chip = document.createElement("button");
      chip.className = "nav-chip" + (idx === 0 ? " active" : "");
      // aria-current, not aria-pressed: these chips navigate/scroll to a
      // category, they don't toggle a setting.
      chip.setAttribute("aria-current", idx === 0 ? "true" : "false");
      chip.style.setProperty("--cat-accent", CATEGORY_COLORS[cat.id] || "");
      chip.textContent = `${icon} ${cat.abbr} (${cat.articles.length})`;
      chip.addEventListener("click", () => {
        const body = document.getElementById(bodyId);
        if (body && body.classList.contains("collapsed")) {
          document.querySelector(`#cat-${cat.id} .collapse-toggle`).click();
        }
        document.getElementById(`cat-${cat.id}`).scrollIntoView({ behavior: scrollBehavior(), block: "start" });
      });
      nav.appendChild(chip);

      const section = document.createElement("section");
      section.className = "category-section";
      section.id = `cat-${cat.id}`;
      section.style.setProperty("--cat-accent", CATEGORY_COLORS[cat.id] || "");

      const heading = document.createElement("div");
      heading.className = "category-heading";
      const mode = categorySort[cat.id] || "newest";
      heading.innerHTML = `
        <button class="collapse-toggle" type="button" aria-controls="${bodyId}" aria-label="${escapeHtml(cat.label)} section">▸</button>
        <h2>${icon} ${escapeHtml(cat.label)}</h2>
        <span class="category-count">${cat.articles.length} article${cat.articles.length === 1 ? "" : "s"}</span>
        <div class="sort-toggle">
          <button type="button" class="sort-btn${mode === "newest" ? " active" : ""}" aria-pressed="${mode === "newest"}" data-mode="newest">Newest</button>
          <button type="button" class="sort-btn${mode === "cited" ? " active" : ""}" aria-pressed="${mode === "cited"}" data-mode="cited">Most cited</button>
        </div>
        <button type="button" class="hide-category-btn" title="Hide this category" aria-label="Hide ${escapeHtml(cat.label)} category">✕</button>
      `;
      heading.querySelectorAll(".sort-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          categorySort[cat.id] = btn.dataset.mode;
          applyFiltersAndRender();
        });
      });
      heading.querySelector(".hide-category-btn").addEventListener("click", () => {
        hiddenCategories.add(cat.id);
        saveHiddenCategories(hiddenCategories);
        applyFiltersAndRender();
      });
      section.appendChild(heading);

      const body = document.createElement("div");
      body.className = "section-body category-body";
      body.id = bodyId;

      if (!cat.articles.length) {
        const empty = document.createElement("div");
        empty.className = "empty-state";
        empty.innerHTML = `<div class="empty-state-icon">🔍</div>
          <div class="empty-state-title">No articles match the current filters</div>
          <div class="empty-state-text">Try widening the time window or clearing a filter.</div>`;
        body.appendChild(empty);
      } else {
        cat.articles.forEach((article) => body.appendChild(articleCard(article)));
      }

      section.appendChild(body);
      content.appendChild(section);

      const collapseToggle = heading.querySelector(".collapse-toggle");
      const entry = { body, toggle: collapseToggle };
      const collapsed = collapseState[collapseId] === undefined ? true : collapseState[collapseId];
      setSectionCollapsed(entry, collapsed);
      // Whole heading is clickable, not just the toggle circle — but the
      // "Newest"/"Most cited" sort buttons in the same heading need to keep
      // doing their own thing rather than also toggling the section.
      heading.addEventListener("click", (e) => {
        const btn = e.target.closest("button");
        if (btn && btn !== collapseToggle) return;
        const nowCollapsed = !body.classList.contains("collapsed");
        setSectionCollapsed(entry, nowCollapsed);
        const current = loadCollapseState();
        current[collapseId] = nowCollapsed;
        saveCollapseState(current);
      });
    });

    if (scrollHandler) {
      document.removeEventListener("scroll", scrollHandler);
    }
    if (nav.children.length) {
      scrollHandler = () => {
        let currentId = null;
        for (const cat of filtered) {
          const el = document.getElementById(`cat-${cat.id}`);
          if (el && el.getBoundingClientRect().top <= 80) {
            currentId = cat.id;
          }
        }
        [...nav.children].forEach((chip, idx) => {
          const active = filtered[idx] && filtered[idx].id === currentId;
          chip.classList.toggle("active", active);
          chip.setAttribute("aria-current", active ? "true" : "false");
        });
      };
      document.addEventListener("scroll", scrollHandler, { passive: true });
    }
  }

  function applyFiltersAndRender() {
    if (!rawData) return;
    const term = searchInput.value.trim().toLowerCase();
    const days = windowFilter.value === "all" ? null : Number(windowFilter.value);
    const studyType = studyTypeFilter.value;
    const year = yearFilter.value;
    const journal = journalFilter.value;
    const organId = organFilter.value;
    currentSearchTerm = term;

    quickFilters.querySelectorAll(".quick-filter-chip").forEach((chip) => {
      chip.classList.toggle("active", chip.dataset.studyType === studyType);
    });

    const filtersActive = !!term || windowFilter.value !== "all" || studyType !== "all"
      || year !== "all" || journal !== "all" || organId !== "all";
    clearFiltersBtn.hidden = !filtersActive;

    currentSessionIds = new Set();
    renderSpotlight(rawData.spotlight);
    renderThisWeek(rawData.this_week, term, days, studyType, year, journal, organId);
    renderSaved(buildArticleIndex(rawData));
    renderGuidelines(rawData.guidelines, term, days, studyType, year, journal, organId);
    renderKsa(rawData.ksa, term, days, studyType, year, journal, organId);
    renderTrending(rawData.trending, term, days, studyType, year, journal, organId);
    renderFoamed(rawData.foamed, term, days, studyType, year, journal, organId);
    renderBottomLine(rawData.bottom_line, term, days, studyType, year, journal, organId);
    renderPreprints(rawData.preprints, term, days, studyType, year, journal, organId);
    renderTrialResults(rawData, term, days, studyType, year, journal, organId);
    renderTrials(rawData.trials, term, days, studyType, year, journal, organId);
    renderCategories(rawData.categories || [], term, days, studyType, year, journal, organId);

    // clearFiltersBtn.hidden above can change the toolbar's wrapped height
    // (e.g. it wraps to a second row on narrow screens), which the sticky
    // category-nav's top offset depends on.
    updateToolbarHeight();
    scheduleFilterAnnouncement();
    // Filtering can hide/show these same jump targets (e.g. a filter
    // that excludes every preprint hides the Preprints section), so
    // their jump buttons need to stay in sync on every render, not
    // just at startup.
    updateSectionJumpAvailability();
  }

  let filterAnnounceTimer = null;
  // Debounced so typing in the search box doesn't fire a screen-reader
  // announcement on every keystroke -- only once input settles.
  function scheduleFilterAnnouncement() {
    clearTimeout(filterAnnounceTimer);
    filterAnnounceTimer = setTimeout(announceFilterResults, 400);
  }

  function announceFilterResults() {
    const sections = document.querySelectorAll(
      ".this-week-section, .guideline-section, .ksa-section, .trending-section, "
      + ".foamed-section, .bottom-line-section, .preprint-section, "
      + ".trial-results-section, .trial-section, .category-section"
    );
    let articleCount = 0;
    let sectionCount = 0;
    sections.forEach((section) => {
      if (section.hidden) return;
      const cards = section.querySelectorAll(".article-card").length;
      if (cards > 0) {
        articleCount += cards;
        sectionCount += 1;
      }
    });
    filterStatus.textContent = `${articleCount} article${articleCount === 1 ? "" : "s"} across ${sectionCount} section${sectionCount === 1 ? "" : "s"}`;
  }

  // Keep first paint resilient: a non-essential UI initializer must never
  // prevent the article feed from loading.
  try { initTheme(); } catch (e) { console.error("ICU Scope theme init failed", e); }
  try { initDensity(); } catch (e) { console.error("ICU Scope density init failed", e); }
  try { initCollapsibleSections(); } catch (e) { console.error("ICU Scope section init failed", e); }
  try { initSectionJump(); } catch (e) { console.error("ICU Scope jump-nav init failed", e); }
  try { updateToolbarHeight(); } catch (e) { console.error("ICU Scope toolbar init failed", e); }
  window.addEventListener("resize", updateToolbarHeight);
  window.addEventListener("resize", updateSectionJumpHeight);

  backToTopBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
  });
  window.addEventListener("scroll", () => {
    backToTopBtn.hidden = window.scrollY < 600;
    toolbar.classList.toggle("is-stuck", toolbar.getBoundingClientRect().top <= 0);
  }, { passive: true });
  previousSeenIds = loadSeenIds();
  bookmarkedIds = loadBookmarks();

  bottomNavTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: scrollBehavior() });
  });
  bottomNavTrending.addEventListener("click", () => jumpToSection("trending"));
  bottomNavSaved.addEventListener("click", () => jumpToSection("saved"));
  bottomNavMore.addEventListener("click", () => {
    const isOpen = sectionJumpNav.classList.toggle("open");
    bottomNavBackdrop.hidden = !isOpen;
    bottomNavMore.setAttribute("aria-expanded", String(isOpen));
    if (isOpen) {
      const firstBtn = sectionJumpNav.querySelector(".section-jump-btn");
      if (firstBtn) firstBtn.focus();
    }
  });
  sectionJumpNav.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && sectionJumpNav.classList.contains("open")) {
      closeSectionJumpMenu();
    }
  });
  sectionJumpClose.addEventListener("click", closeSectionJumpMenu);
  bottomNavBackdrop.addEventListener("click", closeSectionJumpMenu);

  semanticSearchBtn.hidden = !WORKER_ENDPOINT;
  updateToolbarHeight();
  semanticSearchBtn.addEventListener("click", () => {
    const query = searchInput.value.trim();
    if (!query) {
      searchInput.focus();
      return;
    }
    runSemanticSearch(query);
  });
  semanticCloseBtn.addEventListener("click", () => {
    semanticSection.hidden = true;
  });

  searchInput.addEventListener("input", () => applyFiltersAndRender());
  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && searchInput.value) {
      searchInput.value = "";
      applyFiltersAndRender();
    }
  });
  // "/" focuses search from anywhere -- a daily-use tool is worth a
  // quick keyboard path in, matching the convention most search-heavy
  // sites already use. Ignored while typing in any other field so it
  // doesn't hijack a literal "/" character.
  document.addEventListener("keydown", (e) => {
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || document.activeElement?.isContentEditable) return;
    e.preventDefault();
    searchInput.focus();
  });
  windowFilter.addEventListener("change", () => applyFiltersAndRender());
  studyTypeFilter.addEventListener("change", () => applyFiltersAndRender());
  yearFilter.addEventListener("change", () => applyFiltersAndRender());
  journalFilter.addEventListener("change", () => applyFiltersAndRender());
  organFilter.addEventListener("change", () => applyFiltersAndRender());
  clearFiltersBtn.addEventListener("click", () => {
    searchInput.value = "";
    windowFilter.value = "all";
    studyTypeFilter.value = "all";
    yearFilter.value = "all";
    journalFilter.value = "all";
    organFilter.value = "all";
    applyFiltersAndRender();
  });
  quickFilters.querySelectorAll(".quick-filter-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const type = chip.dataset.studyType;
      studyTypeFilter.value = studyTypeFilter.value === type ? "all" : type;
      applyFiltersAndRender();
    });
  });
  savedToggle.addEventListener("click", () => {
    if (savedSection.hidden) return;
    const savedEntry = COLLAPSIBLE_SECTIONS.find((e) => e.id === "saved");
    if (savedBody.classList.contains("collapsed")) {
      setSectionCollapsed(savedEntry, false);
      const current = loadCollapseState();
      current.saved = false;
      saveCollapseState(current);
    }
    savedSection.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
  });

  dashTopCategoryLink.addEventListener("click", (e) => {
    const catId = dashTopCategoryLink.dataset.catId;
    if (!catId) { e.preventDefault(); return; }
    e.preventDefault();
    const body = document.getElementById(`cat-body-${catId}`);
    if (body && body.classList.contains("collapsed")) {
      document.querySelector(`#cat-${catId} .collapse-toggle`).click();
    }
    const section = document.getElementById(`cat-${catId}`);
    if (section) section.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
  });

  spotlightPrintBtn.addEventListener("click", () => {
    const spotlightEntry = COLLAPSIBLE_SECTIONS.find((e) => e.id === "spotlight");
    const wasCollapsed = spotlightBody.classList.contains("collapsed");
    spotlightBody.classList.remove("collapsed");
    spotlightBody.inert = false;
    spotlightBody.style.maxHeight = "none";
    document.body.classList.add("printing-spotlight");
    const restore = () => {
      document.body.classList.remove("printing-spotlight");
      if (wasCollapsed) {
        setSectionCollapsed(spotlightEntry, true);
      } else {
        spotlightBody.style.maxHeight = "";
      }
      window.removeEventListener("afterprint", restore);
    };
    window.addEventListener("afterprint", restore);
    window.print();
  });

  digestBtn.addEventListener("click", () => {
    const text = buildDigestText(rawData);
    const original = digestBtn.textContent;
    const flash = (label) => {
      digestBtn.textContent = label;
      setTimeout(() => { digestBtn.textContent = original; }, 1500);
    };
    if (!text) {
      flash("Nothing to copy yet");
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => flash("Copied!")).catch(() => flash("Copy failed"));
    } else {
      flash("Copy unsupported");
    }
  });

  function commitData(data) {
    if (!data || !Array.isArray(data.categories)) throw new Error("Invalid article data");

    // Normalize the shared recent shelf immediately. This fixes duplicate
    // cards even if a deployment is temporarily serving an articles.json
    // produced by an older workflow version.
    if (data.this_week && Array.isArray(data.this_week.articles)) {
      data.this_week.articles = dedupeArticles(data.this_week.articles);
    }

    rawData = data;
    updatedLine.textContent = formatUpdatedAt(data.generated_at, data.window_days);
    populateFilterOptions(data);
    renderDashboard(data);
    applyFiltersAndRender();
    renderClassics();
    updateSectionJumpAvailability();
    saveSeenIds(collectAllIds(data));
    updateToolbarHeight();
    content.removeAttribute("aria-busy");
  }

  function loadData() {
    content.setAttribute("aria-busy", "true");

    // Article rendering must never wait for the optional semantic-search
    // embedding file. Fetch and paint the clinical literature first.
    return fetch(`data/articles.json?t=${Date.now()}`, { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        commitData(data);
        // Embeddings are an enhancement only. Load them after first paint.
        loadEmbeddings().catch(() => ({}));
      })
      .catch((err) => {
        content.removeAttribute("aria-busy");
        updatedLine.textContent = "Couldn't reach the data feed.";
        content.innerHTML = `<div class="empty-state" role="alert">
          <div class="empty-state-icon">⚠️</div>
          <div class="empty-state-title">Couldn't load article data</div>
          <div class="empty-state-text">${escapeHtml(err.message)}.</div>
          <button class="empty-state-retry-btn" id="retry-load-btn" type="button">Retry</button>
        </div>`;
        const retry = document.getElementById("retry-load-btn");
        if (retry) retry.addEventListener("click", () => loadData(), { once: true });
      });
  }

  loadData();
})();
