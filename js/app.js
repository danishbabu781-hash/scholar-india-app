(function () {
  "use strict";

  const STORAGE_KEYS = {
    SHORTLIST: "scholarindia_shortlist_v1",
    DOC_CHECKS: "scholarindia_doc_checks_v1",
    CUSTOM_SCHOLARSHIPS: "scholarindia_custom_scholarships_v1",
    OGD_SCHOLARSHIPS: "scholarindia_ogd_records_v1",
    OGD_CONFIG: "scholarindia_ogd_config_v1"
  };

  const BASE_SCHOLARSHIPS = Array.isArray(window.SCHOLARSHIPS_DATA) ? window.SCHOLARSHIPS_DATA : [];

  const DEFAULT_FILTERS = {
    search: "",
    level: "all",
    stream: "all",
    category: "all",
    gender: "all",
    income: "any",
    marks: "",
    state: "all",
    provider: "all",
    sortBy: "relevance",
    viewMode: "all",
    activePreset: null
  };

  const state = {
    filters: { ...DEFAULT_FILTERS },
    customScholarships: loadJsonArray(STORAGE_KEYS.CUSTOM_SCHOLARSHIPS),
    ogdScholarships: loadJsonArray(STORAGE_KEYS.OGD_SCHOLARSHIPS),
    ogdPreviewPayload: null,
    shortlist: loadJsonSet(STORAGE_KEYS.SHORTLIST),
    docChecks: loadJsonObject(STORAGE_KEYS.DOC_CHECKS),
    openModalId: null,
    lastFocusedElement: null
  };

  function getAllScholarships() {
    return [...state.customScholarships, ...state.ogdScholarships, ...BASE_SCHOLARSHIPS];
  }

  // DOM References
  const els = {
    navAllBtn: document.getElementById("nav-all-btn"),
    navShortlistBtn: document.getElementById("nav-shortlist-btn"),
    openApiModalBtn: document.getElementById("open-api-modal-btn"),
    openSubmitModalBtn: document.getElementById("open-submit-modal-btn"),
    navAllCount: document.getElementById("nav-all-count"),
    navShortlistCount: document.getElementById("nav-shortlist-count"),
    navOgdCount: document.getElementById("nav-ogd-count"),

    keywordSearch: document.getElementById("keyword-search"),
    clearSearchBtn: document.getElementById("clear-search-btn"),
    finderForm: document.getElementById("finder-form"),
    finderState: document.getElementById("finder-state"),
    finderLiveBadge: document.getElementById("finder-live-badge"),
    finderResetBtn: document.getElementById("finder-reset-btn"),
    finderSubmitLabel: document.getElementById("finder-submit-label"),
    presetChips: document.querySelectorAll(".preset-chip"),
    filterKeyControls: document.querySelectorAll("[data-filter-key]"),
    resultsSection: document.querySelector(".results-section"),

    filterSidebar: document.getElementById("filter-sidebar"),
    filterBackdrop: document.getElementById("filter-backdrop"),
    openFiltersBtn: document.getElementById("open-filters-btn"),
    closeFiltersBtn: document.getElementById("close-filters-btn"),
    mobileFilterBadge: document.getElementById("mobile-filter-badge"),
    resetFiltersBtn: document.getElementById("reset-filters-btn"),

    filterLevel: document.getElementById("filter-level"),
    filterStream: document.getElementById("filter-stream"),
    filterCategory: document.getElementById("filter-category"),
    filterGender: document.getElementById("filter-gender"),
    filterIncome: document.getElementById("filter-income"),
    incomeDisplay: document.getElementById("income-display"),
    filterMarksRange: document.getElementById("filter-marks-range"),
    filterMarks: document.getElementById("filter-marks"),
    marksDisplay: document.getElementById("marks-display"),
    filterState: document.getElementById("filter-state"),
    filterProvider: document.getElementById("filter-provider"),

    counterTotal: document.getElementById("counter-total"),
    counterMatching: document.getElementById("counter-matching"),
    counterSaved: document.getElementById("counter-saved"),
    counterViewButtons: document.querySelectorAll("[data-counter-view]"),

    resultsHeading: document.getElementById("results-heading"),
    resultsCount: document.getElementById("results-count"),
    sortSelect: document.getElementById("sort-select"),
    clearShortlistBtn: document.getElementById("clear-shortlist-btn"),
    activeFiltersBar: document.getElementById("active-filters-bar"),
    scholarshipGrid: document.getElementById("scholarship-grid"),

    emptyState: document.getElementById("empty-state"),
    emptyTitle: document.getElementById("empty-title"),
    emptyDescription: document.getElementById("empty-description"),
    emptyCtaBtn: document.getElementById("empty-cta-btn"),

    modal: document.getElementById("detail-modal"),
    modalCloseBtn: document.getElementById("modal-close-btn"),
    modalBadges: document.getElementById("modal-badges"),
    modalTitle: document.getElementById("modal-title"),
    modalProvider: document.getElementById("modal-provider"),
    modalSummary: document.getElementById("modal-summary"),
    modalHighlights: document.getElementById("modal-highlights"),
    modalEligibility: document.getElementById("modal-eligibility"),
    modalBenefits: document.getElementById("modal-benefits"),
    modalProcedure: document.getElementById("modal-procedure"),
    docsProgressLabel: document.getElementById("docs-progress-label"),
    docsProgressFill: document.getElementById("docs-progress-fill"),
    modalDocsList: document.getElementById("modal-docs-list"),
    modalShortlistBtn: document.getElementById("modal-shortlist-btn"),
    modalShortlistLabel: document.getElementById("modal-shortlist-label"),
    modalDeleteBtn: document.getElementById("modal-delete-btn"),
    modalPortalLink: document.getElementById("modal-portal-link"),

    submitModal: document.getElementById("submit-modal"),
    submitModalCloseBtn: document.getElementById("submit-modal-close-btn"),
    submitForm: document.getElementById("submit-scholarship-form"),
    submitFormError: document.getElementById("submit-form-error"),
    submitCopyJsonBtn: document.getElementById("submit-copy-json-btn"),
    submitCancelBtn: document.getElementById("submit-cancel-btn"),
    subStateSelect: document.getElementById("sub-state"),

    apiModal: document.getElementById("api-modal"),
    apiModalCloseBtn: document.getElementById("api-modal-close-btn"),
    ogdApiForm: document.getElementById("ogd-api-form"),
    ogdApiKey: document.getElementById("ogd-api-key"),
    ogdResourceId: document.getElementById("ogd-resource-id"),
    ogdLimit: document.getElementById("ogd-limit"),
    ogdKeyword: document.getElementById("ogd-keyword"),
    ogdRememberKey: document.getElementById("ogd-remember-key"),
    ogdErrorBanner: document.getElementById("ogd-error-banner"),
    ogdPreviewWrap: document.getElementById("ogd-preview-wrap"),
    ogdDatasetTitle: document.getElementById("ogd-dataset-title"),
    ogdDatasetStats: document.getElementById("ogd-dataset-stats"),
    ogdTableScroll: document.getElementById("ogd-table-scroll"),
    ogdImportBtn: document.getElementById("ogd-import-btn"),
    ogdClearBtn: document.getElementById("ogd-clear-btn"),
    ogdFetchBtn: document.getElementById("ogd-fetch-btn"),
    ogdCloseFooterBtn: document.getElementById("ogd-close-footer-btn"),
    ogdDirectUrlWrap: document.getElementById("ogd-direct-url-wrap"),
    ogdManualJson: document.getElementById("ogd-manual-json"),
    ogdParseJsonBtn: document.getElementById("ogd-parse-json-btn"),

    toast: document.getElementById("toast")
  };

  let toastTimer = null;

  // Storage Helpers
  function loadJsonSet(key) {
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
      return new Set();
    }
  }

  function saveSet(key, set) {
    try {
      localStorage.setItem(key, JSON.stringify([...set]));
    } catch {
      // Ignore quota/storage errors in restricted contexts
    }
  }

  function loadJsonObject(key) {
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveObject(key, obj) {
    try {
      localStorage.setItem(key, JSON.stringify(obj));
    } catch {
      // Ignore quota/storage errors
    }
  }

  function loadJsonArray(key) {
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed)
        ? parsed.filter((item) => item && typeof item === "object" && typeof item.id === "string" && typeof item.title === "string")
        : [];
    } catch {
      return [];
    }
  }

  function saveArray(key, arr) {
    try {
      localStorage.setItem(key, JSON.stringify(arr));
    } catch {
      // Ignore quota/storage errors
    }
  }

  // Formatting Helpers
  function formatINR(amount) {
    if (amount === null || amount === undefined) return "No Income Cap";
    return "₹" + Number(amount).toLocaleString("en-IN");
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getProviderBadgeClass(providerType) {
    switch (providerType) {
      case "Central Govt":
        return "badge-central";
      case "AICTE / UGC":
        return "badge-aicte";
      case "State Portal":
        return "badge-state";
      case "Educational Institution":
        return "badge-institution";
      case "Non-Profit / Trust":
        return "badge-nonprofit";
      case "Local Business":
        return "badge-local";
      default:
        return "badge-private";
    }
  }

  function formatStatesLabel(states) {
    if (!Array.isArray(states) || states.length === 0 || states.includes("All India")) {
      return "All India";
    }
    if (states.length > 3) {
      return "North Eastern States";
    }
    return states.join(", ");
  }

  function showToast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.add("hidden");
    }, 2400);
  }

  // Filtering & Sorting Engine
  function matchesFilters(item, f) {
    if (f.viewMode === "shortlist" && !state.shortlist.has(item.id)) {
      return false;
    }

    if (f.level !== "all" && !item.levels.includes(f.level)) {
      return false;
    }

    if (f.stream !== "all") {
      const matchesStream =
        item.streams.includes(f.stream) || item.streams.includes("General / Any Stream");
      if (!matchesStream) return false;
    }

    if (f.category !== "all" && !item.categories.includes(f.category)) {
      return false;
    }

    if (f.gender !== "all") {
      if (item.gender !== "All" && item.gender !== f.gender) {
        return false;
      }
    }

    if (f.income !== "any") {
      const userIncome = Number(f.income);
      if (item.maxIncome !== null && userIncome > item.maxIncome) {
        return false;
      }
    }

    if (f.marks !== "" && Number(f.marks) > 0) {
      const userMarks = Number(f.marks);
      if (item.minMarks > userMarks) {
        return false;
      }
    }

    if (f.state !== "all") {
      const states = Array.isArray(item.states) ? item.states : ["All India"];
      if (!states.includes("All India") && !states.includes(f.state)) {
        return false;
      }
    }

    if (f.provider !== "all" && item.providerType !== f.provider) {
      return false;
    }

    if (f.search.trim() !== "") {
      const normalize = (str) => str.toLowerCase().replace(/[-/]+/g, " ");
      const tokens = normalize(f.search.trim())
        .split(/\s+/)
        .filter(Boolean);
      const haystack = normalize(
        [
          item.title,
          item.provider,
          item.providerType,
          item.portalName,
          item.summary,
          item.benefitsDetail,
          item.eligibilityNotes,
          (item.states || []).join(" "),
          item.levels.join(" "),
          item.streams.join(" "),
          item.categories.join(" "),
          item.documents.join(" "),
          item.tags.join(" ")
        ].join(" ")
      );

      const allTokensPresent = tokens.every((token) => haystack.includes(token));
      if (!allTokensPresent) return false;
    }

    return true;
  }

  function sortScholarships(list, sortBy) {
    const copy = [...list];
    switch (sortBy) {
      case "amount-desc":
        return copy.sort((a, b) => b.awardAmountNumeric - a.awardAmountNumeric);
      case "marks-asc":
        return copy.sort((a, b) => a.minMarks - b.minMarks || b.awardAmountNumeric - a.awardAmountNumeric);
      case "income-desc":
        return copy.sort((a, b) => {
          const incA = a.maxIncome === null ? Number.MAX_SAFE_INTEGER : a.maxIncome;
          const incB = b.maxIncome === null ? Number.MAX_SAFE_INTEGER : b.maxIncome;
          return incB - incA;
        });
      default:
        return copy;
    }
  }

  function getActiveFilterEntries() {
    const f = state.filters;
    const entries = [];
    if (f.search.trim()) entries.push({ key: "search", label: `Keyword: "${f.search.trim()}"` });
    if (f.level !== "all") entries.push({ key: "level", label: `Level: ${f.level}` });
    if (f.stream !== "all") entries.push({ key: "stream", label: `Stream: ${f.stream}` });
    if (f.category !== "all") entries.push({ key: "category", label: `Category: ${f.category}` });
    if (f.gender !== "all") entries.push({ key: "gender", label: `Gender: ${f.gender}` });
    if (f.income !== "any") entries.push({ key: "income", label: `Income ≤ ${formatINR(f.income)}` });
    if (f.marks !== "" && Number(f.marks) > 0) entries.push({ key: "marks", label: `Marks: ${f.marks}%` });
    if (f.state !== "all") entries.push({ key: "state", label: `State: ${f.state}` });
    if (f.provider !== "all") entries.push({ key: "provider", label: `Provider: ${f.provider}` });
    return entries;
  }

  // Rendering
  function render() {
    const allScholarships = getAllScholarships();
    const matchingAll = allScholarships.filter((item) =>
      matchesFilters(item, { ...state.filters, viewMode: "all" })
    );
    const filtered = sortScholarships(
      state.filters.viewMode === "shortlist"
        ? matchingAll.filter((item) => state.shortlist.has(item.id))
        : matchingAll,
      state.filters.sortBy
    );

    syncControlsFromState();
    renderNavCounts(allScholarships.length);
    renderSummaryCounters(allScholarships.length, matchingAll.length);
    renderActiveFilterChips();
    renderResultsHeader(filtered.length, allScholarships.length);
    renderCards(filtered);
  }

  function renderSummaryCounters(totalCount, matchingCount) {
    if (els.counterTotal) els.counterTotal.textContent = String(totalCount);
    if (els.counterMatching) els.counterMatching.textContent = String(matchingCount);
    if (els.counterSaved) els.counterSaved.textContent = String(state.shortlist.size);
    if (els.finderLiveBadge) {
      els.finderLiveBadge.textContent = `${matchingCount} matching`;
    }
    if (els.finderSubmitLabel) {
      els.finderSubmitLabel.textContent = `Show ${matchingCount} Available Scholarship${matchingCount === 1 ? "" : "s"}`;
    }
  }

  function syncControlsFromState() {
    const f = state.filters;
    els.keywordSearch.value = f.search;
    els.clearSearchBtn.classList.toggle("hidden", f.search.length === 0);

    els.filterKeyControls.forEach((control) => {
      const key = control.dataset.filterKey;
      if (key && key in f) {
        control.value = f[key];
      }
    });

    els.incomeDisplay.textContent = f.income === "any" ? "Any" : `≤ ${formatINR(f.income)}`;

    const numericMarks = f.marks === "" ? 0 : Number(f.marks);
    els.filterMarksRange.value = String(numericMarks);
    els.marksDisplay.textContent = numericMarks > 0 ? `${numericMarks}%` : "Any";

    els.sortSelect.value = f.sortBy;

    els.presetChips.forEach((chip) => {
      chip.classList.toggle("is-active", chip.dataset.preset === f.activePreset);
    });

    const isShortlist = f.viewMode === "shortlist";
    els.navAllBtn.classList.toggle("is-active", !isShortlist);
    els.navAllBtn.setAttribute("aria-pressed", String(!isShortlist));
    els.navShortlistBtn.classList.toggle("is-active", isShortlist);
    els.navShortlistBtn.setAttribute("aria-pressed", String(isShortlist));
    els.clearShortlistBtn.classList.toggle("hidden", !isShortlist || state.shortlist.size === 0);
  }

  function renderNavCounts(totalCount) {
    els.navAllCount.textContent = String(totalCount);
    els.navShortlistCount.textContent = String(state.shortlist.size);
    if (els.navOgdCount) {
      els.navOgdCount.textContent = String(state.ogdScholarships.length);
      els.navOgdCount.classList.toggle("hidden", state.ogdScholarships.length === 0);
    }
    if (els.ogdClearBtn) {
      els.ogdClearBtn.classList.toggle("hidden", state.ogdScholarships.length === 0);
    }
  }

  function renderActiveFilterChips() {
    const entries = getActiveFilterEntries();
    els.mobileFilterBadge.classList.toggle("hidden", entries.length === 0);

    if (entries.length === 0) {
      els.activeFiltersBar.classList.add("hidden");
      els.activeFiltersBar.innerHTML = "";
      return;
    }

    els.activeFiltersBar.classList.remove("hidden");
    els.activeFiltersBar.innerHTML =
      entries
        .map(
          (entry) => `
        <span class="active-chip">
          <span>${escapeHtml(entry.label)}</span>
          <button type="button" data-clear-key="${escapeHtml(entry.key)}" aria-label="Remove ${escapeHtml(entry.label)}">&times;</button>
        </span>`
        )
        .join("") +
      `<button type="button" id="inline-reset-btn" class="text-btn">Clear all</button>`;
  }

  function renderResultsHeader(visibleCount, totalCount) {
    const isShortlist = state.filters.viewMode === "shortlist";
    if (isShortlist) {
      els.resultsHeading.textContent = "My Shortlisted Scholarships";
      els.resultsCount.textContent = `Showing ${visibleCount} of ${state.shortlist.size} saved scholarship${state.shortlist.size === 1 ? "" : "s"}`;
    } else {
      els.resultsHeading.textContent = "Eligible Scholarships";
      els.resultsCount.textContent = `Showing ${visibleCount} of ${totalCount} available schemes`;
    }
  }

  function renderCards(items) {
    if (items.length === 0) {
      els.scholarshipGrid.innerHTML = "";
      els.scholarshipGrid.classList.add("hidden");
      els.emptyState.classList.remove("hidden");

      const isShortlistEmpty = state.filters.viewMode === "shortlist" && state.shortlist.size === 0;
      if (isShortlistEmpty) {
        els.emptyTitle.textContent = "Your shortlist is empty";
        els.emptyDescription.textContent =
          "Bookmark scholarships you qualify for so you can track required documents and deadlines in one place.";
        els.emptyCtaBtn.textContent = "Browse All Scholarships";
        els.emptyCtaBtn.dataset.action = "browse-all";
      } else {
        els.emptyTitle.textContent = "No matching scholarships found";
        els.emptyDescription.textContent =
          "Try adjusting your family income ceiling, academic percentage, category, or search keywords.";
        els.emptyCtaBtn.textContent = "Reset All Filters";
        els.emptyCtaBtn.dataset.action = "reset-filters";
      }
      return;
    }

    els.emptyState.classList.add("hidden");
    els.scholarshipGrid.classList.remove("hidden");

    els.scholarshipGrid.innerHTML = items
      .map((item) => {
        const isSaved = state.shortlist.has(item.id);
        const badgeClass = getProviderBadgeClass(item.providerType);
        const incomeLabel = item.maxIncome === null ? "No Income Cap" : `Income ≤ ${formatINR(item.maxIncome)}`;
        const marksLabel = item.minMarks > 0 ? `Min ${item.minMarks}%` : "No % Cutoff";
        const genderLabel = item.gender === "All" ? "All Genders" : `${item.gender} Only`;
        const stateLabel = formatStatesLabel(item.states);

        return `
          <article class="scholarship-card" data-id="${escapeHtml(item.id)}">
            <div class="card-top">
              <div class="card-badges-row">
                <span class="provider-badge ${badgeClass}">${escapeHtml(item.providerType)}</span>
                ${item.isCommunitySubmitted ? '<span class="provider-badge badge-community">Partner Listing</span>' : ""}
                ${item.isOgdApi ? '<span class="provider-badge badge-ogd">data.gov.in API</span>' : ""}
              </div>
              <button
                type="button"
                class="bookmark-btn ${isSaved ? "is-saved" : ""}"
                data-action="toggle-save"
                data-id="${escapeHtml(item.id)}"
                aria-pressed="${isSaved}"
                aria-label="${isSaved ? "Remove from shortlist" : "Save to shortlist"}"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                </svg>
                <span>${isSaved ? "Saved" : "Save"}</span>
              </button>
            </div>

            <h3 class="card-title">${escapeHtml(item.title)}</h3>
            <p class="card-provider">${escapeHtml(item.provider)}</p>

            <div class="card-award">
              <span class="award-amount">${escapeHtml(item.awardDisplay)}</span>
              <span class="award-window">${escapeHtml(item.window)}</span>
            </div>

            <div class="card-criteria">
              <span class="criteria-pill">${escapeHtml(item.levels.join(" / "))}</span>
              <span class="criteria-pill">${escapeHtml(stateLabel)}</span>
              <span class="criteria-pill">${escapeHtml(incomeLabel)}</span>
              <span class="criteria-pill">${escapeHtml(marksLabel)}</span>
              <span class="criteria-pill">${escapeHtml(genderLabel)}</span>
            </div>

            <p class="card-summary">${escapeHtml(item.summary)}</p>

            <div class="card-footer">
              <span class="docs-badge">${item.documents.length} docs required</span>
              <div class="card-actions">
                <button type="button" class="btn-primary" data-action="open-modal" data-id="${escapeHtml(item.id)}">
                  View Details
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join("");
  }

  // Modal Logic
  function openModal(scholarshipId) {
    const item = getAllScholarships().find((s) => s.id === scholarshipId);
    if (!item) return;

    state.openModalId = item.id;
    state.lastFocusedElement = document.activeElement;

    const badgeClass = getProviderBadgeClass(item.providerType);
    els.modalBadges.innerHTML = `
      <span class="provider-badge ${badgeClass}">${escapeHtml(item.providerType)}</span>
      <span class="criteria-pill">${escapeHtml(item.portalName)}</span>
      ${item.isCommunitySubmitted ? '<span class="provider-badge badge-community">Partner Listing</span>' : ""}
      ${item.isOgdApi ? '<span class="provider-badge badge-ogd">data.gov.in API</span>' : ""}
    `;

    els.modalTitle.textContent = item.title;
    els.modalProvider.textContent = item.provider;
    els.modalSummary.textContent = item.summary;

    els.modalHighlights.innerHTML = `
      <div class="highlight-box">
        <span class="highlight-label">Award / Benefit</span>
        <span class="highlight-value">${escapeHtml(item.awardDisplay)}</span>
      </div>
      <div class="highlight-box">
        <span class="highlight-label">Income Limit</span>
        <span class="highlight-value">${escapeHtml(formatINR(item.maxIncome))}</span>
      </div>
      <div class="highlight-box">
        <span class="highlight-label">Min Marks</span>
        <span class="highlight-value">${item.minMarks > 0 ? `${item.minMarks}%` : "No Cutoff"}</span>
      </div>
      <div class="highlight-box">
        <span class="highlight-label">Typical Window</span>
        <span class="highlight-value">${escapeHtml(item.window)}</span>
      </div>
    `;

    els.modalEligibility.innerHTML = `
      <div class="eligibility-item">
        <dt>Course Levels</dt>
        <dd>${escapeHtml(item.levels.join(", "))}</dd>
      </div>
      <div class="eligibility-item">
        <dt>Eligible Streams</dt>
        <dd>${escapeHtml(item.streams.join(", "))}</dd>
      </div>
      <div class="eligibility-item">
        <dt>Social Categories</dt>
        <dd>${escapeHtml(item.categories.join(", "))}</dd>
      </div>
      <div class="eligibility-item">
        <dt>Gender Eligibility</dt>
        <dd>${escapeHtml(item.gender === "All" ? "Open to All Genders" : `${item.gender} Students Only`)}</dd>
      </div>
      <div class="eligibility-item eligibility-item--full">
        <dt>State / Domicile</dt>
        <dd>${escapeHtml(Array.isArray(item.states) ? item.states.join(", ") : "All India")}</dd>
      </div>
    `;

    els.modalBenefits.innerHTML = `
      <p><strong>Financial Assistance:</strong> ${escapeHtml(item.benefitsDetail)}</p>
      <p><strong>Additional Conditions:</strong> ${escapeHtml(item.eligibilityNotes)}</p>
    `;

    const steps = Array.isArray(item.applicationSteps) ? item.applicationSteps : [];
    els.modalProcedure.innerHTML = steps
      .map((step) => `<li><span>${escapeHtml(step)}</span></li>`)
      .join("");

    renderModalChecklist(item);
    updateModalShortlistButton(item.id);
    if (els.modalDeleteBtn) {
      els.modalDeleteBtn.classList.toggle("hidden", !item.isCommunitySubmitted && !item.isOgdApi);
    }

    els.modalPortalLink.href = item.portalUrl;
    els.modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    els.modalCloseBtn.focus();
  }

  function updateChecklistProgress(item) {
    const checkedIndices = new Set(state.docChecks[item.id] || []);
    const total = item.documents.length;
    const readyCount = item.documents.filter((_, idx) => checkedIndices.has(idx)).length;
    const pct = total > 0 ? Math.round((readyCount / total) * 100) : 0;

    els.docsProgressLabel.textContent = `${readyCount} of ${total} ready`;
    els.docsProgressFill.style.width = `${pct}%`;
  }

  function renderModalChecklist(item) {
    const checkedIndices = new Set(state.docChecks[item.id] || []);
    updateChecklistProgress(item);

    els.modalDocsList.innerHTML = item.documents
      .map((doc, idx) => {
        const checked = checkedIndices.has(idx);
        return `
          <li class="doc-item ${checked ? "is-checked" : ""}">
            <label>
              <input type="checkbox" data-doc-index="${idx}" ${checked ? "checked" : ""} />
              <span>${escapeHtml(doc)}</span>
            </label>
          </li>
        `;
      })
      .join("");
  }

  function updateModalShortlistButton(id) {
    const isSaved = state.shortlist.has(id);
    els.modalShortlistBtn.classList.toggle("is-saved", isSaved);
    els.modalShortlistBtn.setAttribute("aria-pressed", String(isSaved));
    els.modalShortlistLabel.textContent = isSaved ? "Saved in Shortlist" : "Save to Shortlist";
  }

  function closeModal() {
    if (els.modal.classList.contains("hidden")) return;
    els.modal.classList.add("hidden");
    document.body.style.overflow = "";
    state.openModalId = null;
    if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === "function") {
      state.lastFocusedElement.focus();
    }
  }

  // Shortlist Actions
  function toggleShortlist(id) {
    const item = getAllScholarships().find((s) => s.id === id);
    if (!item) return;

    if (state.shortlist.has(id)) {
      state.shortlist.delete(id);
      showToast(`Removed "${item.title}" from shortlist`);
    } else {
      state.shortlist.add(id);
      showToast(`Saved "${item.title}" to shortlist`);
    }
    saveSet(STORAGE_KEYS.SHORTLIST, state.shortlist);

    if (state.openModalId === id) {
      updateModalShortlistButton(id);
    }
    render();
  }

  function clearShortlist() {
    if (state.shortlist.size === 0) return;
    state.shortlist.clear();
    saveSet(STORAGE_KEYS.SHORTLIST, state.shortlist);
    showToast("Shortlist cleared");
    render();
  }

  // Submit a Scholarship Modal
  function openSubmitModal() {
    if (!els.submitModal) return;
    state.lastFocusedElement = document.activeElement;
    if (els.submitFormError) {
      els.submitFormError.classList.add("hidden");
      els.submitFormError.textContent = "";
    }
    els.submitModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    const firstInput = document.getElementById("sub-title");
    if (firstInput) firstInput.focus();
  }

  function closeSubmitModal() {
    if (!els.submitModal || els.submitModal.classList.contains("hidden")) return;
    els.submitModal.classList.add("hidden");
    if (els.modal.classList.contains("hidden")) {
      document.body.style.overflow = "";
    }
    if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === "function") {
      state.lastFocusedElement.focus();
    }
  }

  function showSubmitError(message) {
    if (!els.submitFormError) return;
    els.submitFormError.textContent = message;
    els.submitFormError.classList.remove("hidden");
    els.submitFormError.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function parseLines(rawText, fallbackItems) {
    const items = String(rawText || "")
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    return items.length > 0 ? items : fallbackItems;
  }

  function buildSubmittedScholarship() {
    const title = document.getElementById("sub-title").value.trim();
    const provider = document.getElementById("sub-provider").value.trim();
    const providerType = document.getElementById("sub-provider-type").value;
    const awardDisplay = document.getElementById("sub-award-display").value.trim();
    const awardNumericRaw = Number(document.getElementById("sub-award-numeric").value);
    const windowStr = document.getElementById("sub-window").value.trim();
    const portalUrl = document.getElementById("sub-portal-url").value.trim();
    const summary = document.getElementById("sub-summary").value.trim();

    const levels = [...document.querySelectorAll('input[name="sub-levels"]:checked')].map((el) => el.value);
    const streams = [...document.querySelectorAll('input[name="sub-streams"]:checked')].map((el) => el.value);
    const categories = [...document.querySelectorAll('input[name="sub-categories"]:checked')].map((el) => el.value);

    const gender = document.getElementById("sub-gender").value;
    const incomeRaw = document.getElementById("sub-income").value;
    const marksRaw = Number(document.getElementById("sub-marks").value || 0);
    const selectedState = els.subStateSelect ? els.subStateSelect.value : "All India";
    const benefitsRaw = document.getElementById("sub-benefits").value.trim();
    const docsRaw = document.getElementById("sub-documents").value;
    const stepsRaw = document.getElementById("sub-steps").value;

    if (!title || !provider || !awardDisplay || !windowStr || !portalUrl || !summary) {
      showSubmitError("Please complete all required fields marked with *.");
      return null;
    }

    if (!/^https?:\/\//i.test(portalUrl)) {
      showSubmitError("Official Application URL must start with https:// or http://.");
      return null;
    }

    if (levels.length === 0 || streams.length === 0 || categories.length === 0) {
      showSubmitError("Please select at least one qualification level, course stream, and social category.");
      return null;
    }

    if (els.submitFormError) {
      els.submitFormError.classList.add("hidden");
    }

    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 36);

    return {
      id: `partner-${slug || "award"}-${Date.now()}`,
      title,
      provider,
      providerType,
      portalName: `${provider} Application Portal`,
      portalUrl,
      states: [selectedState || "All India"],
      levels,
      streams,
      categories,
      gender,
      maxIncome: incomeRaw === "" ? null : Number(incomeRaw),
      minMarks: Math.max(0, Math.min(100, marksRaw)),
      awardDisplay,
      awardAmountNumeric: Number.isFinite(awardNumericRaw) && awardNumericRaw > 0 ? awardNumericRaw : 10000,
      window: windowStr,
      summary,
      benefitsDetail: benefitsRaw || `${awardDisplay} awarded by ${provider} for eligible scholars.`,
      eligibilityNotes: `Open to ${levels.join("/")} students in ${streams.join(", ")} (${selectedState || "All India"}).`,
      documents: parseLines(docsRaw, [
        "College ID / Bonafide Certificate",
        "Previous Academic Marksheet",
        "Family Income Certificate / Proof",
        "Bank Passbook Copy & Government ID"
      ]),
      applicationSteps: parseLines(stepsRaw, [
        `Visit the official ${provider} portal using the link below.`,
        "Fill in student academic, personal, and financial details.",
        "Upload the required verification documents.",
        `Submit your application within the window (${windowStr}).`
      ]),
      tags: ["partner", "community", providerType.toLowerCase(), ...levels.map((l) => l.toLowerCase())],
      isCommunitySubmitted: true
    };
  }

  function deleteCustomScholarship(id) {
    const customTarget = state.customScholarships.find((s) => s.id === id);
    const ogdTarget = state.ogdScholarships.find((s) => s.id === id);
    const target = customTarget || ogdTarget;
    if (!target) return;

    if (customTarget) {
      state.customScholarships = state.customScholarships.filter((s) => s.id !== id);
      saveArray(STORAGE_KEYS.CUSTOM_SCHOLARSHIPS, state.customScholarships);
    }
    if (ogdTarget) {
      state.ogdScholarships = state.ogdScholarships.filter((s) => s.id !== id);
      saveArray(STORAGE_KEYS.OGD_SCHOLARSHIPS, state.ogdScholarships);
    }

    if (state.shortlist.has(id)) {
      state.shortlist.delete(id);
      saveSet(STORAGE_KEYS.SHORTLIST, state.shortlist);
    }

    closeModal();
    render();
    showToast(`Removed "${target.title}"`);
  }

  // Open Government Data (data.gov.in) API Modal
  function openApiModal() {
    if (!els.apiModal) return;
    state.lastFocusedElement = document.activeElement;
    if (els.ogdErrorBanner) {
      els.ogdErrorBanner.classList.add("hidden");
      els.ogdErrorBanner.innerHTML = "";
    }
    const savedConfig = loadJsonObject(STORAGE_KEYS.OGD_CONFIG);
    if (savedConfig.apiKey && els.ogdApiKey && !els.ogdApiKey.value) {
      els.ogdApiKey.value = savedConfig.apiKey;
    }
    if (savedConfig.resourceId && els.ogdResourceId && !els.ogdResourceId.value) {
      els.ogdResourceId.value = savedConfig.resourceId;
    }
    if (savedConfig.apiKey && els.ogdRememberKey) {
      els.ogdRememberKey.checked = true;
    }
    els.apiModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
    if (els.ogdApiKey) els.ogdApiKey.focus();
  }

  function closeApiModal() {
    if (!els.apiModal || els.apiModal.classList.contains("hidden")) return;
    els.apiModal.classList.add("hidden");
    if (els.modal.classList.contains("hidden") && (!els.submitModal || els.submitModal.classList.contains("hidden"))) {
      document.body.style.overflow = "";
    }
    if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === "function") {
      state.lastFocusedElement.focus();
    }
  }

  function extractOgdResourceId(rawValue) {
    const trimmed = String(rawValue || "").trim();
    const match = trimmed.match(/\/resource\/([^/?#]+)/i);
    return match ? match[1] : trimmed;
  }

  function showOgdError(htmlMessage) {
    if (!els.ogdErrorBanner) return;
    els.ogdErrorBanner.innerHTML = htmlMessage;
    els.ogdErrorBanner.classList.remove("hidden");
  }

  function filterOgdRecords(records, keyword) {
    const q = String(keyword || "").trim().toLowerCase();
    if (!q) return records;
    return records.filter((row) =>
      Object.values(row || {}).some((val) => String(val ?? "").toLowerCase().includes(q))
    );
  }

  function renderOgdPreview(payload, keyword) {
    if (!payload || !Array.isArray(payload.records)) {
      showOgdError("The response did not include a valid <code>records</code> array.");
      return;
    }

    const filteredRecords = filterOgdRecords(payload.records, keyword);
    state.ogdPreviewPayload = {
      title: payload.title || "data.gov.in Dataset",
      desc: payload.desc || "",
      updatedDate: payload.updated_date || "",
      total: payload.total ?? payload.records.length,
      resourceId: payload.index_name || extractOgdResourceId(els.ogdResourceId ? els.ogdResourceId.value : ""),
      fields: Array.isArray(payload.fields) ? payload.fields : [],
      records: filteredRecords
    };

    if (els.ogdDatasetTitle) {
      els.ogdDatasetTitle.textContent = state.ogdPreviewPayload.title;
    }
    if (els.ogdDatasetStats) {
      const updated = state.ogdPreviewPayload.updatedDate ? ` • Updated ${state.ogdPreviewPayload.updatedDate}` : "";
      els.ogdDatasetStats.textContent = `Showing ${filteredRecords.length} fetched record(s) (Total on data.gov.in: ${state.ogdPreviewPayload.total})${updated}`;
    }

    if (els.ogdTableScroll) {
      if (filteredRecords.length === 0) {
        els.ogdTableScroll.innerHTML = '<p class="field-help" style="padding:12px;">No records matched your keyword filter.</p>';
      } else {
        const columns = Object.keys(filteredRecords[0]).slice(0, 6);
        els.ogdTableScroll.innerHTML = `
          <table class="ogd-table">
            <thead>
              <tr>${columns.map((col) => `<th>${escapeHtml(col)}</th>`).join("")}</tr>
            </thead>
            <tbody>
              ${filteredRecords
                .slice(0, 25)
                .map(
                  (row) =>
                    `<tr>${columns.map((col) => `<td>${escapeHtml(row[col] ?? "—")}</td>`).join("")}</tr>`
                )
                .join("")}
            </tbody>
          </table>
        `;
      }
    }

    if (els.ogdImportBtn) {
      els.ogdImportBtn.disabled = filteredRecords.length === 0;
    }
    if (els.ogdPreviewWrap) {
      els.ogdPreviewWrap.classList.remove("hidden");
    }
  }

  function pickRecordField(record, candidates) {
    const entries = Object.entries(record || {});
    for (const candidate of candidates) {
      const found = entries.find(([k]) => k.toLowerCase() === candidate.toLowerCase());
      if (found && found[1] !== null && found[1] !== undefined && String(found[1]).trim() !== "") {
        return String(found[1]).trim();
      }
    }
    for (const candidate of candidates) {
      const found = entries.find(([k]) => k.toLowerCase().includes(candidate.toLowerCase()));
      if (found && found[1] !== null && found[1] !== undefined && String(found[1]).trim() !== "") {
        return String(found[1]).trim();
      }
    }
    return "";
  }

  function mapOgdRecordToScholarship(record, meta, idx) {
    const schemeTitle =
      pickRecordField(record, ["scheme_name", "scholarship_name", "scheme", "name", "title", "program"]) ||
      `${meta.title} — Entry #${idx + 1}`;
    const stateName = pickRecordField(record, ["state_ut", "state_name", "state", "ut"]);
    const ministry = pickRecordField(record, ["ministry", "department", "nodal_agency", "provider", "agency"]);
    const amountRaw = pickRecordField(record, ["amount", "scholarship_amount", "award", "benefit", "assistance"]);
    const summaryRaw = pickRecordField(record, ["description", "desc", "details", "objective", "remarks"]);
    const urlRaw = pickRecordField(record, ["url", "portal_url", "website", "link"]);

    const numericDigits = Number(String(amountRaw || "").replace(/[^0-9]/g, ""));
    const kvPairs = Object.entries(record || {})
      .filter(([, val]) => val !== null && val !== undefined && String(val).trim() !== "")
      .map(([k, val]) => `${k}: ${val}`);

    const providerLabel = ministry || (stateName ? `Govt. of ${stateName}` : "Open Government Data (data.gov.in)");
    const providerType = stateName ? "State Portal" : "Central Govt";
    const portalUrl = /^https?:\/\//i.test(urlRaw)
      ? urlRaw
      : `https://data.gov.in/search?title=${encodeURIComponent(schemeTitle)}`;

    return {
      id: `ogd-${meta.resourceId || "dataset"}-${idx}-${Date.now()}`,
      title: schemeTitle,
      provider: providerLabel,
      providerType,
      portalName: "data.gov.in OGD API",
      portalUrl,
      states: stateName ? [stateName] : ["All India"],
      levels: ["Diploma", "UG", "PG", "PhD"],
      streams: ["General / Any Stream", "Engineering & Tech", "Medical & Allied", "Science", "Arts / Commerce / Humanities", "Management / Law"],
      categories: ["General", "OBC", "SC", "ST", "EWS", "Minority", "PwD"],
      gender: "All",
      maxIncome: null,
      minMarks: 0,
      awardDisplay: amountRaw || "See Official Record Details",
      awardAmountNumeric: Number.isFinite(numericDigits) && numericDigits > 0 ? numericDigits : 25000,
      window: meta.updatedDate ? `Dataset Updated ${meta.updatedDate.slice(0, 10)}` : "Live data.gov.in Record",
      summary: summaryRaw || kvPairs.slice(0, 3).join(" • ") || meta.title,
      benefitsDetail: kvPairs.join(" | ") || meta.desc || "Fetched live from Open Government Data Platform India (data.gov.in).",
      eligibilityNotes: `Imported from data.gov.in resource (${meta.resourceId || "OGD"}). Verify scheme-specific eligibility on the official ministry/state portal.`,
      documents: [
        "Aadhaar Card & Bank Passbook",
        "Bonafide Student Certificate",
        "Previous Academic Marksheet",
        "Category / Income Certificate (if applicable)"
      ],
      applicationSteps: [
        `Review the fetched data.gov.in record attributes above (Resource: ${meta.resourceId || "OGD"}).`,
        "Visit the official dataset or National Scholarship Portal link below to verify active dates.",
        "Prepare your Aadhaar, bonafide, and category/income documents before applying."
      ],
      tags: ["data.gov.in", "ogd", "api", stateName || "india", ...kvPairs.slice(0, 3)].map((t) => String(t).toLowerCase()),
      isOgdApi: true
    };
  }

  async function fetchOgdDataset() {
    if (!els.ogdApiKey || !els.ogdResourceId) return;
    const apiKey = els.ogdApiKey.value.trim();
    const resourceId = extractOgdResourceId(els.ogdResourceId.value);
    const limit = els.ogdLimit ? els.ogdLimit.value : "25";
    const keyword = els.ogdKeyword ? els.ogdKeyword.value : "";

    if (!apiKey || !resourceId) {
      showOgdError("Please enter both your free <strong>data.gov.in API key</strong> and a <strong>Resource ID</strong>.");
      return;
    }

    if (els.ogdRememberKey && els.ogdRememberKey.checked) {
      saveObject(STORAGE_KEYS.OGD_CONFIG, { apiKey, resourceId });
    } else {
      try {
        localStorage.removeItem(STORAGE_KEYS.OGD_CONFIG);
      } catch {
        // Ignore storage errors
      }
    }

    if (els.ogdErrorBanner) {
      els.ogdErrorBanner.classList.add("hidden");
    }

    const endpoint = `https://api.data.gov.in/resource/${encodeURIComponent(resourceId)}?api-key=${encodeURIComponent(apiKey)}&format=json&limit=${encodeURIComponent(limit)}`;
    if (els.ogdDirectUrlWrap) {
      els.ogdDirectUrlWrap.innerHTML = `Direct endpoint: <a href="${escapeHtml(endpoint)}" target="_blank" rel="noopener noreferrer">${escapeHtml(endpoint)}</a>`;
      els.ogdDirectUrlWrap.classList.remove("hidden");
    }

    if (els.ogdFetchBtn) {
      els.ogdFetchBtn.disabled = true;
      els.ogdFetchBtn.textContent = "Fetching...";
    }

    try {
      const response = await fetch(endpoint);
      const data = await response.json();
      if (!response.ok || data.status === "error") {
        const msg = data.message || data.error || `HTTP ${response.status}`;
        showOgdError(`data.gov.in API error: ${escapeHtml(msg)}`);
        return;
      }
      renderOgdPreview(data, keyword);
    } catch {
      showOgdError(
        `Could not reach <code>api.data.gov.in</code> directly from the browser (CORS or network restriction). Open <a href="${escapeHtml(endpoint)}" target="_blank" rel="noopener noreferrer">this API link</a> in a new tab and paste the JSON response below.`
      );
    } finally {
      if (els.ogdFetchBtn) {
        els.ogdFetchBtn.disabled = false;
        els.ogdFetchBtn.textContent = "Fetch Live Data";
      }
    }
  }

  function importOgdPreviewIntoCatalog() {
    if (!state.ogdPreviewPayload || !Array.isArray(state.ogdPreviewPayload.records) || state.ogdPreviewPayload.records.length === 0) {
      return;
    }

    const mapped = state.ogdPreviewPayload.records.map((rec, idx) =>
      mapOgdRecordToScholarship(rec, state.ogdPreviewPayload, idx)
    );
    state.ogdScholarships = [...mapped, ...state.ogdScholarships];
    saveArray(STORAGE_KEYS.OGD_SCHOLARSHIPS, state.ogdScholarships);

    closeApiModal();
    resetFilters(false);
    showToast(`Imported ${mapped.length} record${mapped.length === 1 ? "" : "s"} from data.gov.in!`);
  }

  function clearOgdRecords() {
    if (state.ogdScholarships.length === 0) return;
    const removedIds = new Set(state.ogdScholarships.map((s) => s.id));
    state.ogdScholarships = [];
    saveArray(STORAGE_KEYS.OGD_SCHOLARSHIPS, []);

    let shortlistChanged = false;
    removedIds.forEach((id) => {
      if (state.shortlist.delete(id)) shortlistChanged = true;
    });
    if (shortlistChanged) saveSet(STORAGE_KEYS.SHORTLIST, state.shortlist);

    render();
    showToast("Cleared imported data.gov.in records");
  }

  // Filter Actions
  function resetFilters(keepViewMode = true) {
    const currentView = keepViewMode ? state.filters.viewMode : "all";
    state.filters = { ...DEFAULT_FILTERS, viewMode: currentView };
    render();
  }

  function applyPreset(presetName) {
    if (state.filters.activePreset === presetName) {
      resetFilters(true);
      return;
    }

    state.filters = { ...DEFAULT_FILTERS, viewMode: state.filters.viewMode, activePreset: presetName };
    switch (presetName) {
      case "girl":
        state.filters.gender = "Female";
        break;
      case "engineering":
        state.filters.stream = "Engineering & Tech";
        break;
      case "low-income":
        state.filters.income = "250000";
        break;
      case "sc-st-obc":
        state.filters.search = "Post Matric";
        break;
      case "private":
        state.filters.provider = "Private / CSR";
        break;
    }
    render();
  }

  function openMobileFilters() {
    els.filterSidebar.classList.add("is-open");
    els.filterBackdrop.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeMobileFilters() {
    els.filterSidebar.classList.remove("is-open");
    els.filterBackdrop.classList.add("hidden");
    if (els.modal.classList.contains("hidden")) {
      document.body.style.overflow = "";
    }
  }

  // Event Listeners
  function bindEvents() {
    els.navAllBtn.addEventListener("click", () => {
      state.filters.viewMode = "all";
      render();
    });

    els.navShortlistBtn.addEventListener("click", () => {
      state.filters.viewMode = "shortlist";
      render();
    });

    els.keywordSearch.addEventListener("input", (e) => {
      state.filters.search = e.target.value;
      state.filters.activePreset = null;
      render();
    });

    els.clearSearchBtn.addEventListener("click", () => {
      state.filters.search = "";
      state.filters.activePreset = null;
      render();
      els.keywordSearch.focus();
    });

    els.presetChips.forEach((chip) => {
      chip.addEventListener("click", () => applyPreset(chip.dataset.preset));
    });

    els.filterKeyControls.forEach((control) => {
      const key = control.dataset.filterKey;
      if (!key) return;

      if (key === "marks") {
        control.addEventListener("input", (e) => {
          const raw = e.target.value;
          if (raw === "") {
            state.filters.marks = "";
          } else {
            const clamped = Math.max(0, Math.min(100, Number(raw)));
            state.filters.marks = clamped > 0 ? String(clamped) : "";
          }
          state.filters.activePreset = null;
          render();
        });
        return;
      }

      control.addEventListener("change", (e) => {
        state.filters[key] = e.target.value;
        state.filters.activePreset = null;
        render();
      });
    });

    els.filterMarksRange.addEventListener("input", (e) => {
      const val = Number(e.target.value);
      state.filters.marks = val > 0 ? String(val) : "";
      state.filters.activePreset = null;
      render();
    });

    if (els.finderResetBtn) {
      els.finderResetBtn.addEventListener("click", () => {
        resetFilters(true);
        showToast("Personal details cleared");
      });
    }

    if (els.finderForm) {
      els.finderForm.addEventListener("submit", (e) => {
        e.preventDefault();
        state.filters.viewMode = "all";
        render();
        if (els.resultsSection) {
          els.resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });
        }
        const count = els.counterMatching ? els.counterMatching.textContent : "0";
        showToast(`Found ${count} matching scholarship${count === "1" ? "" : "s"}`);
      });
    }

    els.counterViewButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        state.filters.viewMode = btn.dataset.counterView;
        render();
      });
    });

    els.sortSelect.addEventListener("change", (e) => {
      state.filters.sortBy = e.target.value;
      render();
    });

    els.resetFiltersBtn.addEventListener("click", () => {
      resetFilters(true);
      showToast("All filters reset");
    });

    els.clearShortlistBtn.addEventListener("click", clearShortlist);

    els.emptyCtaBtn.addEventListener("click", () => {
      if (els.emptyCtaBtn.dataset.action === "browse-all") {
        state.filters.viewMode = "all";
        render();
      } else {
        resetFilters(true);
      }
    });

    els.activeFiltersBar.addEventListener("click", (e) => {
      const clearBtn = e.target.closest("button[data-clear-key]");
      if (clearBtn) {
        const key = clearBtn.dataset.clearKey;
        state.filters[key] = DEFAULT_FILTERS[key];
        state.filters.activePreset = null;
        render();
        return;
      }
      if (e.target.id === "inline-reset-btn") {
        resetFilters(true);
      }
    });

    els.scholarshipGrid.addEventListener("click", (e) => {
      const actionBtn = e.target.closest("button[data-action]");
      if (actionBtn) {
        const { action, id } = actionBtn.dataset;
        if (action === "toggle-save") {
          toggleShortlist(id);
          return;
        }
        if (action === "open-modal") {
          openModal(id);
          return;
        }
      }

      const card = e.target.closest(".scholarship-card[data-id]");
      if (card) {
        openModal(card.dataset.id);
      }
    });

    // Modal Events
    els.modalCloseBtn.addEventListener("click", closeModal);
    els.modal.addEventListener("click", (e) => {
      if (e.target === els.modal) closeModal();
    });

    els.modalShortlistBtn.addEventListener("click", () => {
      if (state.openModalId) toggleShortlist(state.openModalId);
    });

    if (els.modalDeleteBtn) {
      els.modalDeleteBtn.addEventListener("click", () => {
        if (state.openModalId) deleteCustomScholarship(state.openModalId);
      });
    }

    els.modalDocsList.addEventListener("change", (e) => {
      const checkbox = e.target.closest('input[type="checkbox"][data-doc-index]');
      if (!checkbox || !state.openModalId) return;

      const idx = Number(checkbox.dataset.docIndex);
      const item = getAllScholarships().find((s) => s.id === state.openModalId);
      if (!item) return;

      const existing = new Set(state.docChecks[item.id] || []);
      if (checkbox.checked) {
        existing.add(idx);
      } else {
        existing.delete(idx);
      }
      state.docChecks[item.id] = [...existing];
      saveObject(STORAGE_KEYS.DOC_CHECKS, state.docChecks);
      const docItem = checkbox.closest(".doc-item");
      if (docItem) {
        docItem.classList.toggle("is-checked", checkbox.checked);
      }
      updateChecklistProgress(item);
    });

    // Submit a Scholarship Modal Events
    if (els.openSubmitModalBtn) {
      els.openSubmitModalBtn.addEventListener("click", openSubmitModal);
    }
    if (els.submitModalCloseBtn) {
      els.submitModalCloseBtn.addEventListener("click", closeSubmitModal);
    }
    if (els.submitCancelBtn) {
      els.submitCancelBtn.addEventListener("click", closeSubmitModal);
    }
    if (els.submitModal) {
      els.submitModal.addEventListener("click", (e) => {
        if (e.target === els.submitModal) closeSubmitModal();
      });
    }
    if (els.submitForm) {
      els.submitForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const record = buildSubmittedScholarship();
        if (!record) return;

        state.customScholarships.unshift(record);
        saveArray(STORAGE_KEYS.CUSTOM_SCHOLARSHIPS, state.customScholarships);
        els.submitForm.reset();
        resetFilters(false);
        closeSubmitModal();
        showToast(`Published "${record.title}"!`);
      });
    }
    if (els.submitCopyJsonBtn) {
      els.submitCopyJsonBtn.addEventListener("click", async () => {
        const record = buildSubmittedScholarship();
        if (!record) return;
        const json = JSON.stringify(record, null, 2);
        try {
          await navigator.clipboard.writeText(json);
          showToast("Scholarship JSON copied to clipboard");
        } catch {
          showToast("Clipboard unavailable — please publish directly");
        }
      });
    }

    // Open Government Data (data.gov.in) API Modal Events
    if (els.openApiModalBtn) {
      els.openApiModalBtn.addEventListener("click", openApiModal);
    }
    if (els.apiModalCloseBtn) {
      els.apiModalCloseBtn.addEventListener("click", closeApiModal);
    }
    if (els.ogdCloseFooterBtn) {
      els.ogdCloseFooterBtn.addEventListener("click", closeApiModal);
    }
    if (els.apiModal) {
      els.apiModal.addEventListener("click", (e) => {
        if (e.target === els.apiModal) closeApiModal();
      });
    }
    if (els.ogdApiForm) {
      els.ogdApiForm.addEventListener("submit", (e) => {
        e.preventDefault();
        fetchOgdDataset();
      });
    }
    if (els.ogdImportBtn) {
      els.ogdImportBtn.addEventListener("click", importOgdPreviewIntoCatalog);
    }
    if (els.ogdClearBtn) {
      els.ogdClearBtn.addEventListener("click", clearOgdRecords);
    }
    if (els.ogdParseJsonBtn) {
      els.ogdParseJsonBtn.addEventListener("click", () => {
        const raw = els.ogdManualJson ? els.ogdManualJson.value.trim() : "";
        if (!raw) {
          showOgdError("Please paste the JSON response from data.gov.in first.");
          return;
        }
        try {
          const parsed = JSON.parse(raw);
          if (els.ogdErrorBanner) els.ogdErrorBanner.classList.add("hidden");
          renderOgdPreview(parsed, els.ogdKeyword ? els.ogdKeyword.value : "");
        } catch {
          showOgdError("Invalid JSON — please copy the complete JSON response from data.gov.in.");
        }
      });
    }

    // Mobile Drawer Events
    els.openFiltersBtn.addEventListener("click", openMobileFilters);
    els.closeFiltersBtn.addEventListener("click", closeMobileFilters);
    els.filterBackdrop.addEventListener("click", closeMobileFilters);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (els.apiModal && !els.apiModal.classList.contains("hidden")) {
          closeApiModal();
        } else if (els.submitModal && !els.submitModal.classList.contains("hidden")) {
          closeSubmitModal();
        } else if (!els.modal.classList.contains("hidden")) {
          closeModal();
        } else if (els.filterSidebar.classList.contains("is-open")) {
          closeMobileFilters();
        }
      }
    });
  }

  // Initialize
  if (els.finderState && els.filterState) {
    els.finderState.innerHTML = els.filterState.innerHTML;
  }
  if (els.subStateSelect && els.filterState) {
    els.subStateSelect.innerHTML = els.filterState.innerHTML;
    const allOpt = els.subStateSelect.querySelector('option[value="all"]');
    if (allOpt) {
      allOpt.value = "All India";
      allOpt.textContent = "All India (Any State)";
    }
  }
  bindEvents();
  render();
})();
