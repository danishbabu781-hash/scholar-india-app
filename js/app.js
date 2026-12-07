(function () {
  "use strict";

  const STORAGE_KEYS = {
    SHORTLIST: "scholarindia_shortlist_v1",
    DOC_CHECKS: "scholarindia_doc_checks_v1",
    CUSTOM_SCHOLARSHIPS: "scholarindia_custom_scholarships_v1",
    ADMIN_TOKEN: "scholarindia_admin_token_v1",
    ADMIN_USER: "scholarindia_admin_user_v1",
    ADMIN_ROLE: "scholarindia_admin_role_v1",
    GH_TOKEN: "scholarindia_gh_write_token_v1"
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

  const GITHUB_REPO_SLUG = "danishbabu781-hash/scholar-india-app";

  const state = {
    filters: { ...DEFAULT_FILTERS },
    backendMode: "local",
    dbScholarships: null,
    githubDbScholarships: [],
    customScholarships: loadJsonArray(STORAGE_KEYS.CUSTOM_SCHOLARSHIPS),
    ogdScholarships: [],
    shortlist: loadJsonSet(STORAGE_KEYS.SHORTLIST),
    docChecks: loadJsonObject(STORAGE_KEYS.DOC_CHECKS),
    adminToken: loadSessionString(STORAGE_KEYS.ADMIN_TOKEN),
    adminUser: loadSessionString(STORAGE_KEYS.ADMIN_USER),
    adminRole: loadSessionString(STORAGE_KEYS.ADMIN_ROLE),
    ghToken: loadSessionString(STORAGE_KEYS.GH_TOKEN),
    adminUsers: [],
    pendingSubmissions: [],
    publishedCommunity: [],
    pendingCount: 0,
    openModalId: null,
    lastFocusedElement: null
  };

  function getAllScholarships() {
    if (state.backendMode === "mysql" && Array.isArray(state.dbScholarships)) {
      const dbIds = new Set(state.dbScholarships.map((s) => s.id));
      const extraGithub = state.githubDbScholarships.filter((s) => !dbIds.has(s.id));
      const extraOgd = state.ogdScholarships.filter((s) => !dbIds.has(s.id));
      return [...state.dbScholarships, ...extraGithub, ...extraOgd];
    }
    const baseIds = new Set(BASE_SCHOLARSHIPS.map((s) => s.id));
    const uniqueGithub = state.githubDbScholarships.filter((s) => !baseIds.has(s.id));
    return [...state.customScholarships, ...uniqueGithub, ...state.ogdScholarships, ...BASE_SCHOLARSHIPS];
  }

  // DOM References
  const els = {
    navAllBtn: document.getElementById("nav-all-btn"),
    navShortlistBtn: document.getElementById("nav-shortlist-btn"),
    openAdminModalBtn: document.getElementById("open-admin-modal-btn"),
    openSubmitModalBtn: document.getElementById("open-submit-modal-btn"),
    navAllCount: document.getElementById("nav-all-count"),
    navShortlistCount: document.getElementById("nav-shortlist-count"),
    navPendingCount: document.getElementById("nav-pending-count"),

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
    submitCancelBtn: document.getElementById("submit-cancel-btn"),
    submitGithubBtn: document.getElementById("submit-github-btn"),
    subStateSelect: document.getElementById("sub-state"),
    storageModeStatus: document.getElementById("storage-mode-status"),

    adminModal: document.getElementById("admin-modal"),
    adminModalCloseBtn: document.getElementById("admin-modal-close-btn"),
    adminLoginForm: document.getElementById("admin-login-form"),
    adminIdInput: document.getElementById("admin-id-input"),
    adminPasswordInput: document.getElementById("admin-password-input"),
    adminLoginBtn: document.getElementById("admin-login-btn"),
    adminLoginError: document.getElementById("admin-login-error"),
    adminCancelBtn: document.getElementById("admin-cancel-btn"),
    adminDashboardView: document.getElementById("admin-dashboard-view"),
    adminUsername: document.getElementById("admin-username"),
    adminRoleBadge: document.getElementById("admin-role-badge"),
    adminGhTokenBar: document.getElementById("admin-gh-token-bar"),
    adminGhStatus: document.getElementById("admin-gh-status"),
    adminGhTokenInput: document.getElementById("admin-gh-token-input"),
    adminGhConnectBtn: document.getElementById("admin-gh-connect-btn"),
    adminRefreshBtn: document.getElementById("admin-refresh-btn"),
    adminLogoutBtn: document.getElementById("admin-logout-btn"),
    adminActionError: document.getElementById("admin-action-error"),
    adminPendingCount: document.getElementById("admin-pending-count"),
    adminPendingList: document.getElementById("admin-pending-list"),
    adminPublishedCount: document.getElementById("admin-published-count"),
    adminPublishedList: document.getElementById("admin-published-list"),
    adminManageSection: document.getElementById("admin-manage-section"),
    adminUsersCount: document.getElementById("admin-users-count"),
    addAdminForm: document.getElementById("add-admin-form"),
    newAdminIdInput: document.getElementById("new-admin-id"),
    newAdminPasswordInput: document.getElementById("new-admin-password"),
    addAdminBtn: document.getElementById("add-admin-btn"),
    adminUsersList: document.getElementById("admin-users-list"),
    adminFooterNote: document.getElementById("admin-footer-note"),
    adminCloseFooterBtn: document.getElementById("admin-close-footer-btn"),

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

  function loadSessionString(key) {
    try {
      return sessionStorage.getItem(key) || "";
    } catch {
      return "";
    }
  }

  function saveSessionString(key, value) {
    try {
      if (value) {
        sessionStorage.setItem(key, value);
      } else {
        sessionStorage.removeItem(key);
      }
    } catch {
      // Ignore storage errors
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
    if (els.navPendingCount) {
      els.navPendingCount.textContent = String(state.pendingCount);
      els.navPendingCount.classList.toggle("hidden", state.pendingCount === 0);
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
      const canDeleteLocal =
        item.isCommunitySubmitted && !String(item.id).startsWith("gh-");
      els.modalDeleteBtn.classList.toggle("hidden", !canDeleteLocal);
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
  async function apiRequest(path, options = {}) {
    const response = await fetch(path, {
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
      ...options
    });
    if (!response.ok) {
      throw new Error(`API HTTP ${response.status}`);
    }
    return response.json();
  }

  function updateStorageStatusLabel() {
    if (!els.storageModeStatus) return;
    if (state.backendMode === "mysql") {
      els.storageModeStatus.innerHTML =
        'Connected to <strong>MySQL Database</strong> (scholarships, submissions &amp; shortlists persisted in MySQL).';
    }
  }

  async function initMysqlBackend() {
    if (window.location.protocol === "file:") return;
    try {
      const data = await apiRequest("/api/bootstrap");
      if (data && data.backend === "mysql" && Array.isArray(data.scholarships)) {
        state.backendMode = "mysql";
        state.dbScholarships = data.scholarships;
        state.shortlist = new Set(Array.isArray(data.shortlist) ? data.shortlist : []);
        state.docChecks = data.docChecks && typeof data.docChecks === "object" ? data.docChecks : {};
        state.pendingCount = Number(data.pendingCount || 0);
        updateStorageStatusLabel();
        render();
      }
    } catch {
      // Static mode (GitHub Pages / file://): keep local data + localStorage fallback
    }
  }

  async function toggleShortlist(id) {
    const item = getAllScholarships().find((s) => s.id === id);
    if (!item) return;

    const removing = state.shortlist.has(id);
    if (removing) {
      state.shortlist.delete(id);
      showToast(`Removed "${item.title}" from shortlist`);
    } else {
      state.shortlist.add(id);
      showToast(`Saved "${item.title}" to shortlist`);
    }

    if (state.backendMode === "mysql") {
      try {
        if (removing) {
          await apiRequest(`/api/shortlist/${encodeURIComponent(id)}`, { method: "DELETE" });
        } else {
          await apiRequest("/api/shortlist", { method: "POST", body: JSON.stringify({ id }) });
        }
      } catch {
        showToast("Could not sync shortlist with MySQL");
      }
    } else {
      saveSet(STORAGE_KEYS.SHORTLIST, state.shortlist);
    }

    if (state.openModalId === id) {
      updateModalShortlistButton(id);
    }
    render();
  }

  async function clearShortlist() {
    if (state.shortlist.size === 0) return;
    state.shortlist.clear();
    if (state.backendMode === "mysql") {
      try {
        await apiRequest("/api/shortlist", { method: "DELETE" });
      } catch {
        showToast("Could not clear shortlist in MySQL");
      }
    } else {
      saveSet(STORAGE_KEYS.SHORTLIST, state.shortlist);
    }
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

  async function deleteCustomScholarship(id) {
    const target = getAllScholarships().find((s) => s.id === id && s.isCommunitySubmitted);
    if (!target) return;

    if (state.backendMode === "mysql" && Array.isArray(state.dbScholarships)) {
      try {
        await apiRequest(`/api/scholarships/${encodeURIComponent(id)}`, { method: "DELETE" });
        state.dbScholarships = state.dbScholarships.filter((s) => s.id !== id);
      } catch {
        showToast("Could not delete listing from MySQL");
        return;
      }
    } else {
      state.customScholarships = state.customScholarships.filter((s) => s.id !== id);
      saveArray(STORAGE_KEYS.CUSTOM_SCHOLARSHIPS, state.customScholarships);
    }

    if (state.shortlist.has(id)) {
      state.shortlist.delete(id);
      if (state.backendMode !== "mysql") {
        saveSet(STORAGE_KEYS.SHORTLIST, state.shortlist);
      }
    }

    closeModal();
    render();
    showToast(`Removed "${target.title}"`);
  }

  // Silently load GitHub JSON database (data/scholarships-db.json) & synced OGD records
  async function loadRemoteJsonList(path) {
    if (window.location.protocol === "file:") return [];
    try {
      const response = await fetch(path, { cache: "no-store" });
      if (!response.ok) return [];
      const records = await response.json();
      if (!Array.isArray(records)) return [];
      return records.filter(
        (item) => item && typeof item === "object" && typeof item.id === "string" && typeof item.title === "string"
      );
    } catch {
      return [];
    }
  }

  async function loadGitHubDatabases() {
    const [githubRecords, ogdRecords] = await Promise.all([
      loadRemoteJsonList("data/scholarships-db.json"),
      loadRemoteJsonList("data/ogd-scholarships.json")
    ]);
    let changed = false;
    if (githubRecords.length > 0) {
      state.githubDbScholarships = githubRecords;
      changed = true;
    }
    if (ogdRecords.length > 0) {
      const existingIds = new Set(BASE_SCHOLARSHIPS.map((s) => s.id));
      state.ogdScholarships = ogdRecords.filter((item) => !existingIds.has(item.id));
      if (state.ogdScholarships.length > 0) changed = true;
    }
    if (changed) {
      render();
    }
  }

  // Dual-Mode Admin Auth, Review Queue & Admin Account Management
  function encodeBase64Utf8(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    bytes.forEach((b) => {
      binary += String.fromCharCode(b);
    });
    return btoa(binary);
  }

  function decodeBase64Utf8(b64) {
    const binary = atob(String(b64 || "").replace(/\s/g, ""));
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }

  async function sha256Hex(text) {
    const data = new TextEncoder().encode(text);
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    return [...new Uint8Array(hashBuffer)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  async function hashSaltedSha256(password) {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    const salt = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
    const digest = await sha256Hex(`${salt}:${password}`);
    return `sha256$${salt}$${digest}`;
  }

  async function verifySaltedSha256(password, storedHash) {
    const parts = String(storedHash || "").split("$");
    if (parts.length !== 3 || parts[0] !== "sha256") return false;
    const [, salt, expectedHex] = parts;
    const actualHex = await sha256Hex(`${salt}:${password}`);
    return actualHex === expectedHex;
  }

  async function githubApi(path, options = {}, tokenOverride = null) {
    const token = tokenOverride ?? state.ghToken;
    const headers = {
      Accept: "application/vnd.github+json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    };
    const response = await fetch(`https://api.github.com${path}`, { ...options, headers });
    const text = await response.text();
    let payload = null;
    try {
      payload = text ? JSON.parse(text) : null;
    } catch {
      payload = null;
    }
    if (!response.ok) {
      const msg = (payload && payload.message) || `GitHub API HTTP ${response.status}`;
      throw new Error(msg);
    }
    return payload;
  }

  function extractSubmissionJson(issueBody) {
    const body = String(issueBody || "");
    const markerMatch = body.match(
      /<!--\s*SCHOLARINDIA_JSON_START\s*-->([\s\S]*?)<!--\s*SCHOLARINDIA_JSON_END\s*-->/i
    );
    let raw = markerMatch ? markerMatch[1] : "";
    if (!raw) {
      const fenceMatch = body.match(/```json\s*([\s\S]*?)```/i);
      raw = fenceMatch ? fenceMatch[1] : "";
    }
    raw = raw.replace(/```json|```/gi, "").trim();
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch {
      return null;
    }
  }

  async function loadPendingCountBadge() {
    if (state.backendMode === "mysql" || window.location.protocol === "file:") return;
    try {
      const issues = await githubApi(
        `/repos/${GITHUB_REPO_SLUG}/issues?labels=scholarship-submission&state=open&per_page=30`
      );
      if (Array.isArray(issues)) {
        state.pendingCount = issues.filter((iss) => !iss.pull_request).length;
        renderNavCounts(getAllScholarships().length);
      }
    } catch {
      // Ignore rate-limit or offline errors on badge check
    }
  }

  function updateGithubTokenStatusUi() {
    if (!els.adminGhTokenBar) return;
    const showBar = state.backendMode !== "mysql";
    els.adminGhTokenBar.classList.toggle("hidden", !showBar);
    if (!showBar) return;

    if (els.adminGhStatus) {
      els.adminGhStatus.textContent = state.ghToken ? "Connected" : "Not connected";
    }
    if (els.adminFooterNote) {
      els.adminFooterNote.textContent = state.ghToken
        ? "Approved scholarships & admin changes commit directly to GitHub DB"
        : "Connect a GitHub Token above to commit approvals & admin changes to GitHub";
    }
  }

  function openAdminModal() {
    if (!els.adminModal) return;
    state.lastFocusedElement = document.activeElement;
    if (els.adminLoginError) els.adminLoginError.classList.add("hidden");
    if (els.adminActionError) els.adminActionError.classList.add("hidden");

    const isLoggedIn = Boolean(state.adminUser && (state.backendMode !== "mysql" || state.adminToken));
    if (els.adminLoginForm) els.adminLoginForm.classList.toggle("hidden", isLoggedIn);
    if (els.adminDashboardView) els.adminDashboardView.classList.toggle("hidden", !isLoggedIn);

    els.adminModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";

    if (isLoggedIn) {
      syncAdminHeader();
      loadAdminQueues();
    } else if (els.adminIdInput) {
      els.adminIdInput.focus();
    }
  }

  function syncAdminHeader() {
    if (els.adminUsername) els.adminUsername.textContent = state.adminUser || "admin";
    if (els.adminRoleBadge) els.adminRoleBadge.textContent = state.adminRole || "admin";
    if (els.adminManageSection) {
      els.adminManageSection.classList.toggle("hidden", state.adminRole !== "superadmin");
    }
    updateGithubTokenStatusUi();
    if (state.backendMode === "mysql" && els.adminFooterNote) {
      els.adminFooterNote.textContent = "Approved scholarships & admin accounts save directly to MySQL";
    }
  }

  function closeAdminModal() {
    if (!els.adminModal || els.adminModal.classList.contains("hidden")) return;
    els.adminModal.classList.add("hidden");
    if (els.modal.classList.contains("hidden") && (!els.submitModal || els.submitModal.classList.contains("hidden"))) {
      document.body.style.overflow = "";
    }
    if (state.lastFocusedElement && typeof state.lastFocusedElement.focus === "function") {
      state.lastFocusedElement.focus();
    }
  }

  function showAdminError(targetEl, msg) {
    if (!targetEl) return;
    targetEl.textContent = msg;
    targetEl.classList.remove("hidden");
  }

  async function loginAdmin(adminId, password) {
    const cleanId = String(adminId || "").trim().toLowerCase();
    const cleanPassword = String(password || "");
    if (!cleanId || !cleanPassword) {
      showAdminError(els.adminLoginError, "Please enter both Admin ID and Password.");
      return;
    }

    if (els.adminLoginError) els.adminLoginError.classList.add("hidden");
    if (els.adminLoginBtn) {
      els.adminLoginBtn.disabled = true;
      els.adminLoginBtn.textContent = "Signing in...";
    }

    try {
      if (state.backendMode === "mysql") {
        const res = await apiRequest("/api/admin/login", {
          method: "POST",
          body: JSON.stringify({ adminId: cleanId, password: cleanPassword })
        });
        state.adminToken = res.token;
        state.adminUser = res.adminId;
        state.adminRole = res.role;
      } else {
        const admins = state.adminUsers.length > 0 ? state.adminUsers : await loadRemoteJsonListRaw("data/admins-db.json");
        const matched = admins.find((u) => String(u.username || "").toLowerCase() === cleanId);
        if (!matched || !(await verifySaltedSha256(cleanPassword, matched.passwordHash))) {
          throw new Error("Invalid Admin ID or password.");
        }
        state.adminToken = "github-session";
        state.adminUser = matched.username;
        state.adminRole = matched.role || "admin";
        state.adminUsers = admins;
      }

      saveSessionString(STORAGE_KEYS.ADMIN_TOKEN, state.adminToken);
      saveSessionString(STORAGE_KEYS.ADMIN_USER, state.adminUser);
      saveSessionString(STORAGE_KEYS.ADMIN_ROLE, state.adminRole);

      if (els.adminPasswordInput) els.adminPasswordInput.value = "";
      if (els.adminLoginForm) els.adminLoginForm.classList.add("hidden");
      if (els.adminDashboardView) els.adminDashboardView.classList.remove("hidden");

      syncAdminHeader();
      showToast(`Signed in as ${state.adminUser} (${state.adminRole})`);
      await loadAdminQueues();
    } catch (err) {
      showAdminError(els.adminLoginError, err.message || "Admin login failed.");
    } finally {
      if (els.adminLoginBtn) {
        els.adminLoginBtn.disabled = false;
        els.adminLoginBtn.textContent = "Sign In as Admin";
      }
    }
  }

  async function loadRemoteJsonListRaw(path) {
    if (window.location.protocol === "file:") return [];
    try {
      const response = await fetch(path, { cache: "no-store" });
      if (!response.ok) return [];
      const data = await response.json();
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }

  async function logoutAdmin() {
    if (state.backendMode === "mysql" && state.adminToken) {
      apiRequest("/api/admin/logout", {
        method: "POST",
        headers: { Authorization: `Bearer ${state.adminToken}` }
      }).catch(() => {});
    }

    state.adminToken = "";
    state.adminUser = "";
    state.adminRole = "";
    state.pendingSubmissions = [];
    saveSessionString(STORAGE_KEYS.ADMIN_TOKEN, "");
    saveSessionString(STORAGE_KEYS.ADMIN_USER, "");
    saveSessionString(STORAGE_KEYS.ADMIN_ROLE, "");

    if (els.adminDashboardView) els.adminDashboardView.classList.add("hidden");
    if (els.adminLoginForm) els.adminLoginForm.classList.remove("hidden");
    if (els.adminIdInput) els.adminIdInput.focus();
    showToast("Signed out from Admin panel");
  }

  async function connectGithubWriteToken(token) {
    const clean = String(token || "").trim();
    if (!clean) {
      showAdminError(els.adminActionError, "Please paste a GitHub Personal Access Token.");
      return;
    }
    if (els.adminActionError) els.adminActionError.classList.add("hidden");
    if (els.adminGhConnectBtn) {
      els.adminGhConnectBtn.disabled = true;
      els.adminGhConnectBtn.textContent = "Checking...";
    }

    try {
      const repo = await githubApi(`/repos/${GITHUB_REPO_SLUG}`, {}, clean);
      const user = await githubApi("/user", {}, clean);
      const canWrite =
        Boolean(repo && repo.permissions && (repo.permissions.push || repo.permissions.admin)) ||
        (user && repo && repo.owner && user.login === repo.owner.login);
      if (!canWrite) {
        throw new Error("Token lacks push/write permission for this repository.");
      }
      state.ghToken = clean;
      saveSessionString(STORAGE_KEYS.GH_TOKEN, clean);
      if (els.adminGhTokenInput) els.adminGhTokenInput.value = "";
      updateGithubTokenStatusUi();
      showToast(`GitHub write token connected (@${user.login})`);
    } catch (err) {
      showAdminError(els.adminActionError, `GitHub token error: ${err.message}`);
    } finally {
      if (els.adminGhConnectBtn) {
        els.adminGhConnectBtn.disabled = false;
        els.adminGhConnectBtn.textContent = "Connect Token";
      }
    }
  }

  async function loadAdminQueues() {
    if (!els.adminPendingList || !els.adminPublishedList) return;
    if (els.adminActionError) els.adminActionError.classList.add("hidden");
    els.adminPendingList.innerHTML = '<p class="admin-empty">Loading pending submissions...</p>';

    try {
      if (state.backendMode === "mysql") {
        const overview = await apiRequest("/api/admin/overview", {
          headers: { Authorization: `Bearer ${state.adminToken}` }
        });
        state.pendingSubmissions = (overview.pending || []).map((item) => ({
          id: item.id,
          parsed: item,
          author: "MySQL Submission",
          createdAt: "Pending"
        }));
        state.publishedCommunity = overview.published || [];
        state.adminUsers = overview.admins || [];
        state.pendingCount = state.pendingSubmissions.length;
        renderNavCounts(getAllScholarships().length);
        renderAdminLists();
        return;
      }

      const [issues, latestDb, latestAdmins] = await Promise.all([
        githubApi(`/repos/${GITHUB_REPO_SLUG}/issues?labels=scholarship-submission&state=open&per_page=50`),
        loadRemoteJsonList("data/scholarships-db.json"),
        loadRemoteJsonListRaw("data/admins-db.json")
      ]);

      state.pendingSubmissions = (Array.isArray(issues) ? issues : [])
        .filter((iss) => !iss.pull_request)
        .map((iss) => ({
          id: String(iss.number),
          number: iss.number,
          htmlUrl: iss.html_url,
          author: iss.user ? iss.user.login : "unknown",
          createdAt: iss.created_at ? iss.created_at.slice(0, 10) : "",
          rawTitle: iss.title,
          parsed: extractSubmissionJson(iss.body)
        }));

      state.pendingCount = state.pendingSubmissions.length;
      state.githubDbScholarships = latestDb;
      state.publishedCommunity = latestDb;
      if (latestAdmins.length > 0) state.adminUsers = latestAdmins;

      renderNavCounts(getAllScholarships().length);
      renderAdminLists();
    } catch (err) {
      if (String(err.message || "").includes("401")) {
        logoutAdmin();
        showAdminError(els.adminLoginError, "Admin session expired. Please sign in again.");
        return;
      }
      showAdminError(els.adminActionError, `Could not load queue: ${err.message}`);
      els.adminPendingList.innerHTML = '<p class="admin-empty">Failed to fetch pending submissions.</p>';
    }
  }

  function renderAdminLists() {
    if (els.adminPendingCount) {
      els.adminPendingCount.textContent = `${state.pendingSubmissions.length} pending`;
    }
    if (els.adminPendingList) {
      if (state.pendingSubmissions.length === 0) {
        els.adminPendingList.innerHTML = '<p class="admin-empty">No pending scholarship submissions waiting for review.</p>';
      } else {
        els.adminPendingList.innerHTML = state.pendingSubmissions
          .map((sub) => {
            const p = sub.parsed;
            const title = p ? p.title : sub.rawTitle;
            const provider = p ? `${p.provider} (${p.providerType})` : "Unparsed issue payload";
            const summary = p ? p.summary : "Open on GitHub to inspect raw submission details.";
            const award = p ? p.awardDisplay : "See Details";
            const win = p ? p.window : "";
            const levels = p && Array.isArray(p.levels) ? p.levels.join(" / ") : "";
            const states = p && Array.isArray(p.states) ? p.states.join(", ") : "";
            const portalUrl = p && p.portalUrl ? p.portalUrl : sub.htmlUrl || "#";
            const refLabel = sub.number ? `Issue #${sub.number} &bull; @${escapeHtml(sub.author)}` : "MySQL Pending";

            return `
              <div class="admin-item-card" data-sub-id="${escapeHtml(sub.id)}">
                <div class="admin-item-head">
                  <div>
                    <h4 class="admin-item-title">${escapeHtml(title)}</h4>
                    <p class="admin-item-meta">${refLabel} &bull; ${escapeHtml(provider)}</p>
                  </div>
                  <span class="provider-badge badge-community">Pending Review</span>
                </div>
                <p class="admin-item-summary">${escapeHtml(summary)}</p>
                <div class="admin-item-pills">
                  <span class="criteria-pill">${escapeHtml(award)}</span>
                  ${win ? `<span class="criteria-pill">${escapeHtml(win)}</span>` : ""}
                  ${levels ? `<span class="criteria-pill">${escapeHtml(levels)}</span>` : ""}
                  ${states ? `<span class="criteria-pill">${escapeHtml(states)}</span>` : ""}
                </div>
                <div class="admin-item-actions">
                  <a class="text-btn" href="${escapeHtml(portalUrl)}" target="_blank" rel="noopener noreferrer">Check Official Link</a>
                  <div class="admin-decision-btns">
                    <button type="button" class="btn-danger-ghost" data-admin-action="reject" data-sub-id="${escapeHtml(sub.id)}">Reject</button>
                    <button type="button" class="btn-approve" data-admin-action="approve" data-sub-id="${escapeHtml(sub.id)}">Approve &amp; Publish</button>
                  </div>
                </div>
              </div>
            `;
          })
          .join("");
      }
    }

    const publishedItems = state.backendMode === "mysql" ? state.publishedCommunity : state.githubDbScholarships;
    if (els.adminPublishedCount) {
      els.adminPublishedCount.textContent = `${publishedItems.length} live`;
    }
    if (els.adminPublishedList) {
      if (publishedItems.length === 0) {
        els.adminPublishedList.innerHTML = '<p class="admin-empty">No approved community scholarships yet.</p>';
      } else {
        els.adminPublishedList.innerHTML = publishedItems
          .map(
            (item) => `
            <div class="admin-item-card" data-db-id="${escapeHtml(item.id)}">
              <div class="admin-item-head">
                <div>
                  <h4 class="admin-item-title">${escapeHtml(item.title)}</h4>
                  <p class="admin-item-meta">${escapeHtml(item.provider)} &bull; ${escapeHtml(item.awardDisplay)}</p>
                </div>
                <button type="button" class="btn-danger-ghost" data-admin-action="remove-db" data-id="${escapeHtml(item.id)}">Remove from DB</button>
              </div>
            </div>
          `
          )
          .join("");
      }
    }

    if (els.adminUsersCount) {
      els.adminUsersCount.textContent = `${state.adminUsers.length} admin${state.adminUsers.length === 1 ? "" : "s"}`;
    }
    if (els.adminUsersList) {
      if (state.adminUsers.length === 0) {
        els.adminUsersList.innerHTML = '<p class="admin-empty">No admin accounts found.</p>';
      } else {
        els.adminUsersList.innerHTML = state.adminUsers
          .map((u) => {
            const isSuper = u.role === "superadmin" || u.username === "dan";
            return `
              <div class="admin-item-card">
                <div class="admin-item-head">
                  <div>
                    <h4 class="admin-item-title">${escapeHtml(u.username)}</h4>
                    <p class="admin-item-meta">Role: ${escapeHtml(u.role || "admin")} &bull; Added by ${escapeHtml(u.createdBy || u.created_by || "system")}</p>
                  </div>
                  ${
                    isSuper
                      ? '<span class="provider-badge badge-central">Super Admin</span>'
                      : `<button type="button" class="btn-danger-ghost" data-admin-action="remove-admin" data-username="${escapeHtml(u.username)}">Remove Admin</button>`
                  }
                </div>
              </div>
            `;
          })
          .join("");
      }
    }
  }

  function requireGithubWriteToken() {
    if (state.ghToken) return true;
    showAdminError(
      els.adminActionError,
      "Please connect your GitHub Write Token in the box above first to save approvals or admin changes to GitHub."
    );
    return false;
  }

  async function approveSubmission(subId, actionBtn) {
    if (els.adminActionError) els.adminActionError.classList.add("hidden");
    if (actionBtn) {
      actionBtn.disabled = true;
      actionBtn.textContent = "Approving...";
    }

    try {
      if (state.backendMode === "mysql") {
        const res = await apiRequest(`/api/admin/submissions/${encodeURIComponent(subId)}/approve`, {
          method: "POST",
          headers: { Authorization: `Bearer ${state.adminToken}` }
        });
        if (res.scholarship && Array.isArray(state.dbScholarships)) {
          state.dbScholarships.unshift(res.scholarship);
          state.publishedCommunity.unshift(res.scholarship);
        }
        state.pendingSubmissions = state.pendingSubmissions.filter((s) => s.id !== subId);
        state.pendingCount = state.pendingSubmissions.length;
        render();
        renderAdminLists();
        showToast("Scholarship approved and published in MySQL!");
        return;
      }

      if (!requireGithubWriteToken()) {
        if (actionBtn) {
          actionBtn.disabled = false;
          actionBtn.textContent = "Approve & Publish";
        }
        return;
      }

      await githubApi(`/repos/${GITHUB_REPO_SLUG}/issues/${subId}/labels`, {
        method: "POST",
        body: JSON.stringify({ labels: ["approved"] })
      });

      const approvedItem = state.pendingSubmissions.find((s) => s.id === subId);
      state.pendingSubmissions = state.pendingSubmissions.filter((s) => s.id !== subId);
      state.pendingCount = state.pendingSubmissions.length;

      if (approvedItem && approvedItem.parsed) {
        state.githubDbScholarships.unshift({
          ...approvedItem.parsed,
          id: `gh-preview-${subId}`,
          isCommunitySubmitted: true
        });
      }

      render();
      renderAdminLists();
      showToast(`Approved #${subId}! GitHub Actions is publishing it to the live DB.`);
    } catch (err) {
      showAdminError(els.adminActionError, `Could not approve: ${err.message}`);
      if (actionBtn) {
        actionBtn.disabled = false;
        actionBtn.textContent = "Approve & Publish";
      }
    }
  }

  async function rejectSubmission(subId, actionBtn) {
    if (els.adminActionError) els.adminActionError.classList.add("hidden");
    if (actionBtn) {
      actionBtn.disabled = true;
      actionBtn.textContent = "Rejecting...";
    }

    try {
      if (state.backendMode === "mysql") {
        await apiRequest(`/api/admin/submissions/${encodeURIComponent(subId)}/reject`, {
          method: "POST",
          headers: { Authorization: `Bearer ${state.adminToken}` }
        });
        state.pendingSubmissions = state.pendingSubmissions.filter((s) => s.id !== subId);
        state.pendingCount = state.pendingSubmissions.length;
        renderNavCounts(getAllScholarships().length);
        renderAdminLists();
        showToast("Submission rejected");
        return;
      }

      if (!requireGithubWriteToken()) {
        if (actionBtn) {
          actionBtn.disabled = false;
          actionBtn.textContent = "Reject";
        }
        return;
      }

      await githubApi(`/repos/${GITHUB_REPO_SLUG}/issues/${subId}/labels`, {
        method: "POST",
        body: JSON.stringify({ labels: ["rejected"] })
      });
      await githubApi(`/repos/${GITHUB_REPO_SLUG}/issues/${subId}/comments`, {
        method: "POST",
        body: JSON.stringify({
          body: `Reviewed by Admin (${state.adminUser}): this submission was not approved for publication.`
        })
      });
      await githubApi(`/repos/${GITHUB_REPO_SLUG}/issues/${subId}`, {
        method: "PATCH",
        body: JSON.stringify({ state: "closed" })
      });

      state.pendingSubmissions = state.pendingSubmissions.filter((s) => s.id !== subId);
      state.pendingCount = state.pendingSubmissions.length;
      renderNavCounts(getAllScholarships().length);
      renderAdminLists();
      showToast(`Submission #${subId} rejected and closed`);
    } catch (err) {
      showAdminError(els.adminActionError, `Could not reject: ${err.message}`);
      if (actionBtn) {
        actionBtn.disabled = false;
        actionBtn.textContent = "Reject";
      }
    }
  }

  async function removePublishedFromDb(scholarshipId, actionBtn) {
    if (els.adminActionError) els.adminActionError.classList.add("hidden");
    if (actionBtn) {
      actionBtn.disabled = true;
      actionBtn.textContent = "Removing...";
    }

    try {
      if (state.backendMode === "mysql") {
        await apiRequest(`/api/scholarships/${encodeURIComponent(scholarshipId)}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${state.adminToken}` }
        });
        state.dbScholarships = state.dbScholarships.filter((s) => s.id !== scholarshipId);
        state.publishedCommunity = state.publishedCommunity.filter((s) => s.id !== scholarshipId);
        render();
        renderAdminLists();
        showToast("Removed scholarship from MySQL database");
        return;
      }

      if (!requireGithubWriteToken()) {
        if (actionBtn) {
          actionBtn.disabled = false;
          actionBtn.textContent = "Remove from DB";
        }
        return;
      }

      const fileData = await githubApi(`/repos/${GITHUB_REPO_SLUG}/contents/data/scholarships-db.json`);
      const currentList = JSON.parse(decodeBase64Utf8(fileData.content || "W10="));
      const nextList = Array.isArray(currentList) ? currentList.filter((item) => item.id !== scholarshipId) : [];

      await githubApi(`/repos/${GITHUB_REPO_SLUG}/contents/data/scholarships-db.json`, {
        method: "PUT",
        body: JSON.stringify({
          message: `Admin (${state.adminUser}) remove scholarship ${scholarshipId}`,
          content: encodeBase64Utf8(JSON.stringify(nextList, null, 2) + "\n"),
          sha: fileData.sha
        })
      });

      state.githubDbScholarships = nextList;
      state.publishedCommunity = nextList;
      render();
      renderAdminLists();
      showToast("Removed from GitHub DB — Pages will redeploy shortly");
    } catch (err) {
      showAdminError(els.adminActionError, `Could not remove from DB: ${err.message}`);
      if (actionBtn) {
        actionBtn.disabled = false;
        actionBtn.textContent = "Remove from DB";
      }
    }
  }

  async function addNewAdminUser(newId, newPassword) {
    const cleanId = String(newId || "").trim().toLowerCase();
    const cleanPw = String(newPassword || "");
    if (!/^[a-z0-9_.-]{2,40}$/.test(cleanId)) {
      showAdminError(els.adminActionError, "Admin ID must be 2–40 lowercase letters, numbers, or ._-");
      return;
    }
    if (cleanPw.length < 4) {
      showAdminError(els.adminActionError, "Password must be at least 4 characters.");
      return;
    }

    if (els.adminActionError) els.adminActionError.classList.add("hidden");
    if (els.addAdminBtn) {
      els.addAdminBtn.disabled = true;
      els.addAdminBtn.textContent = "Adding...";
    }

    try {
      if (state.backendMode === "mysql") {
        const res = await apiRequest("/api/admin/users", {
          method: "POST",
          headers: { Authorization: `Bearer ${state.adminToken}` },
          body: JSON.stringify({ adminId: cleanId, password: cleanPw })
        });
        state.adminUsers = res.admins || [];
        if (els.addAdminForm) els.addAdminForm.reset();
        renderAdminLists();
        showToast(`Added new admin "${cleanId}" to MySQL database`);
        return;
      }

      if (!requireGithubWriteToken()) return;

      const fileData = await githubApi(`/repos/${GITHUB_REPO_SLUG}/contents/data/admins-db.json`);
      const currentAdmins = JSON.parse(decodeBase64Utf8(fileData.content || "W10="));
      if (currentAdmins.some((u) => String(u.username || "").toLowerCase() === cleanId)) {
        throw new Error(`Admin "${cleanId}" already exists.`);
      }

      const newAdmin = {
        username: cleanId,
        passwordHash: await hashSaltedSha256(cleanPw),
        role: "admin",
        createdBy: state.adminUser,
        createdAt: new Date().toISOString().slice(0, 10)
      };
      const nextAdmins = [...currentAdmins, newAdmin];

      await githubApi(`/repos/${GITHUB_REPO_SLUG}/contents/data/admins-db.json`, {
        method: "PUT",
        body: JSON.stringify({
          message: `Superadmin (${state.adminUser}) added admin '${cleanId}'`,
          content: encodeBase64Utf8(JSON.stringify(nextAdmins, null, 2) + "\n"),
          sha: fileData.sha
        })
      });

      state.adminUsers = nextAdmins;
      if (els.addAdminForm) els.addAdminForm.reset();
      renderAdminLists();
      showToast(`Added admin "${cleanId}" to GitHub DB (live in ~20s)`);
    } catch (err) {
      showAdminError(els.adminActionError, `Could not add admin: ${err.message}`);
    } finally {
      if (els.addAdminBtn) {
        els.addAdminBtn.disabled = false;
        els.addAdminBtn.textContent = "Add Admin";
      }
    }
  }

  async function removeAdminUser(username, actionBtn) {
    if (els.adminActionError) els.adminActionError.classList.add("hidden");
    if (actionBtn) {
      actionBtn.disabled = true;
      actionBtn.textContent = "Removing...";
    }

    try {
      if (state.backendMode === "mysql") {
        const res = await apiRequest(`/api/admin/users/${encodeURIComponent(username)}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${state.adminToken}` }
        });
        state.adminUsers = res.admins || [];
        renderAdminLists();
        showToast(`Removed admin "${username}" from MySQL database`);
        return;
      }

      if (!requireGithubWriteToken()) {
        if (actionBtn) {
          actionBtn.disabled = false;
          actionBtn.textContent = "Remove Admin";
        }
        return;
      }

      const fileData = await githubApi(`/repos/${GITHUB_REPO_SLUG}/contents/data/admins-db.json`);
      const currentAdmins = JSON.parse(decodeBase64Utf8(fileData.content || "W10="));
      const nextAdmins = currentAdmins.filter(
        (u) => !(String(u.username || "").toLowerCase() === username.toLowerCase() && u.role !== "superadmin")
      );

      await githubApi(`/repos/${GITHUB_REPO_SLUG}/contents/data/admins-db.json`, {
        method: "PUT",
        body: JSON.stringify({
          message: `Superadmin (${state.adminUser}) removed admin '${username}'`,
          content: encodeBase64Utf8(JSON.stringify(nextAdmins, null, 2) + "\n"),
          sha: fileData.sha
        })
      });

      state.adminUsers = nextAdmins;
      renderAdminLists();
      showToast(`Removed admin "${username}" from GitHub DB`);
    } catch (err) {
      showAdminError(els.adminActionError, `Could not remove admin: ${err.message}`);
      if (actionBtn) {
        actionBtn.disabled = false;
        actionBtn.textContent = "Remove Admin";
      }
    }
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
      if (state.backendMode === "mysql") {
        apiRequest(`/api/checklists/${encodeURIComponent(item.id)}`, {
          method: "PUT",
          body: JSON.stringify({ checkedIndices: state.docChecks[item.id] })
        }).catch(() => {
          showToast("Could not sync checklist to MySQL");
        });
      } else {
        saveObject(STORAGE_KEYS.DOC_CHECKS, state.docChecks);
      }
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
      els.submitForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const record = buildSubmittedScholarship();
        if (!record) return;

        if (state.backendMode === "mysql" && Array.isArray(state.dbScholarships)) {
          try {
            await apiRequest("/api/scholarships", {
              method: "POST",
              body: JSON.stringify(record)
            });
            state.pendingCount += 1;
            renderNavCounts(getAllScholarships().length);
            els.submitForm.reset();
            closeSubmitModal();
            showToast(`Submitted "${record.title}" to MySQL Admin Review Queue!`);
          } catch {
            showSubmitError("Failed to save scholarship into MySQL database.");
          }
          return;
        }

        const issueTitle = `[Scholarship]: ${record.title}`;
        const issueBody = [
          "### Scholarship Submission for ScholarIndia GitHub Database",
          "",
          "<!-- SCHOLARINDIA_JSON_START -->",
          "```json",
          JSON.stringify(record, null, 2),
          "```",
          "<!-- SCHOLARINDIA_JSON_END -->"
        ].join("\n");

        if (state.ghToken) {
          if (els.submitGithubBtn) {
            els.submitGithubBtn.disabled = true;
            els.submitGithubBtn.textContent = "Submitting...";
          }
          try {
            await githubApi(`/repos/${GITHUB_REPO_SLUG}/issues`, {
              method: "POST",
              body: JSON.stringify({
                title: issueTitle,
                body: issueBody,
                labels: ["scholarship-submission"]
              })
            });
            els.submitForm.reset();
            closeSubmitModal();
            await loadPendingCountBadge();
            showToast(`Submitted "${record.title}" to Admin Review Queue!`);
          } catch (err) {
            showSubmitError(`Could not submit to GitHub DB: ${err.message}`);
          } finally {
            if (els.submitGithubBtn) {
              els.submitGithubBtn.disabled = false;
              els.submitGithubBtn.textContent = "Submit to Database";
            }
          }
          return;
        }

        const params = new URLSearchParams({
          title: issueTitle,
          labels: "scholarship-submission",
          body: issueBody
        });
        const issueUrl = `https://github.com/${GITHUB_REPO_SLUG}/issues/new?${params.toString()}`;
        window.open(issueUrl, "_blank", "noopener,noreferrer");
        els.submitForm.reset();
        closeSubmitModal();
        showToast("Opened GitHub submission — click Create to send for Admin review!");
      });
    }

    // Admin Login & Review Panel Events
    if (els.openAdminModalBtn) {
      els.openAdminModalBtn.addEventListener("click", openAdminModal);
    }
    if (els.adminModalCloseBtn) {
      els.adminModalCloseBtn.addEventListener("click", closeAdminModal);
    }
    if (els.adminCancelBtn) {
      els.adminCancelBtn.addEventListener("click", closeAdminModal);
    }
    if (els.adminCloseFooterBtn) {
      els.adminCloseFooterBtn.addEventListener("click", closeAdminModal);
    }
    if (els.adminModal) {
      els.adminModal.addEventListener("click", (e) => {
        if (e.target === els.adminModal) closeAdminModal();
      });
    }
    if (els.adminLoginForm) {
      els.adminLoginForm.addEventListener("submit", (e) => {
        e.preventDefault();
        loginAdmin(
          els.adminIdInput ? els.adminIdInput.value : "",
          els.adminPasswordInput ? els.adminPasswordInput.value : ""
        );
      });
    }
    if (els.adminGhConnectBtn) {
      els.adminGhConnectBtn.addEventListener("click", () => {
        connectGithubWriteToken(els.adminGhTokenInput ? els.adminGhTokenInput.value : "");
      });
    }
    if (els.addAdminForm) {
      els.addAdminForm.addEventListener("submit", (e) => {
        e.preventDefault();
        addNewAdminUser(
          els.newAdminIdInput ? els.newAdminIdInput.value : "",
          els.newAdminPasswordInput ? els.newAdminPasswordInput.value : ""
        );
      });
    }
    if (els.adminRefreshBtn) {
      els.adminRefreshBtn.addEventListener("click", loadAdminQueues);
    }
    if (els.adminLogoutBtn) {
      els.adminLogoutBtn.addEventListener("click", logoutAdmin);
    }
    if (els.adminDashboardView) {
      els.adminDashboardView.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-admin-action]");
        if (!btn) return;
        const action = btn.dataset.adminAction;
        if (action === "approve") {
          approveSubmission(btn.dataset.subId, btn);
        } else if (action === "reject") {
          rejectSubmission(btn.dataset.subId, btn);
        } else if (action === "remove-db") {
          removePublishedFromDb(btn.dataset.id, btn);
        } else if (action === "remove-admin") {
          removeAdminUser(btn.dataset.username, btn);
        }
      });
    }

    // Mobile Drawer Events
    els.openFiltersBtn.addEventListener("click", openMobileFilters);
    els.closeFiltersBtn.addEventListener("click", closeMobileFilters);
    els.filterBackdrop.addEventListener("click", closeMobileFilters);

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (els.adminModal && !els.adminModal.classList.contains("hidden")) {
          closeAdminModal();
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
  initMysqlBackend();
  loadGitHubDatabases();
  loadPendingCountBadge();
})();
