/* CardioCare - clinical workspace (vanilla JavaScript, no build step). */
(function () {
  "use strict";

  /* ======================================================================
     Constants
     ====================================================================== */
  const ROUTES = {
    dashboard: "Dashboard",
    predict: "Predict",
    assessment: "Assessment",
    models: "Models",
    dataset: "Dataset",
    history: "History",
    profile: "Profile",
  };

  const ALIASES = {
    prediction: "predict",
    training: "models",
    evaluation: "models",
    about: "profile",
    assess: "assessment",
  };

  const METRIC_ORDER = ["accuracy", "precision", "recall", "f1", "roc_auc"];

  const MODEL_COLORS = {
    logistic_regression: "#1d4ed8",
    decision_tree: "#64748b",
    random_forest: "#0ea5e9",
    svm: "#0f172a",
  };

  const DEMO = {
    name: "Daniel Sullivan",
    email: "demo@cardiocare.app",
    password: "demo1234",
    createdAt: "2026-01-12T09:00:00.000Z",
    role: "Cardiology registrar",
    hospital: "St. Mary's Teaching Hospital",
  };

  const STORE = {
    accounts: "cc_accounts_v2",
    session: "cc_session_v2",
    sessionTemp: "cc_session_temp_v2",
    history: "cc_history_v2:",
  };

  const HISTORY_LIMIT = 60;

  // Session hardening (client-side only; see README security limitations).
  const SESSION_VERSION = 2;
  const SESSION_TTL_MS = {
    remember: 30 * 24 * 60 * 60 * 1000,
    session: 12 * 60 * 60 * 1000,
  };

  // Password policy for new sign-ups. Existing accounts keep working and are
  // upgraded to PBKDF2 on their next successful sign-in.
  const PASSWORD_MIN_LENGTH = 8;
  const PBKDF2_ITERATIONS = 150000;
  const PBKDF2_MAX_ITERATIONS = 5000000;

  // Keys that may hold temporary assessment data. None are written today, but
  // cleaning these prefixes keeps future assessment storage session-scoped.
  const ASSESSMENT_STORAGE_PREFIXES = ["cc_assessment_v1:", "cc_assessment_"];

  const SLIDES = [
    {
      src: "assets/images/slide_showimage1.jpg",
      tag: "Prevention",
      title: "Small habits, stronger hearts",
      sub: "Regular activity and balanced living remain the most dependable forms of cardiovascular protection.",
      alt: "Illustration of a heart riding a bicycle",
    },
    {
      src: "assets/images/slide_showimage2.jpg",
      tag: "Screening",
      title: "Measure early, act sooner",
      sub: "Blood pressure, cholesterol and glucose are simple measurements that reveal risk long before symptoms appear.",
      alt: "Illustration of a clinician checking a patient's heart",
    },
    {
      src: "assets/images/slide_showimage3.jpg",
      tag: "Decision support",
      title: "Evidence at the point of care",
      sub: "Four verified classifiers score the same patient profile, with a transparent decision rule and clear explanations.",
      alt: "Illustration of clinical data and a heart",
    },
  ];

  /* ======================================================================
     Application state
     ====================================================================== */
  const APP = {
    data: { models: null, dataset: null, training: null },
    user: null,
    sessionExpiresAt: null,
    route: "dashboard",
    ui: {
      authMode: "signin",
      selectedModel: null,
      result: null,
      resultRecordId: null,
      lastPatient: null,
      predicting: false,
      slide: 0,
      slideTimer: null,
      historyQuery: "",
      historyFilter: "all",
      datasetTab: "overview",
      ready: false,
      assessment: {
        step: 1,
        sections: {},
        acknowledged: false,
        open: false,
        busy: false,
        stageError: "",
        heightUnit: "cm",
      },
      assessmentVerification: null,
    },
  };

  /* ======================================================================
     Small utilities
     ====================================================================== */
  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $$(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  function esc(value) {
    return String(value === null || value === undefined ? "" : value).replace(
      /[&<>"']/g,
      function (char) {
        return {
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        }[char];
      }
    );
  }

  function pct(value, digits) {
    if (!Number.isFinite(Number(value))) return "&mdash;";
    return (Number(value) * 100).toFixed(digits === undefined ? 1 : digits) + "%";
  }

  function pctRaw(value, digits) {
    if (!Number.isFinite(Number(value))) return "&mdash;";
    return Number(value).toFixed(digits === undefined ? 1 : digits) + "%";
  }

  function num(value, digits) {
    if (!Number.isFinite(Number(value))) return "&mdash;";
    return Number(value).toFixed(digits === undefined ? 1 : digits);
  }

  function score(value) {
    return Number(value).toFixed(3);
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function initials(name) {
    return String(name || "?")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(function (part) {
        return part.charAt(0).toUpperCase();
      })
      .join("");
  }

  function firstName(name) {
    return String(name || "").trim().split(/\s+/)[0] || "there";
  }

  function longDate(iso) {
    const date = iso ? new Date(iso) : new Date();
    if (Number.isNaN(date.getTime())) return "&mdash;";
    return date.toLocaleDateString(undefined, {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function shortDate(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "&mdash;";
    return date.toLocaleDateString(undefined, { day: "2-digit", month: "short" });
  }

  function dateTime(iso) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "&mdash;";
    return (
      date.toLocaleDateString(undefined, { day: "2-digit", month: "short" }) +
      " &middot; " +
      date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
    );
  }

  function timeAgo(iso) {
    const then = new Date(iso).getTime();
    if (Number.isNaN(then)) return "&mdash;";
    const diff = Math.max(0, Date.now() - then);
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return "just now";
    if (minutes < 60) return minutes + " min ago";
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return hours + (hours === 1 ? " hour ago" : " hours ago");
    const days = Math.floor(hours / 24);
    if (days < 7) return days + (days === 1 ? " day ago" : " days ago");
    return shortDate(iso);
  }

  function todayISO() {
    return new Date().toISOString().slice(0, 10);
  }

  function greeting() {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  }

  function modelColor(key) {
    if (APP.data.models && APP.data.models.models[key]) {
      return MODEL_COLORS[key] || APP.data.models.models[key].color || "#2563eb";
    }
    return MODEL_COLORS[key] || "#2563eb";
  }

  function modelName(key) {
    const models = APP.data.models && APP.data.models.models;
    return (models && models[key] && models[key].name) || key;
  }

  function modelAcronym(key) {
    const models = APP.data.models && APP.data.models.models;
    return (models && models[key] && models[key].acronym) || key.slice(0, 2).toUpperCase();
  }

  function modelByKey(key) {
    return (APP.data.models && APP.data.models.models[key]) || null;
  }

  function selectedModelKey() {
    return APP.ui.selectedModel || (APP.data.models && APP.data.models.best_model.key) || "logistic_regression";
  }

  /* ======================================================================
     Storage
     ====================================================================== */
  const storageWarnings = Object.create(null);

  function reportStorageFailure(message, key) {
    const marker = "warn:" + (key || "storage");
    if (storageWarnings[marker]) return;
    storageWarnings[marker] = true;
    toast(message, "error");
  }

  function readStore(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (error) {
      reportStorageFailure(
        "Some saved browser data could not be read and was ignored. Your other data is unchanged.",
        "read:" + key
      );
      return fallback;
    }
  }

  function writeStore(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      reportStorageFailure(
        "This browser could not save data. Storage may be unavailable, full, or blocked. Check your browser settings and free space.",
        "write:" + key
      );
      return false;
    }
  }

  function removeStore(key) {
    try {
      window.localStorage.removeItem(key);
      return true;
    } catch (error) {
      reportStorageFailure(
        "This browser could not remove saved data. Check your browser storage settings.",
        "remove:" + key
      );
      return false;
    }
  }

  function historyKey(email) {
    return STORE.history + String(email || "").toLowerCase();
  }

  function getHistory() {
    if (!APP.user) return [];
    const list = readStore(historyKey(APP.user.email), []);
    return Array.isArray(list) ? list : [];
  }

  function saveHistory(list) {
    if (!APP.user) return false;
    const saved = writeStore(historyKey(APP.user.email), list.slice(0, HISTORY_LIMIT));
    if (saved) refreshChromeCounts();
    return saved;
  }

  function addHistory(record) {
    const list = getHistory();
    list.unshift(record);
    return saveHistory(list);
  }

  function removeHistory(id) {
    return saveHistory(getHistory().filter(function (item) {
      return item.id !== id;
    }));
  }

  function clearHistory() {
    if (!APP.user) return false;
    const cleared = removeStore(historyKey(APP.user.email));
    if (cleared) refreshChromeCounts();
    return cleared;
  }

  /* ======================================================================
     Password hashing (demo only)
     ======================================================================
     Salted PBKDF2-SHA-256 via Web Crypto. This is still a client-side demo:
     it protects the stored representation but cannot provide server-grade
     authentication. No plaintext password is ever stored.
     ====================================================================== */
  function hasSecureCrypto() {
    return Boolean(
      window.crypto &&
      window.crypto.subtle &&
      window.crypto.getRandomValues &&
      window.TextEncoder
    );
  }

  function bytesToHex(bytes) {
    return Array.prototype.map
      .call(bytes, function (byte) {
        return byte.toString(16).padStart(2, "0");
      })
      .join("");
  }

  function hexToBytes(hex) {
    const out = new Uint8Array(hex.length / 2);
    for (let i = 0; i < out.length; i += 1) {
      out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    }
    return out;
  }

  function timingSafeEqual(a, b) {
    if (typeof a !== "string" || typeof b !== "string") return false;
    if (a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i += 1) {
      diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return diff === 0;
  }

  function randomSaltHex() {
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    return bytesToHex(bytes);
  }

  async function derivePbkdf2(password, saltHex, iterations) {
    const material = await window.crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      { name: "PBKDF2" },
      false,
      ["deriveBits"]
    );
    const bits = await window.crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: hexToBytes(saltHex),
        iterations: iterations,
        hash: "SHA-256",
      },
      material,
      256
    );
    return bytesToHex(new Uint8Array(bits));
  }

  async function hashPassword(password) {
    if (!hasSecureCrypto()) {
      throw new Error("Secure password hashing is unavailable in this browser context.");
    }
    const salt = randomSaltHex();
    const derived = await derivePbkdf2(password, salt, PBKDF2_ITERATIONS);
    return "pbkdf2$" + PBKDF2_ITERATIONS + "$" + salt + "$" + derived;
  }

  function isPbkdf2Hash(hash) {
    return /^pbkdf2\$\d+\$[a-f0-9]{32}\$[a-f0-9]{64}$/.test(String(hash || ""));
  }

  function isLegacyHash(hash) {
    return /^[a-f0-9]{64}$/.test(String(hash || ""));
  }

  async function legacySha256(text) {
    if (!hasSecureCrypto()) {
      throw new Error("Secure hashing is unavailable in this browser context.");
    }
    const buffer = await window.crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(text)
    );
    return bytesToHex(new Uint8Array(buffer));
  }

  async function verifyPassword(password, storedHash) {
    if (isPbkdf2Hash(storedHash)) {
      const parts = String(storedHash).split("$");
      const iterations = Number(parts[1]);
      if (
        !Number.isFinite(iterations) ||
        iterations < 10000 ||
        iterations > PBKDF2_MAX_ITERATIONS
      ) {
        return { ok: false, needsUpgrade: false };
      }
      const derived = await derivePbkdf2(password, parts[2], iterations);
      return { ok: timingSafeEqual(derived, parts[3]), needsUpgrade: false };
    }
    if (isLegacyHash(storedHash)) {
      const legacy = await legacySha256("cardiocare:v1:" + password);
      return {
        ok: timingSafeEqual(legacy, String(storedHash).toLowerCase()),
        needsUpgrade: true,
      };
    }
    return { ok: false, needsUpgrade: false };
  }

  /* ======================================================================
     Icons
     ====================================================================== */
  const ICONS = {
    calendar:
      '<rect x="3.5" y="5" width="17" height="15.5" rx="3" stroke="currentColor" stroke-width="1.7"/><path d="M8 3.2v4M16 3.2v4M3.5 10h17" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    plus: '<path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    arrowRight:
      '<path d="M5 12h14M13.5 6.5 19 12l-5.5 5.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    download:
      '<path d="M12 4v10m0 0 3.8-3.8M12 14l-3.8-3.8M4.5 17.5v1.2a1.3 1.3 0 0 0 1.3 1.3h12.4a1.3 1.3 0 0 0 1.3-1.3v-1.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    trash:
      '<path d="M4.5 7h15M9.5 7V5.2A1.2 1.2 0 0 1 10.7 4h2.6a1.2 1.2 0 0 1 1.2 1.2V7M6.5 7l.8 12.1A1.4 1.4 0 0 0 8.7 20.5h6.6a1.4 1.4 0 0 0 1.4-1.4L17.5 7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    clock:
      '<circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.7"/><path d="M12 7.5V12l3.2 2" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    heart:
      '<path d="M12 20.2s-7.1-4.4-7.1-9.3A4.1 4.1 0 0 1 12 8.2a4.1 4.1 0 0 1 7.1 2.7c0 4.9-7.1 9.3-7.1 9.3Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    pulse:
      '<path d="M3 12h4l1.6-3.4 2.6 7L14 12h7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    users:
      '<circle cx="9" cy="8.5" r="3.5" stroke="currentColor" stroke-width="1.7"/><path d="M2.8 20a6.2 6.2 0 0 1 12.4 0M16 5.4a3.4 3.4 0 0 1 0 6.4M17.4 14.6a5.8 5.8 0 0 1 3.8 5.4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    user:
      '<circle cx="12" cy="8" r="3.8" stroke="currentColor" stroke-width="1.7"/><path d="M4.8 20.2a7.2 7.2 0 0 1 14.4 0" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    layers:
      '<path d="m12 3.5 8 4.2-8 4.2-8-4.2 8-4.2Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="m4 12.2 8 4.2 8-4.2M4 16.4l8 4.2 8-4.2" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    shield:
      '<path d="M12 3.5 5 6.2v5c0 4.3 2.8 7.6 7 9.3 4.2-1.7 7-5 7-9.3v-5L12 3.5Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="m9 11.8 2.1 2.2L15.4 9.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    alert:
      '<path d="M12 8.2v5.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="12" cy="17" r="1" fill="currentColor"/><path d="M10.3 4.3 2.9 17.1a2 2 0 0 0 1.7 3h14.8a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    check:
      '<path d="m5 12.5 4.2 4.2L19 6.9" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    chevronLeft:
      '<path d="M14.5 5.5 8 12l6.5 6.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
    chevronRight:
      '<path d="M9.5 5.5 16 12l-6.5 6.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>',
    stethoscope:
      '<path d="M5 4v5.2a4.2 4.2 0 0 0 8.4 0V4M9.2 13.4v1.4a5 5 0 0 0 10 0v-1.6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="19.2" cy="11" r="2.1" stroke="currentColor" stroke-width="1.7"/>',
    file:
      '<path d="M13.5 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9l-5.5-5.5Z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M13.5 3.5V9H19" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    search:
      '<circle cx="11" cy="11" r="6.5" stroke="currentColor" stroke-width="1.7"/><path d="m16 16 4 4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    logout:
      '<path d="M14 5.5H6.8A1.8 1.8 0 0 0 5 7.3v9.4a1.8 1.8 0 0 0 1.8 1.8H14M10.5 12h9M16 8.5l3.5 3.5-3.5 3.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    mail:
      '<rect x="3.5" y="5.5" width="17" height="13" rx="2.5" stroke="currentColor" stroke-width="1.7"/><path d="m4.5 7 7.5 5.4L19.5 7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    gauge:
      '<path d="M4 17a9 9 0 1 1 16 0" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="m12 13 4-3.4" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="12" cy="14" r="1.4" fill="currentColor"/>',
    spark:
      '<path d="M12 3.5v4M12 16.5v4M3.5 12h4M16.5 12h4M6.3 6.3l2.6 2.6M15.1 15.1l2.6 2.6M17.7 6.3l-2.6 2.6M8.9 15.1l-2.6 2.6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    table:
      '<rect x="3.5" y="4.5" width="17" height="15" rx="2" stroke="currentColor" stroke-width="1.7"/><path d="M3.5 9.5h17M9.5 9.5v10M3.5 15h17" stroke="currentColor" stroke-width="1.6"/>',
    refresh:
      '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4.5V11h-6.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  };

  function icon(name, cls) {
    return (
      '<svg class="' + (cls || "") + '" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      (ICONS[name] || "") +
      "</svg>"
    );
  }

  /* ======================================================================
     Accounts and session (local demo authentication)
     ======================================================================
     These checks improve session consistency. They do not create a real
     authorization boundary: anyone with access to this browser profile can
     edit local storage. See README security limitations.
     ====================================================================== */
  function generateAccountId() {
    if (window.crypto && window.crypto.randomUUID) {
      return window.crypto.randomUUID();
    }
    return "acct_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 10);
  }

  function normalizeEmail(value) {
    return String(value || "").trim().toLowerCase();
  }

  function normalizeAccount(account) {
    if (!account || typeof account !== "object") return null;
    const email = normalizeEmail(account.email);
    if (!email) return null;
    return Object.assign({}, account, {
      id: String(account.id || "").trim() || generateAccountId(),
      email: email,
      status: account.status === "disabled" ? "disabled" : "active",
    });
  }

  function getAccounts() {
    const list = readStore(STORE.accounts, []);
    return Array.isArray(list) ? list : [];
  }

  function saveAccounts(list) {
    return writeStore(STORE.accounts, list);
  }

  function migrateAccounts() {
    const raw = readStore(STORE.accounts, []);
    if (!Array.isArray(raw)) {
      return [];
    }
    let changed = false;
    const seen = new Set();
    const out = [];
    raw.forEach(function (account) {
      const normalized = normalizeAccount(account);
      if (!normalized) {
        changed = true;
        return;
      }
      if (seen.has(normalized.email)) {
        changed = true;
        return;
      }
      seen.add(normalized.email);
      if (
        !account.id ||
        account.email !== normalized.email ||
        account.status !== normalized.status
      ) {
        changed = true;
      }
      out.push(normalized);
    });
    if (changed) saveAccounts(out);
    return out;
  }

  function findAccount(email) {
    const target = normalizeEmail(email);
    return getAccounts().find(function (account) {
      return normalizeEmail(account.email) === target;
    }) || null;
  }

  function findAccountById(id) {
    const target = String(id || "");
    if (!target) return null;
    return getAccounts().find(function (account) {
      return String(account.id || "") === target;
    }) || null;
  }

  async function ensureDemoAccount() {
    const existing = findAccount(DEMO.email);
    if (existing) {
      // Upgrade the seeded demo account from the legacy unsalted digest without
      // asking for the demo password (the demo credential is public by design).
      if (existing.hash && isLegacyHash(existing.hash)) {
        try {
          const upgraded = await hashPassword(DEMO.password);
          if (upgraded) updateAccount(existing.email, { hash: upgraded });
        } catch (error) {
          /* The demo account can still be used through the demo button. */
        }
      }
      return;
    }
    let hash;
    try {
      hash = await hashPassword(DEMO.password);
    } catch (error) {
      // Without Web Crypto we refuse to store a weak hash. The demo button will
      // show a clear message instead.
      return;
    }
    const list = getAccounts();
    list.push({
      id: generateAccountId(),
      name: DEMO.name,
      email: DEMO.email,
      hash: hash,
      status: "active",
      createdAt: DEMO.createdAt,
      role: DEMO.role,
      hospital: DEMO.hospital,
      demo: true,
    });
    saveAccounts(list);
  }

  function updateAccount(email, patch) {
    const list = getAccounts();
    let updated = null;
    const next = list.map(function (account) {
      if (normalizeEmail(account.email) !== normalizeEmail(email)) return account;
      updated = Object.assign({}, account, patch);
      return updated;
    });
    if (!saveAccounts(next)) return null;
    if (updated && APP.user && normalizeEmail(APP.user.email) === normalizeEmail(email)) {
      APP.user = updated;
    }
    return updated;
  }

  function safeStorage(kind) {
    try {
      return window[kind] || null;
    } catch (error) {
      return null;
    }
  }

  function isSessionPayloadValid(payload) {
    if (!payload || typeof payload !== "object") return false;
    if (Number(payload.v) !== SESSION_VERSION) return false;
    if (typeof payload.accountId !== "string" || !payload.accountId.trim()) return false;
    if (!normalizeEmail(payload.email)) return false;
    const issued = Date.parse(payload.issuedAt);
    const expires = Date.parse(payload.expiresAt);
    if (!Number.isFinite(issued) || !Number.isFinite(expires)) return false;
    if (expires <= Date.now()) return false;
    if (issued > Date.now() + 5 * 60 * 1000) return false;
    return true;
  }

  function readSessionRecord(storage, key) {
    if (!storage) return null;
    let raw = null;
    try {
      raw = storage.getItem(key);
    } catch (error) {
      reportStorageFailure(
        "Browser storage is unavailable, so your session could not be checked.",
        "session-read"
      );
      return null;
    }
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (!isSessionPayloadValid(parsed)) return { invalid: true };
      return { payload: parsed };
    } catch (error) {
      return { invalid: true };
    }
  }

  function resolveSession() {
    const sources = [
      { storage: safeStorage("localStorage"), key: STORE.session, remember: true },
      { storage: safeStorage("sessionStorage"), key: STORE.sessionTemp, remember: false },
    ];
    let sawRecord = false;
    for (const source of sources) {
      const result = readSessionRecord(source.storage, source.key);
      if (!result) continue;
      sawRecord = true;
      if (result.invalid) continue;
      const payload = result.payload;
      const account = findAccountById(payload.accountId);
      if (
        !account ||
        account.status !== "active" ||
        normalizeEmail(account.email) !== normalizeEmail(payload.email)
      ) {
        continue;
      }
      return {
        account: account,
        remember: source.remember,
        expiresAt: Date.parse(payload.expiresAt),
      };
    }
    if (sawRecord) clearSession();
    return null;
  }

  function hasStoredSessionRecord() {
    try {
      return Boolean(
        window.localStorage.getItem(STORE.session) ||
        window.sessionStorage.getItem(STORE.sessionTemp)
      );
    } catch (error) {
      return false;
    }
  }

  function writeSession(account, remember) {
    const now = Date.now();
    const ttl = remember ? SESSION_TTL_MS.remember : SESSION_TTL_MS.session;
    const payload = JSON.stringify({
      v: SESSION_VERSION,
      accountId: account.id,
      email: normalizeEmail(account.email),
      issuedAt: new Date(now).toISOString(),
      expiresAt: new Date(now + ttl).toISOString(),
    });
    try {
      if (remember) {
        window.localStorage.setItem(STORE.session, payload);
        window.sessionStorage.removeItem(STORE.sessionTemp);
      } else {
        window.sessionStorage.setItem(STORE.sessionTemp, payload);
        window.localStorage.removeItem(STORE.session);
      }
      return true;
    } catch (error) {
      reportStorageFailure(
        "Your session could not be saved in this browser. You may need to sign in again after refreshing.",
        "session-write"
      );
      return false;
    }
  }

  function clearSession() {
    try {
      window.localStorage.removeItem(STORE.session);
      window.sessionStorage.removeItem(STORE.sessionTemp);
      return true;
    } catch (error) {
      reportStorageFailure(
        "Browser storage is unavailable, so the session could not be cleared.",
        "session-clear"
      );
      return false;
    }
  }

  function clearSessionScopedStorage() {
    [safeStorage("localStorage"), safeStorage("sessionStorage")].forEach(function (storage) {
      if (!storage) return;
      try {
        const doomed = [];
        for (let i = 0; i < storage.length; i += 1) {
          const key = storage.key(i);
          if (
            key &&
            ASSESSMENT_STORAGE_PREFIXES.some(function (prefix) {
              return key.indexOf(prefix) === 0;
            })
          ) {
            doomed.push(key);
          }
        }
        doomed.forEach(function (key) {
          storage.removeItem(key);
        });
      } catch (error) {
        /* Best-effort cleanup; the in-memory state is still reset below. */
      }
    });
  }

  function freshAssessmentState() {
    return {
      step: 1,
      sections: {},
      acknowledged: false,
      open: false,
      busy: false,
      stageError: "",
      heightUnit: "cm",
    };
  }

  function resetSessionScopedState() {
    APP.sessionExpiresAt = null;
    APP.ui.result = null;
    APP.ui.resultRecordId = null;
    APP.ui.lastPatient = null;
    APP.ui.predicting = false;
    APP.ui.selectedModel = null;
    APP.ui.historyQuery = "";
    APP.ui.historyFilter = "all";
    APP.ui.assessment = freshAssessmentState();
    APP.ui.assessmentVerification = null;
    const modal = $("#assessmentModal");
    if (modal) modal.hidden = true;
    const shell = $("#appShell");
    if (shell) shell.inert = false;
    assessmentOpener = null;
    document.body.classList.remove("modal-open");
    clearSessionScopedStorage();
  }

  /* ======================================================================
     Authentication screen
     ====================================================================== */
  function authMessage(message) {
    const box = $("#authError");
    if (!box) return;
    box.hidden = !message;
    box.textContent = message || "";
  }

  function setFieldError(inputId, message) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const field = input.closest(".field");
    if (!field) return;
    field.classList.toggle("invalid", Boolean(message));
    input.setAttribute("aria-invalid", message ? "true" : "false");
    const box = field.querySelector(".field-error");
    if (box) box.textContent = message || "";
  }

  function clearAuthFieldErrors() {
    $$("#authForm .field").forEach(function (field) {
      field.classList.remove("invalid");
      const input = field.querySelector("input");
      if (input) input.setAttribute("aria-invalid", "false");
      const box = field.querySelector(".field-error");
      if (box) box.textContent = "";
    });
  }

  function clearFieldErrorFor(input) {
    if (!input) return;
    const field = input.closest(".field");
    if (!field) return;
    field.classList.remove("invalid");
    input.setAttribute("aria-invalid", "false");
    const box = field.querySelector(".field-error");
    if (box) box.textContent = "";
  }

  function clearPredictFieldError(input) {
    if (!input) return;
    const field = input.closest(".field");
    if (!field || !field.classList.contains("invalid")) return;
    if (input.type === "radio") {
      if (!field.querySelector('input[type="radio"]:checked')) return;
      field.setAttribute("aria-invalid", "false");
      const box = field.querySelector(".field-error");
      if (box) box.textContent = "";
      field.classList.remove("invalid");
      return;
    }
    if (input.checkValidity && input.checkValidity()) {
      clearFieldErrorFor(input);
    }
  }

  function setAuthMode(mode) {
    const signup = mode === "signup";
    APP.ui.authMode = signup ? "signup" : "signin";
    $("#nameField").hidden = !signup;
    $("#authTitle").textContent = signup ? "Create your account" : "Welcome back";
    $("#authSubtitle").textContent = signup
      ? "Create a local demo workspace. Do not enter real patient-identifiable information."
      : "Sign in to the CardioCare academic prototype. Do not enter real patient-identifiable information.";
    $("#authSubmit").textContent = signup ? "Create account" : "Sign in";
    $("#authSwitchText").textContent = signup
      ? "Already have an account?"
      : "New to CardioCare?";
    $("#authSwitch").textContent = signup ? "Sign in instead" : "Create an account";
    $("#authPassword").setAttribute(
      "autocomplete",
      signup ? "new-password" : "current-password"
    );
    $("#authPassword").value = "";
    $("#forgotButton").hidden = signup;
    $("#rememberMe").checked = true;
    const nameInput = $("#authName");
    if (nameInput) {
      nameInput.required = signup;
      nameInput.setAttribute("aria-required", signup ? "true" : "false");
    }
    const nameRequired = $("#nameRequired");
    if (nameRequired) nameRequired.hidden = !signup;
    clearAuthFieldErrors();
    authMessage("");
  }

  function hideBootScreen() {
    const screen = $("#bootScreen");
    if (screen) screen.hidden = true;
  }

  function showAuth(mode) {
    hideBootScreen();
    const skip = $("#skipLink");
    if (skip) skip.hidden = true;
    $("#authScreen").hidden = false;
    $("#appShell").hidden = true;
    document.title = "Sign in \u00b7 CardioCare";
    setAuthMode(mode || "signin");
    window.setTimeout(function () {
      const email = $("#authEmail");
      if (email) email.focus();
    }, 60);
  }

  function validEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
  }

  function setAuthBusy(busy, label) {
    const button = $("#authSubmit");
    const form = $("#authForm");
    if (form) form.setAttribute("aria-busy", busy ? "true" : "false");
    if (!button) return;
    button.disabled = busy;
    if (busy) {
      button.dataset.label = button.textContent;
      button.textContent = label || "Please wait\u2026";
    } else if (button.dataset.label) {
      button.textContent = button.dataset.label;
      delete button.dataset.label;
    }
  }

  async function handleAuthSubmit(event) {
    event.preventDefault();
    if (!APP.ui.ready) return;

    const signup = APP.ui.authMode === "signup";
    const name = ($("#authName").value || "").trim();
    const email = normalizeEmail($("#authEmail").value);
    const password = $("#authPassword").value || "";
    const remember = $("#rememberMe").checked;

    clearAuthFieldErrors();
    authMessage("");

    let valid = true;
    if (signup && name.length < 2) {
      setFieldError("authName", "Enter your full name.");
      valid = false;
    }
    if (!validEmail(email)) {
      setFieldError("authEmail", "Enter a valid email address.");
      valid = false;
    }
    if (signup) {
      if (password.length < PASSWORD_MIN_LENGTH) {
        setFieldError(
          "authPassword",
          "Use at least " + PASSWORD_MIN_LENGTH + " characters."
        );
        valid = false;
      } else if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
        setFieldError(
          "authPassword",
          "Include at least one letter and one number."
        );
        valid = false;
      }
    } else if (!password) {
      setFieldError("authPassword", "Enter your password.");
      valid = false;
    }
    if (!valid) {
      const firstInvalid = $("#authForm .field.invalid input");
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    setAuthBusy(true, signup ? "Creating account\u2026" : "Signing in\u2026");
    try {
      if (signup) {
        if (findAccount(email)) {
          setFieldError("authEmail", "An account already exists for this email.");
          authMessage("Try signing in instead, or use a different email address.");
          return;
        }
        const hash = await hashPassword(password);
        const account = {
          id: generateAccountId(),
          name: name,
          email: email,
          hash: hash,
          status: "active",
          createdAt: new Date().toISOString(),
          role: "Clinician",
          hospital: "",
        };
        const list = getAccounts();
        list.push(account);
        if (!saveAccounts(list)) {
          authMessage(
            "Your account could not be saved in this browser. Check that storage is available and has free space."
          );
          return;
        }
        finishLogin(account, remember);
        toast("Account created. Welcome, " + firstName(account.name) + ".");
      } else {
        const account = findAccount(email);
        // A single generic message avoids revealing whether an email is registered.
        if (!account || account.status !== "active") {
          authMessage("Email or password is incorrect.");
          return;
        }
        const verification = await verifyPassword(password, account.hash);
        if (!verification.ok) {
          authMessage("Email or password is incorrect.");
          return;
        }
        if (verification.needsUpgrade) {
          try {
            const upgraded = await hashPassword(password);
            if (upgraded) {
              const saved = updateAccount(account.email, { hash: upgraded });
              if (saved) account.hash = upgraded;
            }
          } catch (error) {
            // Keep the legacy digest for this sign-in; retry the upgrade later.
          }
        }
        finishLogin(account, remember);
        toast("Signed in as " + account.name + ".");
      }
    } catch (error) {
      authMessage(
        "Secure password handling is unavailable in this browser context. Open CardioCare over HTTPS or localhost and try again."
      );
    } finally {
      setAuthBusy(false);
    }
  }

  function finishLogin(account, remember) {
    let resolved = account;
    if (!resolved.id) {
      const id = generateAccountId();
      const saved = updateAccount(resolved.email, { id: id });
      resolved = saved || Object.assign({}, resolved, { id: id, status: resolved.status || "active" });
    }
    // Every new session starts from a clean assessment/result state.
    resetSessionScopedState();
    APP.user = resolved;
    APP.sessionExpiresAt =
      Date.now() + (remember ? SESSION_TTL_MS.remember : SESSION_TTL_MS.session);
    writeSession(resolved, remember);
    authMessage("");
    $("#authPassword").value = "";
    enterApp();
  }

  function enterApp() {
    hideBootScreen();
    const skip = $("#skipLink");
    if (skip) skip.hidden = false;
    $("#authScreen").hidden = true;
    $("#appShell").hidden = false;
    renderChrome();
    const hasRoute = /^#\//.test(window.location.hash);
    if (!hasRoute) {
      window.location.hash = "#/dashboard";
    } else {
      onRouteChange();
    }
    const view = $("#view");
    if (view) view.focus();
  }

  function signOut() {
    stopSlideshow();
    resetSessionScopedState();
    clearSession();
    APP.user = null;
    closeDrawer();
    closeNotifications();
    showAuth("signin");
    toast("Signed out.");
  }

  async function demoLogin() {
    const button = $("#demoLogin");
    if (button) button.disabled = true;
    try {
      await ensureDemoAccount();
      const account = findAccount(DEMO.email);
      if (!account) {
        authMessage(
          "The demo account could not be created because secure browser storage is unavailable."
        );
        return;
      }
      finishLogin(account, true);
      toast("Demo workspace loaded.");
    } catch (error) {
      authMessage(
        "The demo workspace could not be opened. Check browser storage and secure-context settings."
      );
    } finally {
      if (button) button.disabled = false;
    }
  }

  function togglePassword() {
    const input = $("#authPassword");
    const toggle = $("#passwordToggle");
    if (!input || !toggle) return;
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    toggle.textContent = show ? "Hide" : "Show";
    toggle.setAttribute("aria-label", show ? "Hide password" : "Show password");
  }

  /* ======================================================================
     Routing and shell
     ====================================================================== */
  function parseRoute() {
    let raw = String(window.location.hash || "").replace(/^#\/?/, "").split("?")[0].trim();
    if (!raw) raw = "dashboard";
    if (ALIASES[raw]) raw = ALIASES[raw];
    return ROUTES[raw] ? raw : "dashboard";
  }

  function navigate(route) {
    const target = "#/" + (ROUTES[route] ? route : "dashboard");
    if (window.location.hash === target) {
      onRouteChange();
    } else {
      window.location.hash = target;
    }
  }

  function expireSessionIfNeeded() {
    if (!APP.user || !APP.sessionExpiresAt) return false;
    if (Date.now() < APP.sessionExpiresAt) return false;
    resetSessionScopedState();
    clearSession();
    APP.user = null;
    showAuth("signin");
    authMessage("Your session expired. Please sign in again.");
    toast("Session expired. Please sign in again.", "error");
    return true;
  }

  function onRouteChange() {
    if (!APP.user) {
      if (APP.ui.ready) showAuth("signin");
      return;
    }
    if (expireSessionIfNeeded()) return;
    renderRoute();
  }

  function renderRoute() {
    const route = parseRoute();
    APP.route = route;
    if (APP.ui.assessment.open && route !== "assessment") closeAssessment(false);
    stopSlideshow();
    closeDrawer();
    closeNotifications();

    $$("[data-route]").forEach(function (item) {
      const itemRoute = item.getAttribute("data-route");
      const active = itemRoute === route || (route === "assessment" && itemRoute === "predict");
      item.classList.toggle("active", active);
      if (active) item.setAttribute("aria-current", "page");
      else item.removeAttribute("aria-current");
    });

    const title = route === "assessment" ? "Predict" : ROUTES[route];
    const topTitle = $("#topbarTitle");
    if (topTitle) topTitle.textContent = title;
    document.title = title + " \u00b7 CardioCare";

    let html = "";
    let openAssessmentAfter = false;
    try {
      if (route === "dashboard") html = renderDashboard();
      else if (route === "predict") html = renderPredict();
      else if (route === "assessment") {
        html = renderPredict();
        openAssessmentAfter = true;
      }
      else if (route === "models") html = renderModels();
      else if (route === "dataset") html = renderDataset();
      else if (route === "history") html = renderHistory();
      else html = renderProfile();
    } catch (error) {
      html =
        '<div class="page"><div class="card">' +
        '<div class="card-title">This page could not be rendered</div>' +
        '<p class="card-sub mt-1">' + esc(error.message) + "</p>" +
        '<button class="btn primary mt-2" data-action="reload">Reload workspace</button>' +
        "</div></div>";
    }

    const view = $("#view");
    if (view) view.innerHTML = html;
    window.scrollTo({ top: 0, behavior: "auto" });

    if (openAssessmentAfter) openAssessment();

    if (route === "dashboard") startSlideshow();
    refreshChromeCounts();
    playAnimations();
  }

  function renderChrome() {
    if (!APP.user) return;
    const sidebarUser = $("#sidebarUser");
    if (sidebarUser) {
      sidebarUser.innerHTML =
        '<div class="side-user-top">' +
        '<span class="avatar">' + esc(initials(APP.user.name)) + "</span>" +
        '<div class="side-user-meta">' +
        '<div class="side-user-name">' + esc(APP.user.name) + "</div>" +
        '<div class="side-user-email">' + esc(APP.user.email) + "</div>" +
        "</div></div>" +
        '<button type="button" class="side-signout" data-action="signout">' +
        icon("logout") + " Sign out</button>";
    }

    const topUser = $("#topUser");
    if (topUser) {
      topUser.innerHTML =
        '<span class="avatar">' + esc(initials(APP.user.name)) + "</span>" +
        '<span class="user-chip-name">' + esc(APP.user.name) + "</span>";
    }
    refreshChromeCounts();
  }

  function refreshChromeCounts() {
    const count = getHistory().length;
    const badge = $("#historyCount");
    if (badge) {
      badge.hidden = count === 0;
      badge.textContent = String(count);
    }
    const dot = $("#notificationDot");
    if (dot) dot.hidden = count === 0;
    renderNotifications();
  }

  /* ======================================================================
     Drawer
     ====================================================================== */
  let drawerOpener = null;

  function syncSidebarA11y() {
    const sidebar = $("#sidebar");
    if (!sidebar) return;
    const mobile = window.innerWidth <= 1024;
    const open = sidebar.classList.contains("open");
    if (mobile && !open && sidebar.contains(document.activeElement)) {
      const menu = $("#menuButton");
      if (menu) menu.focus();
    }
    sidebar.inert = mobile && !open;
    if (mobile && !open) sidebar.setAttribute("aria-hidden", "true");
    else sidebar.removeAttribute("aria-hidden");
  }

  function openDrawer() {
    const sidebar = $("#sidebar");
    const scrim = $("#sidebarScrim");
    drawerOpener = document.activeElement && document.activeElement.focus
      ? document.activeElement
      : $("#menuButton");
    if (sidebar) sidebar.classList.add("open");
    if (scrim) scrim.hidden = false;
    const button = $("#menuButton");
    if (button) {
      button.setAttribute("aria-expanded", "true");
      button.setAttribute("aria-label", "Close navigation");
    }
    syncSidebarA11y();
    const first = sidebar ? sidebar.querySelector("a[href], button:not([disabled])") : null;
    if (first) first.focus();
  }

  function closeDrawer() {
    const sidebar = $("#sidebar");
    const scrim = $("#sidebarScrim");
    const wasOpen = Boolean(sidebar && sidebar.classList.contains("open"));
    if (sidebar) sidebar.classList.remove("open");
    if (scrim) scrim.hidden = true;
    const button = $("#menuButton");
    if (button) {
      button.setAttribute("aria-expanded", "false");
      button.setAttribute("aria-label", "Open navigation");
    }
    if (wasOpen && drawerOpener && drawerOpener.isConnected && drawerOpener.focus) {
      drawerOpener.focus();
    }
    syncSidebarA11y();
    drawerOpener = null;
  }

  /* ======================================================================
     Notifications
     ====================================================================== */
  function renderNotifications() {
    const list = $("#notificationList");
    if (!list) return;
    const items = getHistory().slice(0, 5);
    if (!items.length) {
      list.innerHTML =
        '<div class="notification-item"><span class="dot"></span>' +
        "<span>No activity yet. <b>Run a prediction</b> to begin your history.</span></div>";
      return;
    }
    list.innerHTML =
      items
        .map(function (item) {
          const positive = Number(item.prediction) === 1;
          return (
            '<div class="notification-item"><span class="dot"></span><span>' +
            "<b>" + (positive ? "Model classification: Positive" : "Model classification: Negative") + "</b> " +
            '<span class="muted">&middot; score ' + pct(item.probability) + " &middot; " + esc(item.modelName || "") + "</span>" +
            '<span class="tiny muted" style="display:block;margin-top:2px">' + timeAgo(item.at) + "</span>" +
            "</span></div>"
          );
        })
        .join("") +
      '<div style="padding-top:10px"><button type="button" class="link-button" data-action="open-history">Open full history</button></div>';
  }

  function toggleNotifications() {
    const panel = $("#notificationPanel");
    const button = $("#notificationButton");
    if (!panel) return;
    const willOpen = panel.hidden;
    panel.hidden = !willOpen;
    if (button) {
      button.setAttribute("aria-expanded", willOpen ? "true" : "false");
      button.setAttribute("aria-label", willOpen ? "Close notifications" : "Open notifications");
    }
    if (willOpen) {
      renderNotifications();
      const close = $("#notificationClose");
      if (close) close.focus();
    } else if (panel.contains(document.activeElement) && button) {
      button.focus();
    }
  }

  function closeNotifications() {
    const panel = $("#notificationPanel");
    const button = $("#notificationButton");
    const wasOpen = Boolean(panel && !panel.hidden);
    if (panel) panel.hidden = true;
    if (button) {
      button.setAttribute("aria-expanded", "false");
      button.setAttribute("aria-label", "Open notifications");
      if (wasOpen && panel && panel.contains(document.activeElement)) button.focus();
    }
  }

  /* ======================================================================
     Toast
     ====================================================================== */
  let toastTimer = null;

  function toast(message, tone) {
    const element = $("#toast");
    if (!element) return;
    element.hidden = false;
    element.setAttribute("role", tone === "error" ? "alert" : "status");
    element.textContent = message;
    element.style.background =
      tone === "error" ? "#b91c1c" : tone === "success" ? "#15803d" : "";
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      element.hidden = true;
    }, 3200);
  }

  /* ======================================================================
     Slideshow
     ====================================================================== */
  function paintSlides() {
    $$("#slideshow .slide").forEach(function (slide, index) {
      const active = index === APP.ui.slide;
      slide.classList.toggle("active", active);
      slide.setAttribute("aria-hidden", active ? "false" : "true");
    });
    $$("#slideshow .slide-dot").forEach(function (dot, index) {
      const active = index === APP.ui.slide;
      dot.classList.toggle("active", active);
      dot.setAttribute("aria-pressed", active ? "true" : "false");
    });
    const status = $("#slideStatus");
    if (status) status.textContent = APP.ui.slide + 1 + " / " + SLIDES.length;
  }

  function goSlide(index) {
    const slides = $$("#slideshow .slide");
    if (!slides.length) return;
    const count = slides.length;
    APP.ui.slide = ((index % count) + count) % count;
    paintSlides();
  }

  function pauseSlideshow() {
    if (APP.ui.slideTimer) {
      window.clearInterval(APP.ui.slideTimer);
      APP.ui.slideTimer = null;
    }
  }

  function resumeSlideshow() {
    if (APP.ui.slideTimer) return;
    const box = $("#slideshow");
    if (!box) return;
    const reduce =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    APP.ui.slideTimer = window.setInterval(function () {
      goSlide(APP.ui.slide + 1);
    }, 6500);
  }

  function stopSlideshow() {
    pauseSlideshow();
  }

  function startSlideshow() {
    stopSlideshow();
    const box = $("#slideshow");
    if (!box) return;
    APP.ui.slide = 0;
    paintSlides();
    box.addEventListener("mouseenter", pauseSlideshow);
    box.addEventListener("mouseleave", resumeSlideshow);
    box.addEventListener("focusin", pauseSlideshow);
    box.addEventListener("focusout", resumeSlideshow);
    box.addEventListener("keydown", function (event) {
      if (event.key === "ArrowLeft") {
        goSlide(APP.ui.slide - 1);
      } else if (event.key === "ArrowRight") {
        goSlide(APP.ui.slide + 1);
      }
    });
    resumeSlideshow();
  }

  /* ======================================================================
     Shared presentation helpers
     ====================================================================== */
  function metricCard(spec) {
    return (
      '<div class="metric">' +
      '<div class="metric-top"><span class="metric-label">' + esc(spec.label) + "</span>" +
      '<span class="metric-icon">' + icon(spec.icon || "pulse") + "</span></div>" +
      '<div class="metric-value' + (spec.small ? " sm" : "") + '">' + spec.value + "</div>" +
      '<div class="metric-sub">' + spec.sub + "</div>" +
      "</div>"
    );
  }

  function sectionHead(title, sub, action) {
    return (
      '<div class="section-head"><div><h2>' + esc(title) + "</h2>" +
      (sub ? "<p>" + sub + "</p>" : "") + "</div>" + (action || "") + "</div>"
    );
  }

  function modelClassificationShort(value) {
    return Number(value) === 1 ? "Model positive" : "Model negative";
  }

  function normalizeScoreBandLabel(label) {
    const map = {
      "Lower probability": "Lower model-estimated score",
      "Intermediate probability": "Intermediate model-estimated score",
      "Higher probability": "Higher model-estimated score",
    };
    return map[label] || label || "";
  }

  function outcomeBadge(record) {
    const positive = Number(record.prediction) === 1;
    return (
      '<span class="badge ' + (positive ? "red" : "blue") + '">' +
      modelClassificationShort(record.prediction) + "</span>"
    );
  }

  function probabilityCell(value) {
    return '<span class="strong">' + pct(value) + "</span>";
  }

  function hbars(rows) {
    return (
      '<div class="hbars">' +
      rows
        .map(function (row) {
          const width = clamp(Number(row.value) * 100, 1, 100).toFixed(1);
          return (
            '<div class="hbar-row">' +
            '<span class="hbar-label" title="' + esc(row.label) + '">' + esc(row.label) + "</span>" +
            '<span class="hbar-track"><span class="hbar-fill" data-w="' + width + '%" ' +
            'style="width:0%;--bar:' + (row.color || "#2563eb") + '"></span></span>' +
            '<span class="hbar-value">' + (row.display || score(row.value)) + "</span>" +
            "</div>"
          );
        })
        .join("") +
      "</div>"
    );
  }

  function playAnimations() {
    window.requestAnimationFrame(function () {
      $$(".hbar-fill[data-w]").forEach(function (bar) {
        bar.style.width = bar.getAttribute("data-w");
      });
      $$(".meter > span[data-w]").forEach(function (bar) {
        bar.style.width = bar.getAttribute("data-w");
      });
    });
  }

  function donut(segments, centreValue, centreLabel, size) {
    const dimension = size || 164;
    const stroke = 17;
    const radius = (dimension - stroke) / 2;
    const circumference = 2 * Math.PI * radius;
    const total = segments.reduce(function (sum, item) {
      return sum + Number(item.value || 0);
    }, 0);
    let offset = 0;
    const rings = segments
      .map(function (item) {
        const length = total ? (Number(item.value) / total) * circumference : 0;
        const ring =
          '<circle cx="' + dimension / 2 + '" cy="' + dimension / 2 + '" r="' + radius + '" ' +
          'fill="none" stroke="' + item.color + '" stroke-width="' + stroke + '" ' +
          'stroke-dasharray="' + length.toFixed(2) + " " + (circumference - length).toFixed(2) + '" ' +
          'stroke-dashoffset="' + (-offset).toFixed(2) + '"></circle>';
        offset += length;
        return ring;
      })
      .join("");
    return (
      '<svg width="' + dimension + '" height="' + dimension + '" viewBox="0 0 ' + dimension + " " + dimension + '" ' +
      'role="img" aria-label="' + esc(centreValue + " " + centreLabel) + '">' +
      '<circle cx="' + dimension / 2 + '" cy="' + dimension / 2 + '" r="' + radius + '" fill="none" ' +
      'stroke="#eef3fa" stroke-width="' + stroke + '"></circle>' +
      '<g transform="rotate(-90 ' + dimension / 2 + " " + dimension / 2 + ')">' + rings + "</g>" +
      '<text x="' + dimension / 2 + '" y="' + (dimension / 2 - 3) + '" text-anchor="middle" ' +
      'font-family="Plus Jakarta Sans, sans-serif" font-size="21" font-weight="800" fill="#0f172a">' +
      esc(centreValue) + "</text>" +
      '<text x="' + dimension / 2 + '" y="' + (dimension / 2 + 15) + '" text-anchor="middle" ' +
      'font-family="Inter, sans-serif" font-size="9.5" fill="#64748b">' + esc(centreLabel) + "</text>" +
      "</svg>"
    );
  }

  /* ======================================================================
     Dashboard
     ====================================================================== */
  function renderDashboard() {
    const models = APP.data.models;
    const dataset = APP.data.dataset;
    const profile = dataset.profile;
    const selectedKey = models.best_model.key;
    const selected = models.models[selectedKey];
    const history = getHistory();
    const positives = profile.target_counts.disease || 0;
    const negatives = profile.target_counts.no_disease || 0;
    const prevalence = profile.target_prevalence || 0;
    const bestCvAuc = models.signal_assessment.best_cv_roc_auc;

    const slides = SLIDES.map(function (slide, index) {
      return (
        '<div class="slide' + (index === 0 ? " active" : "") + '" data-slide="' + index + '" aria-hidden="' +
        (index === 0 ? "false" : "true") + '">' +
        '<img src="' + slide.src + '" alt="' + esc(slide.alt) + '" loading="' +
        (index === 0 ? "eager" : "lazy") + '" />' +
        '<div class="slide-caption"><div class="slide-tag">' + esc(slide.tag) + "</div>" +
        '<div class="slide-title">' + esc(slide.title) + "</div>" +
        '<div class="slide-sub">' + esc(slide.sub) + "</div></div></div>"
      );
    }).join("");

    const dots = SLIDES.map(function (slide, index) {
      return (
        '<button type="button" class="slide-dot' + (index === 0 ? " active" : "") + '" ' +
        'data-action="slide-dot" data-index="' + index + '" aria-pressed="' +
        (index === 0 ? "true" : "false") + '" aria-label="Show slide ' + (index + 1) + " of " +
        SLIDES.length + ": " + esc(slide.title) + '"></button>'
      );
    }).join("");

    const performanceRows = models.model_order.map(function (key) {
      const model = models.models[key];
      return {
        label: model.name,
        value: model.cv.f1.mean,
        display: score(model.cv.f1.mean),
        color: modelColor(key),
      };
    });

    const selectedScores =
      '<div class="score-row">' +
      '<div class="score"><div class="k">CV F1 (pos.)</div><div class="v">' + score(selected.cv.f1.mean) + "</div>" +
      '<div class="s">&plusmn; ' + score(selected.cv.f1.std) + "</div></div>" +
      '<div class="score"><div class="k">Test F1 (pos.)</div><div class="v">' + score(selected.metrics.f1) + "</div>" +
      '<div class="s">held-out</div></div>' +
      '<div class="score"><div class="k">ROC-AUC</div><div class="v">' + score(selected.metrics.roc_auc) + "</div>" +
      '<div class="s">test set</div></div></div>';

    const recent = history.length
      ? '<div class="table-wrap"><table class="table"><thead><tr>' +
        "<th>Date</th><th>Model</th><th class=\"num\">Model score</th><th>Model classification</th>" +
        "</tr></thead><tbody>" +
        history
          .slice(0, 5)
          .map(function (item) {
            return (
              "<tr><td>" + shortDate(item.at) + "</td>" +
              "<td>" + esc(item.modelName || modelName(item.model)) + "</td>" +
              '<td class="num">' + pct(item.probability) + "</td>" +
              "<td>" + outcomeBadge(item) + "</td></tr>"
            );
          })
          .join("") +
        "</tbody></table></div>"
      : '<div class="empty" style="padding:28px 12px">' +
        '<div class="empty-icon">' + icon("clock") + "</div>" +
        "<h3>No model assessments yet</h3><p>Your model results will appear here after the first run.</p>" +
        '<a class="btn primary sm mt-2" href="#/predict">' + icon("plus") + " Start an assessment</a></div>";

    const vitalRows = [
      { label: "Age", value: profile.numeric_summary[0], unit: "years", icon: "calendar", digits: 1 },
      { label: "Blood pressure", value: profile.numeric_summary[1], unit: "mmHg", icon: "pulse", digits: 1 },
      { label: "Cholesterol", value: profile.numeric_summary[2], unit: "mg/dL", icon: "gauge", digits: 1 },
      { label: "Body mass index", value: profile.numeric_summary[3], unit: "kg/m&sup2;", icon: "activity", digits: 1 },
      { label: "Physical activity", value: profile.numeric_summary[4], unit: "sessions / wk", icon: "heart", digits: 2 },
      { label: "Stress level", value: profile.numeric_summary[5], unit: "score / 10", icon: "spark", digits: 1 },
    ]
      .map(function (row) {
        return (
          '<div class="vital-row"><span class="vital-icon">' + icon(row.icon) + "</span>" +
          '<div class="vital-body"><div class="vital-label">' + row.label + "</div>" +
          '<div class="vital-value">' + num(row.value.mean, row.digits) + " <span class=\"tiny muted\">" + row.unit + "</span></div></div>" +
          '<div class="vital-range">' + num(row.value.min, row.digits) + "&ndash;" + num(row.value.max, row.digits) + "</div></div>"
        );
      })
      .join("");

    return (
      '<div class="page">' +
      '<div class="page-head"><div>' +
      '<span class="eyebrow">Clinical overview</span>' +
      "<h1 class=\"mt-1\">" + greeting() + ", " + esc(firstName(APP.user.name)) + "</h1>" +
      "<p>Here is the current picture across the 500-patient cohort and four verified classifiers.</p>" +
      "</div>" +
      '<div class="page-actions"><span class="date-chip">' + icon("calendar") + " " + longDate() + "</span>" +
      '<a class="btn primary" href="#/predict">' + icon("plus") + " New prediction</a></div></div>" +

      '<section class="card slideshow-card lift"><div class="slideshow" id="slideshow" tabindex="0" ' +
      'role="group" aria-roledescription="carousel" aria-label="CardioCare highlights">' +
      slides +
      '<button type="button" class="slide-arrow prev" data-action="slide-prev" aria-label="Previous slide">' +
      icon("chevronLeft") + "</button>" +
      '<button type="button" class="slide-arrow next" data-action="slide-next" aria-label="Next slide">' +
      icon("chevronRight") + "</button>" +
      '<div class="slide-dots" role="group" aria-label="Choose slide">' + dots + "</div>" +
      '<span class="pill" id="slideStatus" style="position:absolute;left:18px;top:16px;z-index:3;' +
      'background:rgba(255,255,255,0.93);border-color:transparent;color:#1d4ed8">1 / ' + SLIDES.length + "</span>" +
      "</div></section>" +

      '<div class="grid kpi-grid mt-2">' +
      metricCard({
        label: "Cohort size",
        value: profile.shape.rows,
        icon: "users",
        sub: "patients &middot; " + profile.feature_count + " clinical features",
      }) +
      metricCard({
        label: "Disease prevalence",
        value: pctRaw(prevalence),
        icon: "heart",
        sub: positives + " positive &middot; " + negatives + " negative",
      }) +
      metricCard({
        label: "Verified models",
        value: models.model_order.length,
        icon: "layers",
        sub: "inference parity checked on all records",
      }) +
      metricCard({
        label: "Selected model",
        value: selected.acronym,
        icon: "shield",
        sub: "mean CV F1 (positive class) " + score(selected.cv.f1.mean) + " &plusmn; " + score(selected.cv.f1.std),
      }) +
      "</div>" +

      '<div class="grid split-2-1 mt-2">' +
      '<div class="card heart-card lift"><div class="card-head"><div>' +
      '<div class="card-title">Cohort at a glance</div>' +
      '<div class="card-sub">Mean values from hospital_synthetic_dataset.xlsx</div></div>' +
      '<span class="badge blue">500 patients</span></div>' +
      '<div class="heart-stage">' +
      '<img src="assets/images/Heart_display.png" alt="Anatomical heart illustration" />' +
      '<div class="float-chip fc-a"><div class="fc-label">Age</div><div class="fc-value">' +
      num(profile.numeric_summary[0].mean) + '<span class="fc-unit">yrs</span></div></div>' +
      '<div class="float-chip fc-b"><div class="fc-label">Blood pressure</div><div class="fc-value">' +
      num(profile.numeric_summary[1].mean) + '<span class="fc-unit">mmHg</span></div></div>' +
      '<div class="float-chip fc-c"><div class="fc-label">Cholesterol</div><div class="fc-value">' +
      num(profile.numeric_summary[2].mean) + '<span class="fc-unit">mg/dL</span></div></div>' +
      '<div class="float-chip fc-d"><div class="fc-label">BMI</div><div class="fc-value">' +
      num(profile.numeric_summary[3].mean) + '<span class="fc-unit">kg/m&sup2;</span></div></div>' +
      "</div>" +
      '<div class="row mt-2" style="justify-content:space-between"><span class="tiny muted">' +
      "Observed age range " + num(profile.numeric_summary[0].min, 0) + "&ndash;" + num(profile.numeric_summary[0].max, 0) +
      '</span><a class="card-link" href="#/dataset">Explore dataset</a></div></div>' +

      '<div class="card lift"><div class="card-head"><div><div class="card-title">Average vitals</div>' +
      '<div class="card-sub">Cohort means with observed ranges</div></div>' +
      '<span class="badge gray">10 features</span></div>' +
      '<div class="vital-list">' + vitalRows + "</div></div></div>" +

      '<div class="grid split-2-1 mt-2">' +
      '<div class="card lift"><div class="card-head"><div>' +
      '<div class="card-title">Cross-validated F1 by model</div>' +
      '<div class="card-sub">5-fold stratified cross-validation on the training partition</div></div>' +
      '<a class="card-link" href="#/models">Full evaluation</a></div>' +
      hbars(performanceRows) +
      '<div class="legend"><span class="legend-item"><span class="legend-swatch"></span>' +
      "Higher is better &middot; decision rule P &ge; 0.50</span></div>" +
      '<div class="form-section-title">' + esc(selected.acronym) + " &middot; fold scores</div>" +
      '<div class="row">' +
      selected.cv.f1.folds
        .map(function (fold, index) {
          return '<span class="chip">Fold ' + (index + 1) + " <b>" + score(fold) + "</b></span>";
        })
        .join("") +
      "</div></div>" +

      '<div class="card lift"><div class="card-head"><div><div class="card-title">Selected model</div>' +
      '<div class="card-sub">Chosen by ' + esc(models.selection_basis) + "</div></div>" +
      '<span class="badge blue">Auto-selected</span></div>' +
      '<div class="row"><span class="acronym" style="--acronym:' + modelColor(selectedKey) + '">' +
      esc(selected.acronym) + "</span><div><div class=\"strong\">" + esc(selected.name) + "</div>" +
      '<div class="tiny muted">' + esc(selected.family) + "</div></div></div>" +
      selectedScores +
      '<p class="tiny muted mt-2">Best CV AUC across all models is ' + score(bestCvAuc) +
      ", which is close to chance on this synthetic sample.</p>" +
      '<a class="btn ghost sm mt-2" href="#/models">Open model comparison ' + icon("arrowRight") + "</a></div></div>" +

      '<div class="grid split-2-1 mt-2">' +
      '<div class="card lift"><div class="card-head"><div><div class="card-title">Recent model assessments</div>' +
      '<div class="card-sub">Saved privately in this browser</div></div>' +
      (history.length ? '<a class="card-link" href="#/history">View all</a>' : "") + "</div>" +
      recent + "</div>" +

      '<div class="card lift"><div class="card-head"><div><div class="card-title">Cohort composition</div>' +
      '<div class="card-sub">Target distribution across all records</div></div></div>' +
      '<div class="donut-wrap">' +
      donut(
        [
          { value: positives, color: "#dc2626" },
          { value: negatives, color: "#2563eb" },
        ],
        pctRaw(prevalence, 1),
        "heart disease"
      ) +
      '<div class="donut-legend">' +
      '<div class="donut-row"><span class="legend-swatch" style="--swatch:#dc2626"></span>Heart disease <b>' + positives + "</b></div>" +
      '<div class="donut-row"><span class="legend-swatch" style="--swatch:#2563eb"></span>No heart disease <b>' + negatives + "</b></div>" +
      '<div class="donut-row"><span class="legend-swatch" style="--swatch:#64748b"></span>Total records <b>' + profile.shape.rows + "</b></div>" +
      "</div></div>" +
      '<a class="btn ghost sm mt-2" href="#/dataset">Inspect the dataset ' + icon("arrowRight") + "</a></div></div>" +

      '<div class="callout warn mt-2" style="margin-bottom:6px">' + icon("alert") + " <b>Interpretation note.</b> " +
      esc(models.signal_assessment.interpretation) + "</div>" +
      "</div>"
    );
  }

  /* ======================================================================
     Prediction page
     ====================================================================== */
  const DEFAULT_PATIENT = {
    age: 55,
    blood_pressure: 133,
    cholesterol: 222,
    bmi: 29.2,
    physical_activity: 2,
    stress_level: 5,
    sex: "Female",
    smoker: "No",
    diabetes: "No",
    family_history: "No",
  };

  function requiredMarkHTML() {
    return '<span class="required-mark" aria-hidden="true"> *</span>';
  }

  function numericField(item, value) {
    const hint = item.name === "bmi"
      ? "Manual entry. Observed " + item.observed_min + "&ndash;" + item.observed_max +
        " " + esc(item.unit) + ". The guided assessment calculates BMI from height and weight."
      : "Observed " + item.observed_min + "&ndash;" + item.observed_max + " " + esc(item.unit);
    return (
      '<div class="field" data-field="' + item.name + '">' +
      '<label class="field-label" for="f-' + item.name + '">' +
      '<span class="label-text">' + esc(item.label) + requiredMarkHTML() + "</span>" +
      '<span class="field-unit">' + esc(item.unit) + "</span></label>" +
      '<input type="number" id="f-' + item.name + '" name="' + item.name + '" ' +
      'min="' + item.min + '" max="' + item.max + '" step="' + item.step + '" ' +
      'value="' + esc(value) + '" inputmode="decimal" required ' +
      'aria-describedby="f-' + item.name + '-hint f-' + item.name + '-error" />' +
      '<div class="field-hint" id="f-' + item.name + '-hint">' + hint + "</div>" +
      '<div class="field-error" id="f-' + item.name + '-error" role="alert"></div></div>'
    );
  }

  function categoricalField(item, value) {
    const options = item.options
      .map(function (option, index) {
        return (
          "<label><input type=\"radio\" name=\"" + item.name + "\" value=\"" + esc(option) + "\"" +
          (String(value) === option ? " checked" : "") + (index === 0 ? " required" : "") +
          " /><span>" + esc(option) + "</span></label>"
        );
      })
      .join("");
    return (
      '<fieldset class="field" data-field="' + item.name + '" ' +
      'aria-describedby="f-' + item.name + '-error">' +
      '<legend class="field-label"><span class="label-text">' + esc(item.label) +
      requiredMarkHTML() + "</span></legend>" +
      '<div class="segmented">' + options + "</div>" +
      '<div class="field-error" id="f-' + item.name + '-error" role="alert"></div></fieldset>'
    );
  }

  function renderPredict() {
    const models = APP.data.models;
    const schema = models.feature_schema;
    const key = selectedModelKey();
    const model = modelByKey(key) || models.models[models.model_order[0]];
    const values = Object.assign({}, DEFAULT_PATIENT, APP.ui.lastPatient || {});

    const numericFields = schema.numeric
      .map(function (item) {
        return numericField(item, values[item.name]);
      })
      .join("");
    const categoricalFields = schema.categorical
      .map(function (item) {
        return categoricalField(item, values[item.name]);
      })
      .join("");

    const options = models.model_order
      .map(function (optionKey) {
        const option = models.models[optionKey];
        return (
          '<option value="' + optionKey + '"' + (optionKey === key ? " selected" : "") + ">" +
          esc(option.name) + " &middot; " + esc(option.acronym) + "</option>"
        );
      })
      .join("");

    const resultHtml = APP.ui.result
      ? predictionResultHTML(APP.ui.result, APP.ui.assessmentVerification || null)
      : '<div class="card lift"><div class="empty" style="padding:36px 18px">' +
        '<div class="empty-icon">' + icon("stethoscope") + "</div>" +
        "<h3>No assessment yet</h3>" +
        "<p>Complete the patient profile, then run a prediction to see the model score, explanation type and rule-based input flags.</p>" +
        '<span class="pill mt-2" style="margin-top:14px">Decision rule: score &ge; 0.50</span></div></div>';

    return (
      '<div class="page">' +
      '<div class="page-head"><div><span class="eyebrow">Model assessment</span>' +
      '<h1 class="mt-1">Estimate a model score for heart-disease classification</h1>' +
      "<p>Score one patient with the selected verified classifier. All values follow the published feature schema.</p></div>" +
      '<div class="page-actions"><span class="pill">' + icon("shield") + " Score &ge; 0.50 decision rule</span>" +
      '<a class="btn ghost" href="#/models">View models</a>' +
      '<button type="button" class="btn primary sm" data-action="assessment-open">' + icon("user") + " Guided assessment</button></div></div>" +

      '<div class="callout mt-2" role="note">' + icon("shield") +
      " <b>Privacy and data handling.</b> Do not enter real patient-identifiable or confidential medical information. " +
      "The ten health features you submit for a prediction are sent to this application's prediction API for scoring; that API is stateless and does not save them. " +
      "Accounts and model assessment history are stored in this browser and are not encrypted. Model scores are experimental and are not a substitute for a qualified clinician.</div>" +

      '<div class="callout warn mt-2 tiny" role="note">' + icon("alert") +
      " <b>Measurement verification.</b> Direct entry does not record whether blood pressure and cholesterol were professionally measured. " +
      "Treat manually entered values as unverified; use the guided assessment to record the measurement source and acknowledgement.</div>" +

      '<div class="callout mt-2 tiny" role="note">' + icon("table") +
      " <b>Feature assumptions.</b> Blood pressure is treated as systolic mmHg and cholesterol as total serum mg/dL. " +
      "The source workbook has no separate clinical data dictionary, so these meanings are application interpretations, not independently verified definitions. " +
      "The guided stress questionnaire is an application-defined approximation and has not been clinically validated.</div>" +

      '<div class="predict-grid">' +
      '<div class="stack">' +
      '<form id="predictForm" novalidate><div class="card lift">' +
      '<div class="card-head"><div><div class="card-title">Patient characteristics</div>' +
      '<div class="card-sub">Ten clinical inputs &middot; numerical and categorical</div></div>' +
      '<span class="badge blue">10 features</span></div>' +
      '<div class="form-section-title">Vital measurements</div>' +
      '<div class="form-grid">' + numericFields + "</div>" +
      '<div class="form-section-title">Clinical history</div>' +
      '<div class="form-grid">' + categoricalFields + "</div>" +
      '<div class="row mt-3" style="justify-content:space-between">' +
      '<p class="tiny muted" style="max-width:340px">Values outside the observed range are accepted within the schema limits. ' +
      "This prototype does not provide medical advice.</p>" +
      '<div class="row"><button type="button" class="btn ghost" data-action="prefill">Use cohort averages</button>' +
      '<button type="submit" class="btn primary" id="predictSubmit">' + icon("pulse") + " Score model</button></div>" +
      "</div></div></form>" +

      '<div class="card lift desktop-only"><div class="card-head"><div>' +
      '<div class="card-title">How the score is produced</div>' +
      '<div class="card-sub">Parity-verified inference &middot; no retraining</div></div>' +
      '<span class="badge gray">3 steps</span></div>' +
      '<div class="timeline">' +
      '<div class="timeline-item"><span class="timeline-num">01</span><div>' +
      '<div class="timeline-title">Preprocess</div><div class="timeline-detail">' +
      "Six numerical inputs are standardised and four categorical fields one-hot encoded using training parameters." +
      "</div></div></div>" +
      '<div class="timeline-item"><span class="timeline-num">02</span><div>' +
      '<div class="timeline-title">Score</div><div class="timeline-detail">' +
      "The saved " + esc(model.name) + " pipeline returns a positive-class model score for this profile." +
      "</div></div></div>" +
      '<div class="timeline-item"><span class="timeline-num">03</span><div>' +
      '<div class="timeline-title">Decide</div><div class="timeline-detail">' +
      "A score &ge; 0.50 sets the model classification to positive; the same rule produced the published test metrics." +
      "</div></div></div></div>" +
      '<div class="callout mt-2 tiny">The API replays the saved artifact over the published arithmetic. ' +
      "Nothing is trained inside the serverless function. Scores are model outputs, not calibrated clinical probabilities.</div></div>" +
      "</div>" +
      '<div class="predict-side">' +
      '<div class="card model-picker lift"><div class="card-head"><div>' +
      '<div class="card-title">Model</div><div class="card-sub">Choose the classifier for this assessment</div></div>' +
      '<span class="badge gray">4 verified</span></div>' +
      '<label class="field-label" for="modelSelect">Classifier</label>' +
      '<select class="select" id="modelSelect">' + options + "</select>" +
      '<div class="model-meta" id="modelMeta">' + modelMetaHTML(key) + "</div>" +
      '<div class="callout mt-2 tiny">Every model uses the same ten inputs, the same preprocessing and the same ' +
      "score &ge; 0.50 classification rule.</div></div>" +
      '<div id="predictionOutput" role="region" aria-label="Model result">' + resultHtml + "</div>" +
      "</div></div>" +

      '<div class="callout mt-2" style="margin-bottom:6px">' + icon("alert") +
      " <b>Prototype notice.</b> Model scores are produced by classifiers trained on a synthetic cohort. " +
      "Discrimination is close to chance, scores are not calibrated clinical probabilities, and results must not guide clinical care.</div>" +
      "</div>"
    );
  }

  function modelMetaHTML(key) {
    const model = modelByKey(key);
    if (!model) return "";
    return (
      '<span class="chip"><span class="dot" style="--dot:' + modelColor(key) + '"></span>' +
      esc(model.family) + "</span>" +
      '<span class="chip">CV F1 (pos.) <b>' + score(model.cv.f1.mean) + "</b></span>" +
      '<span class="chip">Test ROC-AUC <b>' + score(model.metrics.roc_auc) + "</b></span>"
    );
  }

  function updatePredictModel(key) {
    APP.ui.selectedModel = key;
    const box = $("#modelMeta");
    if (box) box.innerHTML = modelMetaHTML(key);
  }

  function readPredictForm() {
    const form = $("#predictForm");
    const schema = APP.data.models.feature_schema;
    const patient = {};
    let valid = true;
    let firstBad = null;

    schema.numeric.forEach(function (item) {
      const input = form.querySelector('[name="' + item.name + '"]');
      if (!input) return;
      const field = input.closest(".field");
      const errorBox = field ? field.querySelector(".field-error") : null;
      const raw = String(input.value || "").trim();
      const value = Number(raw);
      let message = "";
      if (raw === "") {
        message = "Required.";
      } else if (!Number.isFinite(value)) {
        message = "Enter a number.";
      } else if (value < item.min || value > item.max) {
        message = "Use " + item.min + "\u2013" + item.max + " " + item.unit + ".";
      }
      if (field) field.classList.toggle("invalid", Boolean(message));
      if (errorBox) errorBox.textContent = message;
      input.setAttribute("aria-invalid", message ? "true" : "false");
      if (message) {
        valid = false;
        if (!firstBad) firstBad = input;
      } else {
        patient[item.name] = value;
      }
    });

    schema.categorical.forEach(function (item) {
      const field = form.querySelector('[data-field="' + item.name + '"]');
      const checked = form.querySelector('input[name="' + item.name + '"]:checked');
      const errorBox = field ? field.querySelector(".field-error") : null;
      if (field) field.classList.toggle("invalid", !checked);
      if (errorBox) errorBox.textContent = checked ? "" : "Choose an option.";
      if (field) field.setAttribute("aria-invalid", checked ? "false" : "true");
      if (checked) {
        patient[item.name] = checked.value;
      } else {
        valid = false;
        if (!firstBad) firstBad = field ? (field.querySelector("input") || field) : null;
      }
    });

    return { valid: valid, patient: patient, firstBad: firstBad };
  }

  function patientSummary(patient) {
    if (!patient) return "";
    return [
      patient.age + " yrs",
      patient.sex,
      patient.blood_pressure + " mmHg",
      patient.cholesterol + " mg/dL",
      patient.bmi + " kg/m\u00b2",
    ].join(" \u00b7 ");
  }

  function driverLabel(name) {
    return String(name || "")
      .replace(/_/g, " ")
      .replace(/\b\w/g, function (letter) {
        return letter.toUpperCase();
      });
  }

  function predictionResultHTML(payload, verification) {
    const positive = Number(payload.prediction) === 1;
    const probability = Number(payload.probability) || 0;
    const band = payload.risk_band || {};
    const drivers = payload.drivers || [];
    const indicators = payload.clinical_indicators || [];
    const warnings = payload.warnings || [];
    const comparison = payload.comparison || {};
    const maxStrength = drivers.reduce(function (max, item) {
      return Math.max(max, Number(item.strength) || 0);
    }, 0);

    const warningHtml = warnings.length
      ? '<div class="warning-list">' +
        warnings
          .map(function (warning) {
            return '<div class="warning-item">' + esc(warning) + "</div>";
          })
          .join("") +
        "</div>"
      : "";

    const driverBasis = drivers.length ? drivers[0].basis : "unavailable";
    const driverHeading = driverBasis === "patient_contribution"
      ? "Patient-specific explanation"
      : driverBasis === "global_importance"
        ? "Global feature importance"
        : "Explanation unavailable";
    const driverIntro = driverBasis === "patient_contribution"
      ? "These coefficient-based contributions describe how the supplied values influenced this model's score. They are not medical causes."
      : driverBasis === "global_importance"
        ? "These are model-level importance values, not patient-specific contributions or causal effects."
        : "No supported per-patient feature explanation is available for this model.";
    const driverHtml = drivers.length
      ? drivers
          .map(function (driver) {
            const strength = Number(driver.strength) || 0;
            const width = maxStrength ? clamp((strength / maxStrength) * 100, 4, 100) : 4;
            const colour =
              driver.impact === "increases"
                ? "#dc2626"
                : driver.impact === "decreases"
                ? "#2563eb"
                : "#64748b";
            const tag =
              driver.impact === "increases"
                ? "toward positive score"
                : driver.impact === "decreases"
                ? "toward negative score"
                : "global association";
            return (
              '<div class="driver"><div class="driver-head"><span>' + esc(driverLabel(driver.feature)) +
              ' <span class="tiny muted">' + tag + "</span></span><b>" + strength.toFixed(3) + "</b></div>" +
              '<div class="driver-track"><div class="driver-fill" style="width:' + width.toFixed(1) +
              "%;--driver:" + colour + '"></div></div></div>'
            );
          })
          .join("")
      : '<p class="tiny muted">No supported per-patient explanation is available for this model.</p>';

    const indicatorHtml = indicators.length
      ? '<div class="row" style="margin-top:6px">' +
        indicators
          .map(function (item) {
            const severity = item.severity || "moderate";
            const colour = severity === "high" ? "#dc2626" : severity === "moderate" ? "#b45309" : "#2563eb";
            return (
              '<span class="chip" title="' + esc(item.detail || "") + '"><span class="dot" style="--dot:' +
              colour + '"></span>' + esc(item.label) + "</span>"
            );
          })
          .join("") +
        "</div>"
      : '<p class="tiny muted">No rule-based input flags were triggered at these values.</p>';

    const comparisonRows = Object.keys(comparison)
      .map(function (key) {
        const item = comparison[key];
        const active = item.name === payload.model_name;
        return (
          "<tr><td class=\"model-cell\"><span class=\"cell-dot\" style=\"--dot:" + modelColor(key) + '"></span>' +
          esc(item.name) + (active ? ' <span class="badge blue">scored</span>' : "") + "</td>" +
          '<td class="num">' + pct(item.probability) + "</td>" +
          "<td>" + (Number(item.prediction) === 1
            ? '<span class="badge red">Positive</span>'
            : '<span class="badge blue">Negative</span>') + "</td></tr>"
        );
      })
      .join("");

    const classificationLabel = positive
      ? "Model classification: Positive"
      : "Model classification: Negative";
    const classificationSub = positive
      ? "The model classified this assessment as positive."
      : "The model classified this assessment as negative.";
    const verificationHtml = verification
      ? assessmentVerificationNotice(verification)
      : directEntryVerificationNotice();

    return (
      '<div class="result-card">' +
      '<div class="result-top"><span class="label">Assessment result</span>' +
      '<span class="badge blue">' + esc(payload.model_name || "") + "</span></div>" +
      '<div class="result-body">' + warningHtml +
      verificationHtml +
      '<div class="result-status ' + (positive ? "positive" : "negative") + '">' +
      '<span class="result-status-icon">' + icon(positive ? "alert" : "gauge") + "</span>" +
      "<div><div class=\"result-status-title\">" + classificationLabel + "</div>" +
      '<div class="result-status-sub">' + classificationSub + " &middot; " +
      esc(band.label || "") + "</div></div></div>" +
      '<div class="result-prob"><b>' + pct(probability) + "</b><span>model output score (positive class)</span></div>" +
      '<div class="meter ' + (positive ? "positive" : "negative") + '">' +
      '<span data-w="' + (probability * 100).toFixed(1) + '%" style="width:0%"></span></div>' +
      '<div class="meter-legend"><span>0%</span><span>0.50 decision threshold</span><span>100%</span></div>' +
      '<div class="prob-pair">' +
      '<div class="prob-box risk"><div class="k">Positive-class model score</div><div class="v">' + pct(probability) + "</div></div>" +
      '<div class="prob-box safe"><div class="k">Negative-class model score</div><div class="v">' + pct(1 - probability) + "</div></div>" +
      "</div>" +
      '<p class="risk-note">' + esc(band.description || "") + "</p>" +
      '<p class="tiny muted" style="line-height:1.6">The displayed score is generated by an experimental machine-learning model. It is not a clinically calibrated probability and should not be interpreted as an individual\'s actual medical risk. The score categories use demonstration boundaries (0.35 and 0.65) selected for this application; they are not clinically validated risk categories.</p>' +
      '<div class="result-section"><h4>' + driverHeading + "</h4>" +
      '<p class="tiny muted" style="margin-bottom:8px">' + driverIntro + "</p>" + driverHtml + "</div>" +
      '<div class="result-section"><h4>Input-profile flags (rule-based)</h4>' + indicatorHtml +
      '<p class="tiny muted" style="margin-top:8px">These flags use common reference thresholds and are independent of the model score. They are not model attribution, are not validated for this prototype and require qualified clinical review.</p></div>' +
      '<div class="result-section"><h4>Comparison across models</h4>' +
      '<div class="table-wrap mt-2"><table class="table" style="min-width:0"><thead><tr>' +
      "<th>Model</th><th class=\"num\">Model score</th><th>Model classification</th></tr></thead><tbody>" +
      comparisonRows + "</tbody></table></div></div>" +
      healthGuidanceHTML(payload, verification) +
      '<div class="result-section"><div class="row" style="justify-content:space-between">' +
      '<button type="button" class="btn green sm" data-action="download-result">' + icon("download") +
      " Download result</button>" +
      '<button type="button" class="btn ghost sm" data-action="reset-assessment">New assessment</button>' +
      "</div></div>" +
      "</div></div>"
    );
  }

  function setPredictBusy(busy) {
    const button = $("#predictSubmit");
    const output = $("#predictionOutput");
    if (output) output.setAttribute("aria-busy", busy ? "true" : "false");
    if (!button) return;
    if (busy) {
      button.disabled = true;
      button.dataset.label = button.innerHTML;
      button.textContent = "Scoring patient\u2026";
    } else {
      button.disabled = false;
      if (button.dataset.label) {
        button.innerHTML = button.dataset.label;
        delete button.dataset.label;
      }
    }
  }

  async function handlePredictSubmit(event) {
    event.preventDefault();
    if (APP.ui.predicting) return;
    if (expireSessionIfNeeded()) return;

    const read = readPredictForm();
    if (!read.valid) {
      toast("Please correct the highlighted fields.", "error");
      if (read.firstBad && read.firstBad.focus) read.firstBad.focus();
      return;
    }

    const select = $("#modelSelect");
    const key = (select && select.value) || selectedModelKey();
    updatePredictModel(key);
    APP.ui.predicting = true;
    APP.ui.result = null;
    const output = $("#predictionOutput");
    if (output) {
      output.innerHTML =
        '<div class="card lift"><div class="boot" style="padding:34px 12px">' +
        '<div class="boot-mark"></div><div><h1 style="font-size:15px">Scoring patient</h1>' +
        '<p>Applying the verified pipeline for ' + esc(modelName(key)) + "\u2026</p></div></div></div>";
    }
    setPredictBusy(true);

    try {
      const response = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: key, patient: read.patient }),
      });
      const payload = await response.json();

      if (!response.ok || !payload.ok) {
        const message =
          (payload.error || "The prediction request failed.") +
          (payload.errors && payload.errors.length ? " " + payload.errors.join(" ") : "") +
          (payload.warnings && payload.warnings.length ? " " + payload.warnings.join(" ") : "");
        if (output) output.innerHTML = '<div class="error-item">' + esc(message) + "</div>";
        toast("Prediction failed.", "error");
        return;
      }

      APP.ui.result = payload;
      APP.ui.lastPatient = read.patient;
      APP.ui.selectedModel = key;
      APP.ui.assessmentVerification = null;

      const record = {
        id: "p_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        at: new Date().toISOString(),
        model: key,
        modelName: payload.model_name || modelName(key),
        probability: payload.probability,
        prediction: payload.prediction,
        label: payload.label,
        riskKey: (payload.risk_band && payload.risk_band.key) || "",
        riskLabel: (payload.risk_band && payload.risk_band.label) || "",
        patient: read.patient,
      };
      const saved = addHistory(record);
      APP.ui.resultRecordId = saved ? record.id : null;

      if (output) output.innerHTML = predictionResultHTML(payload);
      playAnimations();
      if (!saved) {
        toast(
          "Prediction completed, but it could not be saved to history. Check browser storage settings.",
          "error"
        );
      } else {
        toast(
          Number(payload.prediction) === 1
            ? "Assessment saved. Model classification: positive."
            : "Assessment saved. Model classification: negative.",
          Number(payload.prediction) === 1 ? "error" : "success"
        );
      }
      if (window.innerWidth < 1024 && output) {
        output.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } catch (error) {
      if (output) {
        output.innerHTML =
          '<div class="error-item">The prediction service could not be reached. ' +
          "When running locally, start the full preview server so /api/predict is available.</div>";
      }
      toast("Prediction service unavailable.", "error");
    } finally {
      APP.ui.predicting = false;
      setPredictBusy(false);
    }
  }

  function prefillAverages() {
    const form = $("#predictForm");
    if (!form) return;
    APP.data.models.feature_schema.numeric.forEach(function (item) {
      const input = form.querySelector('[name="' + item.name + '"]');
      if (input) input.value = item.median;
      const field = input && input.closest(".field");
      if (field) field.classList.remove("invalid");
    });
    $$(".field.invalid", form).forEach(function (field) {
      field.classList.remove("invalid");
    });
    toast("Cohort medians applied.");
  }

  function resetAssessment() {
    const output = $("#predictionOutput");
    APP.ui.result = null;
    APP.ui.lastPatient = null;
    APP.ui.resultRecordId = null;
    if (output) {
      output.innerHTML =
        '<div class="card lift"><div class="empty" style="padding:36px 18px">' +
        '<div class="empty-icon">' + icon("stethoscope") + "</div>" +
        "<h3>No assessment yet</h3>" +
        "<p>Adjust the patient profile and run a new prediction.</p></div></div>";
    }
    const form = $("#predictForm");
    if (form) {
      $$(".field.invalid", form).forEach(function (field) {
        field.classList.remove("invalid");
      });
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ======================================================================
     Guided patient health assessment
     Extends the existing prediction workflow with a multi-step, guided
     assessment that collects the same ten model features, tracks measurement
     verification status, and runs the existing prediction pipeline.
     ====================================================================== */
  const ASSESS_STEPS = [
    { key: "personal", title: "Personal information", sub: "Age and biological sex" },
    { key: "history", title: "Medical & family history", sub: "Diabetes and family heart disease history" },
    { key: "lifestyle", title: "Lifestyle", sub: "Smoking status and physical activity" },
    { key: "blood_pressure", title: "Blood pressure", sub: "How was your blood pressure measured?" },
    { key: "cholesterol", title: "Cholesterol", sub: "How was your cholesterol measured?" },
    { key: "measurements", title: "Weight & height", sub: "Body mass index is calculated from your measurements" },
    { key: "stress", title: "Stress assessment", sub: "Short self-assessment questionnaire" },
    { key: "review", title: "Assessment review", sub: "Review your entries before scoring" },
  ];

  const ASSESS_SCHEMA = [
    { name: "age", label: "Age", unit: "years", type: "numeric", stepKey: "personal", source: "user-reported", min: 18, max: 100, step: 1, observed_min: 30, observed_max: 79 },
    { name: "sex", label: "Sex", type: "categorical", options: ["Female", "Male"], stepKey: "personal", source: "user-reported" },
    { name: "diabetes", label: "Diabetes", type: "categorical", options: ["No", "Yes"], stepKey: "history", source: "user-reported" },
    { name: "family_history", label: "Family history of heart disease", type: "categorical", options: ["No", "Yes"], stepKey: "history", source: "user-reported" },
    { name: "smoker", label: "Smoking status", type: "categorical", options: ["No", "Yes"], stepKey: "lifestyle", source: "user-reported" },
    { name: "physical_activity", label: "Physical activity", unit: "sessions / week", type: "numeric", stepKey: "lifestyle", source: "user-reported", min: 0, max: 7, step: 1, observed_min: 0, observed_max: 4 },
    { name: "blood_pressure", label: "Blood pressure", unit: "mmHg", type: "source-measured", stepKey: "blood_pressure", min: 70, max: 250, step: 1, observed_min: 90, observed_max: 179 },
    { name: "cholesterol", label: "Cholesterol", unit: "mg/dL", type: "source-measured", stepKey: "cholesterol", min: 100, max: 600, step: 1, observed_min: 150, observed_max: 299 },
    { name: "height", label: "Height", unit: "cm", type: "numeric", stepKey: "measurements", source: "user-reported", min: 50, max: 250, step: 0.1, hint: "Enter height in centimetres (50\u2013250 cm)." },
    { name: "weight", label: "Weight", unit: "kg", type: "numeric", stepKey: "measurements", source: "user-reported", min: 20, max: 250, step: 0.1, hint: "Enter weight in kilograms (20\u2013250 kg)." },
    { name: "bmi", label: "Body mass index (BMI)", unit: "kg/m&sup2;", type: "calculated", stepKey: "measurements", source: "system-calculated" },
    { name: "stress_level", label: "Stress level", unit: "score (1-10)", type: "calculated", stepKey: "stress", source: "questionnaire-derived" },
  ];

  // The published model bounds for BMI. These are validation limits only:
  // BMI is never clipped, capped or replaced.
  const BMI_MIN = 10;
  const BMI_MAX = 60;

  // Only these ten names are model features. Height and weight are collected
  // solely to calculate BMI and must not be sent to the prediction API.
  const MODEL_FEATURE_NAMES = [
    "age", "blood_pressure", "cholesterol", "bmi", "physical_activity",
    "stress_level", "sex", "smoker", "diabetes", "family_history",
  ];

  const BP_SOURCES = [
    { key: "professional", label: "Professionally measured", note: "Reading from a hospital, clinic, pharmacy or qualified healthcare professional." },
    { key: "self", label: "Self-measured", note: "Reading from a personal blood pressure monitor. Labelled as self-measured and unverified." },
    { key: "unknown", label: "Unknown or not tested", note: "You do not know your blood pressure or have never had it measured." },
  ];
  const CHOLESTEROL_SOURCES = [
    { key: "laboratory", label: "Laboratory tested", note: "Result from a laboratory or healthcare provider (lipid profile). Labelled as laboratory reported." },
    { key: "self", label: "Self-reported / unverified", note: "You have a value but cannot confirm it was obtained or verified through a laboratory or healthcare facility." },
    { key: "unknown", label: "Unknown or not tested", note: "You do not know your cholesterol level or have never had a cholesterol test." },
  ];

  function assessmentState() {
    return APP.ui.assessment;
  }

  function assessmentGet(fieldName) {
    const sections = assessmentState().sections || {};
    for (const key of Object.keys(sections)) {
      const sec = sections[key];
      if (sec && sec[fieldName] !== undefined) return sec[fieldName];
    }
    return undefined;
  }

  function assessmentSet(fieldName, value) {
    const state = assessmentState();
    state.sections = state.sections || {};
    let owner = null;
    for (const s of ASSESS_SCHEMA) {
      if (s.name === fieldName) { owner = s.stepKey; break; }
    }
    // Stress answers are an auxiliary array used to derive stress_level.
    if (fieldName === "stress_selections") owner = "stress";
    if (!owner) return;
    state.sections[owner] = state.sections[owner] || {};
    state.sections[owner][fieldName] = value;
  }

  function assessmentValueFor(fieldName) {
    const stored = assessmentGet(fieldName);
    if (stored === null || stored === undefined) return null;
    if (typeof stored === "object" && !Array.isArray(stored)) {
      return stored.value !== undefined ? stored.value : null;
    }
    return stored;
  }

  function assessmentSourceFor(fieldName) {
    const stored = assessmentGet(fieldName);
    return stored && stored.source ? stored.source : null;
  }

  function sourceBadgeClass(source) {
    if (source === "professional" || source === "laboratory") return "professional";
    if (source === "self") return "self";
    return "unknown";
  }

  function sourceLabel(source) {
    if (source === "professional") return "Professionally measured";
    if (source === "laboratory") return "Laboratory reported";
    if (source === "self") return "Self-reported / unverified";
    if (source === "system-calculated") return "System calculated";
    if (source === "questionnaire-derived") return "Questionnaire derived";
    if (source === "user-reported") return "User-reported";
    return "Not provided";
  }

  function calculateBMI(heightCm, weightKg) {
    const h = Number(heightCm);
    const w = Number(weightKg);
    if (!Number.isFinite(h) || !Number.isFinite(w) || h <= 0 || w <= 0) return null;
    if (h < 50 || h > 250 || w < 20 || w > 250) return null;
    // BMI = weight (kg) / height (m)^2. The value is returned unchanged
    // (subject to rounding for display) even when it falls outside the
    // model-supported range; it is never clipped, capped or replaced.
    const heightM = h / 100;
    return Math.round((w / (heightM * heightM)) * 100) / 100;
  }

  function bmiIsSupported(bmi) {
    const value = Number(bmi);
    return Number.isFinite(value) && value >= BMI_MIN && value <= BMI_MAX;
  }

  function bmiOutsideMessage(bmi, unit) {
    const value = Number(bmi).toFixed(2);
    const verification = unit === "ftin"
      ? "Verify the height in feet and inches and the weight in kilograms."
      : "Verify that height is in centimetres and weight is in kilograms.";
    return "The calculated BMI is " + value + " kg/m\u00b2. The model supports BMI between " +
      BMI_MIN + " and " + BMI_MAX + " kg/m\u00b2. " + verification + " " +
      "If the measurements are correct, the current prediction model cannot reliably process this BMI.";
  }

  function bmiHintState(height, weight, bmi, unit) {
    const isFtIn = unit === "ftin";
    const h = Number(height);
    const w = Number(weight);
    const hasBoth = height !== null && height !== "" && weight !== null && weight !== "" &&
      Number.isFinite(h) && Number.isFinite(w) && h > 0 && w > 0;
    if (!hasBoth) {
      return {
        tone: "muted",
        text: isFtIn
          ? "Enter height in feet and inches and weight in kilograms to calculate BMI."
          : "Enter height in centimetres and weight in kilograms to calculate BMI.",
      };
    }
    if (h < 50 || h > 250 || w < 20 || w > 250) {
      return {
        tone: "error",
        text: isFtIn
          ? "Height must be between 50 and 250 cm (about 1 ft 8 in to 8 ft 2 in), and weight between 20 and 250 kg. Verify the measurements."
          : "Height must be between 50 and 250 cm and weight between 20 and 250 kg. Verify the measurements.",
      };
    }
    if (bmi === null) {
      return { tone: "error", text: "Height and weight could not be used to calculate BMI. Verify the measurements." };
    }
    if (!bmiIsSupported(bmi)) {
      return { tone: "error", text: bmiOutsideMessage(bmi, unit) };
    }
    if (h < 120 || h > 220 || w < 30 || w > 200) {
      return {
        tone: "warn",
        text: isFtIn
          ? "This measurement combination is unusual for the adult cohort. Verify the height in feet/inches and the weight in kilograms."
          : "This measurement combination is unusual for the adult cohort. Verify that height is in cm and weight is in kg.",
      };
    }
    return { tone: "muted", text: "BMI = weight (kg) \u00f7 [height (m)]\u00b2. Labelled as system-calculated." };
  }

  function ftInToCm(feet, inches) {
    const f = Number(feet);
    const i = Number(inches);
    if (!Number.isFinite(f) || !Number.isFinite(i)) return null;
    if (f < 0 || i < 0 || i > 11) return null;
    return Math.round((f * 30.48 + i * 2.54) * 100) / 100;
  }

  function cmToFtIn(cm) {
    const totalInches = Number(cm) / 2.54;
    if (!Number.isFinite(totalInches) || totalInches <= 0) return null;
    const feet = Math.floor(totalInches / 12);
    const inches = Math.round((totalInches - feet * 12) * 100) / 100;
    return { feet: feet, inches: inches };
  }

  function formatCmValue(cm) {
    const value = Number(cm);
    if (!Number.isFinite(value)) return "";
    return value.toFixed(2).replace(/\.?0+$/, "");
  }

  function formatHeightFtIn(cm) {
    const parts = cmToFtIn(cm);
    if (!parts) return "";
    return parts.feet + " ft " + parts.inches + " in";
  }

  function syncAssessmentBmi() {
    const bmi = calculateBMI(assessmentValueFor("height"), assessmentValueFor("weight"));
    assessmentSet("bmi", { source: "system-calculated", value: bmi });
    return bmi;
  }

  function bmiBand(bmi) {
    if (bmi === null || bmi === undefined) return "Not calculated";
    if (bmi < 18.5) return "Underweight";
    if (bmi < 25) return "Healthy weight";
    if (bmi < 30) return "Overweight";
    return "Obese";
  }

  function calculateStress(selections) {
    if (!Array.isArray(selections) || selections.length < 3) return null;
    const values = selections.slice(0, 3).map(Number);
    if (values.some(function (value) { return !Number.isFinite(value); })) return null;
    const avg = values.reduce(function (a, b) { return a + b; }, 0) / 3;
    return Math.round((avg - 1) / 4 * 9 + 1);
  }

  function validateAssessmentNumeric(input, item) {
    if (!input || !item) return;
    const field = input.closest(".field");
    const errorBox = field ? field.querySelector(".field-error") : null;
    const raw = String(input.value || "").trim();
    let message = "";
    if (raw !== "") {
      const value = Number(raw);
      if (!Number.isFinite(value)) message = "Enter a number.";
      else if (value < item.min || value > item.max) {
        const unit = item.unit ? " " + item.unit.replace(/&sup2;/g, "\u00b2") : "";
        message = "Use " + item.min + "\u2013" + item.max + unit + ".";
      }
    }
    if (field) field.classList.toggle("invalid", Boolean(message));
    if (errorBox) errorBox.textContent = message;
  }

  function fieldInputHTML(item, value) {
    const inputName = "assess-" + item.name;
    const inputId = "assess-" + item.name;
    const curValue = value !== null && value !== undefined ? esc(value) : "";
    if (item.type === "numeric") {
      return (
        '<div class="field" data-field="' + esc(inputName) + '">' +
        '<label class="field-label" for="' + esc(inputId) + '">' +
        '<span class="label-text">' + esc(item.label) + requiredMarkHTML() + "</span>" +
        '<span class="field-unit">' + esc(item.unit) + "</span></label>" +
        '<input type="number" id="' + esc(inputId) + '" name="' + esc(inputName) + '" ' +
        'min="' + item.min + '" max="' + item.max + '" step="' + item.step + '" ' +
        'value="' + curValue + '" inputmode="decimal" required ' +
        'aria-describedby="' + esc(inputId) + '-hint ' + esc(inputId) + '-error" />' +
        '<div class="field-hint" id="' + esc(inputId) + '-hint">' +
        (item.hint
          ? esc(item.hint)
          : "Observed range " + (item.observed_min !== undefined ? item.observed_min : item.min) + "&ndash;" +
            (item.observed_max !== undefined ? item.observed_max : item.max) + " " + esc(item.unit)) +
        "</div>" +
        '<div class="field-error" id="' + esc(inputId) + '-error" role="alert"></div></div>'
      );
    }
    if (item.type === "categorical") {
      const options = item.options.map(function (option, index) {
        return (
          "<label><input type=\"radio\" name=\"" + esc(inputName) + "\" value=\"" + esc(option) + "\"" +
          (String(value) === option ? " checked" : "") + (index === 0 ? " required" : "") +
          " /><span>" + esc(option) + "</span></label>"
        );
      }).join("");
      return (
        '<fieldset class="field" data-field="' + esc(inputName) + '" ' +
        'aria-describedby="' + esc(inputId) + '-error">' +
        '<legend class="field-label"><span class="label-text">' + esc(item.label) +
        requiredMarkHTML() + "</span></legend>" +
        '<div class="segmented">' + options + "</div>" +
        '<div class="field-error" id="' + esc(inputId) + '-error" role="alert"></div></fieldset>'
      );
    }
    return "";
  }

  function sourceSelectorHTML(fieldName, sources, currentSource, currentValue) {
    const value = currentValue !== null && currentValue !== undefined ? esc(currentValue) : "";
    const items = sources.map(function (src, index) {
      const checked = currentSource === src.key ? " checked" : "";
      return (
        '<label class="source-option">' +
        '<input type="radio" name="assess-source-' + esc(fieldName) + '" value="' + esc(src.key) + '"' + checked +
        (index === 0 ? " required" : "") + " />" +
        '<span>' + esc(src.label) + "</span>" +
        "</label>"
      );
    }).join("");
    const showValue = currentSource !== "unknown";
    const noteId = "assess-source-" + fieldName + "-note";
    const valueErrorId = "assess-value-" + fieldName + "-error";
    const valueInput = showValue ? (
      '<div class="field" data-field="assess-value-' + esc(fieldName) + '" style="margin-top:8px">' +
      '<label class="field-label" for="assess-value-' + esc(fieldName) + '">' +
      '<span class="label-text">' +
      (fieldName === "blood_pressure" ? "Blood pressure reading" : "Cholesterol reading") +
      requiredMarkHTML() + "</span>" +
      '<span class="field-unit">' + (fieldName === "blood_pressure" ? "mmHg" : "mg/dL") + "</span></label>" +
      '<input type="number" id="assess-value-' + esc(fieldName) + '" name="assess-value-' + esc(fieldName) + '" ' +
      'min="' + (fieldName === "blood_pressure" ? 70 : 100) + '" max="' + (fieldName === "blood_pressure" ? 250 : 600) + '" step="1" ' +
      'value="' + value + '" inputmode="decimal" placeholder="Enter value" required ' +
      'aria-describedby="' + esc(noteId) + " " + esc(valueErrorId) + '" />' +
      '<div class="field-error" id="' + esc(valueErrorId) + '" role="alert"></div></div>'
    ) : "";
    const activeSrc = sources.find(function (s) { return s.key === currentSource; }) || sources[0];
    return (
      '<div class="source-group">' + items + "</div>" +
      '<div class="source-note" id="' + esc(noteId) + '">' + esc(activeSrc.note) + "</div>" +
      valueInput
    );
  }

  function renderSectionForField(index, value) {
    return fieldInputHTML(ASSESS_SCHEMA[index], value);
  }

  function renderSectionPersonal() {
    return (
      '<div class="assess-section">' +
      '<div class="assess-grid">' +
      renderSectionForField(0, assessmentValueFor("age")) +
      renderSectionForField(1, assessmentValueFor("sex")) +
      "</div></div>"
    );
  }

  function renderSectionHistory() {
    return (
      '<div class="assess-section">' +
      '<div class="assess-grid">' +
      renderSectionForField(2, assessmentValueFor("diabetes")) +
      renderSectionForField(3, assessmentValueFor("family_history")) +
      "</div></div>"
    );
  }

  function renderSectionLifestyle() {
    return (
      '<div class="assess-section">' +
      '<div class="assess-grid">' +
      renderSectionForField(4, assessmentValueFor("smoker")) +
      renderSectionForField(5, assessmentValueFor("physical_activity")) +
      "</div></div>"
    );
  }

  function renderSectionBloodPressure() {
    const cur = assessmentGet("blood_pressure") || { source: "unknown", value: null };
    return (
      '<div class="assess-section">' +
      '<fieldset class="field-source">' +
      '<legend class="field-label"><span class="label-text">How was your blood pressure measured?' +
      requiredMarkHTML() + "</span></legend>" +
      sourceSelectorHTML("blood_pressure", BP_SOURCES, cur.source, cur.value) +
      "</fieldset>" +
      '<div class="source-note">The model uses a single blood pressure value in mmHg. The published feature schema defines this as systolic blood pressure; the source workbook itself contains no separate clinical data dictionary, so this is an application interpretation. If you do not know your reading, select "Unknown or not tested" to read the guidance, then obtain a measurement. A value is required to continue.</div>' +
      (cur.source === "unknown"
        ? '<div class="source-note" style="color:#b91c1c;font-weight:600">A blood pressure reading is required for prediction. Select "Professionally measured" or "Self-measured" and enter a value.</div>'
        : "") +
      '<div class="callout mt-2 tiny">' + icon("heart") +
      " <b>How to measure blood pressure.</b>" +
      '<ul class="guidance-list" style="margin-top:6px">' +
      "<li>Rest for about five minutes before taking the measurement.</li>" +
      "<li>Sit with your back supported and your feet flat on the floor.</li>" +
      "<li>Place the cuff on your bare upper arm, not over clothing.</li>" +
      "<li>Keep your arm supported at heart level.</li>" +
      "<li>Avoid talking during the measurement.</li>" +
      "</ul></div>" +
      "</div>"
    );
  }

  function renderSectionCholesterol() {
    const cur = assessmentGet("cholesterol") || { source: "unknown", value: null };
    return (
      '<div class="assess-section">' +
      '<fieldset class="field-source">' +
      '<legend class="field-label"><span class="label-text">How was your cholesterol measured?' +
      requiredMarkHTML() + "</span></legend>" +
      sourceSelectorHTML("cholesterol", CHOLESTEROL_SOURCES, cur.source, cur.value) +
      "</fieldset>" +
      '<div class="source-note">Cholesterol is obtained through a blood test (commonly a lipid profile) and cannot be determined from symptoms or a questionnaire. The published feature schema defines this as total serum cholesterol in mg/dL; the source workbook itself contains no separate clinical data dictionary, so this is an application interpretation. If you do not know your level, select "Unknown or not tested" to read the guidance, then obtain a test result. A value is required to continue.</div>' +
      (cur.source === "unknown"
        ? '<div class="source-note" style="color:#b91c1c;font-weight:600">A cholesterol value is required for prediction. Select "Laboratory tested" or "Self-reported / unverified" and enter a value.</div>'
        : "") +
      "</div>"
    );
  }

  function heightUnitSwitchHTML(unit) {
    return (
      '<div class="height-unit-row">' +
      '<span class="height-unit-label">Height unit</span>' +
      '<div class="unit-switch" role="group" aria-label="Height unit">' +
      '<button type="button" class="unit-btn' + (unit === "cm" ? " active" : "") +
      '" data-action="height-unit" data-unit="cm" aria-pressed="' + (unit === "cm") + '">Centimetres (cm)</button>' +
      '<button type="button" class="unit-btn' + (unit === "ftin" ? " active" : "") +
      '" data-action="height-unit" data-unit="ftin" aria-pressed="' + (unit === "ftin") + '">Feet &amp; inches (ft/in)</button>' +
      "</div></div>"
    );
  }

  function heightFieldCmHTML(value) {
    return (
      '<div class="field" data-field="assess-height">' +
      '<label class="field-label" for="assess-height"><span class="label-text">Height' +
      requiredMarkHTML() + '</span><span class="field-unit">cm</span></label>' +
      '<input type="number" id="assess-height" name="assess-height" min="50" max="250" step="0.1" ' +
      'value="' + (value !== null && value !== undefined ? esc(value) : "") + '" inputmode="decimal" required ' +
      'aria-describedby="assess-height-hint assess-height-error" />' +
      '<div class="field-hint" id="assess-height-hint">Enter height in centimetres (50&ndash;250 cm). Example: 170 cm.</div>' +
      '<div class="field-error" id="assess-height-error" role="alert"></div></div>'
    );
  }

  function heightFieldFtInHTML(cm) {
    const parts = cmToFtIn(cm) || { feet: "", inches: "" };
    return (
      '<div class="field" data-field="assess-height-ft">' +
      '<label class="field-label" for="assess-height-ft"><span class="label-text">Height (feet)' +
      requiredMarkHTML() + '</span><span class="field-unit">ft</span></label>' +
      '<input type="number" id="assess-height-ft" name="assess-height-ft" min="0" max="8" step="1" ' +
      'value="' + (parts.feet !== "" ? parts.feet : "") + '" inputmode="numeric" required ' +
      'aria-describedby="assess-height-ft-hint assess-height-ft-error" />' +
      '<div class="field-hint" id="assess-height-ft-hint">Example: 5 feet.</div>' +
      '<div class="field-error" id="assess-height-ft-error" role="alert"></div></div>' +
      '<div class="field" data-field="assess-height-in">' +
      '<label class="field-label" for="assess-height-in"><span class="label-text">Height (inches)' +
      requiredMarkHTML() + '</span><span class="field-unit">in</span></label>' +
      '<input type="number" id="assess-height-in" name="assess-height-in" min="0" max="11" step="0.1" ' +
      'value="' + (parts.inches !== "" ? parts.inches : "") + '" inputmode="decimal" required ' +
      'aria-describedby="assess-height-in-hint assess-height-in-error" />' +
      '<div class="field-hint" id="assess-height-in-hint">0&ndash;11 inches. Example: 0 inches.</div>' +
      '<div class="field-error" id="assess-height-in-error" role="alert"></div></div>'
    );
  }

  function heightSummaryContent(cm, unit) {
    if (cm === null || cm === undefined || cm === "") {
      return "Selected height: <b>&mdash;</b>";
    }
    const cmText = formatCmValue(cm);
    if (unit === "ftin") {
      return "Selected height: <b>" + esc(formatHeightFtIn(cm)) + "</b> " +
        '<span class="muted">(' + esc(cmText) + " cm)</span>";
    }
    return "Selected height: <b>" + esc(cmText) + " cm</b>";
  }

  function validateHeightUnitFields() {
    function apply(input, message) {
      if (!input) return;
      const field = input.closest(".field");
      const errorBox = field ? field.querySelector(".field-error") : null;
      if (field) field.classList.toggle("invalid", Boolean(message));
      if (errorBox) errorBox.textContent = message;
    }
    const feetInput = $("#assess-height-ft");
    const inchesInput = $("#assess-height-in");
    if (feetInput) {
      const raw = feetInput.value.trim();
      const value = Number(raw);
      apply(feetInput, raw !== "" && (!Number.isFinite(value) || value < 0 || value > 8)
        ? "Use 0\u20138 ft."
        : "");
    }
    if (inchesInput) {
      const raw = inchesInput.value.trim();
      const value = Number(raw);
      apply(inchesInput, raw !== "" && (!Number.isFinite(value) || value < 0 || value > 11)
        ? "Use 0\u201311 in."
        : "");
    }
  }

  function refreshBmiUI() {
    const height = assessmentValueFor("height");
    const weight = assessmentValueFor("weight");
    const unit = assessmentState().heightUnit || "cm";
    const bmi = syncAssessmentBmi();
    const hintState = bmiHintState(height, weight, bmi, unit);
    const outside = bmi !== null && !bmiIsSupported(bmi);
    const valueEl = $(".bmi-result-value");
    const bandEl = $(".bmi-result-band");
    if (valueEl) valueEl.textContent = bmi !== null ? bmi.toFixed(2) : "\u2013";
    if (bandEl) {
      bandEl.textContent = bmi === null
        ? "Not calculated"
        : outside
          ? "Outside supported range (" + BMI_MIN + "\u2013" + BMI_MAX + ")"
          : bmiBand(bmi);
    }
    const hint = $(".field-hint-bmi");
    if (hint) {
      hint.className = "field-hint-bmi bmi-hint-" + hintState.tone;
      hint.textContent = hintState.text;
    }
    const summary = $("#heightSummary");
    if (summary) summary.innerHTML = heightSummaryContent(height, unit);
  }

  function renderSectionMeasurements() {
    const height = assessmentValueFor("height");
    const weight = assessmentValueFor("weight");
    const unit = assessmentState().heightUnit || "cm";
    const bmi = syncAssessmentBmi();
    const hint = bmiHintState(height, weight, bmi, unit);
    const outside = bmi !== null && !bmiIsSupported(bmi);
    const band = bmi === null
      ? "Not calculated"
      : outside
        ? "Outside supported range (" + BMI_MIN + "\u2013" + BMI_MAX + ")"
        : bmiBand(bmi);
    const heightFields = unit === "ftin"
      ? heightFieldFtInHTML(height)
      : heightFieldCmHTML(height);
    return (
      '<div class="assess-section">' +
      heightUnitSwitchHTML(unit) +
      '<div class="assess-grid' + (unit === "ftin" ? " three" : "") + '">' +
      heightFields +
      renderSectionForField(9, weight) +
      "</div>" +
      '<div class="height-summary" id="heightSummary">' + heightSummaryContent(height, unit) + "</div>" +
      '<div class="bmi-calc">' +
      '<div class="bmi-result" role="status" aria-live="polite" aria-atomic="true">' +
      '<div class="bmi-result-label">Calculated BMI</div>' +
      '<div class="bmi-result-value">' + (bmi !== null ? bmi.toFixed(2) : "&ndash;") + "</div>" +
      '<div class="bmi-result-band">' + esc(band) + "</div>" +
      '</div>' +
      '<div class="field-hint-bmi bmi-hint-' + hint.tone + '">' + esc(hint.text) + "</div>" +
      "</div>" +
      "</div>"
    );
  }

  function renderSectionStress() {
    const selections = assessmentGet("stress_selections") || [];
    const stress = calculateStress(selections);
    if (stress !== null) assessmentSet("stress_level", stress);
    const qs = [
      "How often do you feel overwhelmed by daily responsibilities?",
      "How often do you find it difficult to relax or unwind?",
      "How often do you feel under pressure or tense?",
    ];
    const labels = ["Never", "Rarely", "Sometimes", "Often", "Always"];
    return (
      '<div class="assess-section">' +
      '<div class="source-note">Answer based on how you have been feeling over the past couple of weeks. All three questions are required. Responses are converted to a 1–10 stress score by an application-defined mapping; the questionnaire has not been clinically validated as a measurement instrument. The result is questionnaire-derived, not a clinical diagnosis.</div>' +
      qs.map(function (q, index) {
        return (
          '<fieldset class="stress-q">' +
          '<legend class="stress-q-title">' + String(index + 1) + ". " + esc(q) + "</legend>" +
          '<div class="stress-scale">' +
          labels.map(function (label, rating) {
            const selected = selections[index] === rating + 1 ? " selected" : "";
            return (
              '<label class="stress-btn' + selected + '"><input type="radio" name="assess-stress-' + index + '" value="' + (rating + 1) + '"' +
              (selections[index] === rating + 1 ? " checked" : "") + " required /><span>" + label + "</span></label>"
            );
          }).join("") +
          "</div>" +
          "</fieldset>"
        );
      }).join("") +
      '<div class="stress-help" role="status" aria-live="polite">Stress level: ' + (stress !== null ? stress : "&ndash;") + " / 10 &middot; " +
      (stress !== null ? "Questionnaire-derived self-assessment" : "Not yet answered") + ".</div>" +
      "</div>"
    );
  }

  function collectAssessmentReview() {
    const rows = [];
    const missing = [];
    const invalid = [];
    const unverified = [];

    ASSESS_SCHEMA.forEach(function (item) {
      const val = assessmentValueFor(item.name);
      const src = assessmentSourceFor(item.name) || item.source || "user-reported";
      const present = val !== null && val !== undefined && val !== "";
      let valid = true;
      let display = "&ndash;";
      if (present) {
        if (item.name === "height") {
          const reviewUnit = assessmentState().heightUnit || "cm";
          display = formatCmValue(val) + " cm";
          if (reviewUnit === "ftin") display += " (" + formatHeightFtIn(val) + ")";
        } else if (item.name === "bmi") display = Number(val).toFixed(2) + " " + item.unit;
        else if (item.name === "stress_level") display = String(val) + " / 10";
        else if (typeof val === "number") display = val.toFixed(0) + (item.unit ? " " + item.unit : "");
        else display = String(val);
        if (item.type === "numeric" || item.type === "source-measured") {
          const number = Number(val);
          if (!Number.isFinite(number) || number < item.min || number > item.max) valid = false;
        } else if (item.type === "categorical") {
          if (item.options.indexOf(String(val)) === -1) valid = false;
        } else if (item.name === "bmi") {
          const number = Number(val);
          if (!Number.isFinite(number) || number < BMI_MIN || number > BMI_MAX) valid = false;
        }
        if (!valid) {
          invalid.push(item.name === "bmi"
            ? "BMI (" + Number(val).toFixed(2) + " kg/m\u00b2; supported " + BMI_MIN + "\u2013" + BMI_MAX + " kg/m\u00b2)"
            : item.label);
        }
      } else {
        missing.push(item.label);
      }
      if ((item.name === "blood_pressure" || item.name === "cholesterol") && (src === "self" || src === "unknown")) {
        unverified.push(item.label);
      }
      rows.push({
        label: item.label,
        display: display,
        source: src,
        valid: valid,
        present: present,
      });
    });

    return {
      rows: rows,
      missing: missing,
      invalid: invalid,
      unverified: unverified,
      canPredict: missing.length === 0 && invalid.length === 0,
      incompleteCount: missing.length + invalid.length,
      needsAcknowledge: unverified.length > 0,
    };
  }

  function renderSectionReview() {
    const state = assessmentState();
    const review = collectAssessmentReview();

    let missingHtml = "";
    if (!review.canPredict) {
      const items = review.missing.concat(review.invalid).join(", ");
      missingHtml = (
        '<div class="verify-banner red" role="alert">' +
        '<span class="banner-icon">' + icon("alert") + "</span>" +
        "<div><b>Required values are incomplete.</b>" +
        "<p style=\"margin:0\">" + esc(items) + ". Use Previous to return and complete them before predicting.</p></div>" +
        "</div>"
      );
    }

    let warningHtml = "";
    if (review.needsAcknowledge) {
      const items = review.unverified.map(function (label) { return esc(label); }).join(", ");
      warningHtml = (
        '<div class="verify-banner amber" id="ack-warning" role="status">' +
        '<span class="banner-icon">' + icon("alert") + "</span>" +
        "<div><b>Some measurements are not professionally verified.</b>" +
        "<p style=\"margin:0\">The following values were self-reported or not provided: <b>" + items + "</b> &mdash; " +
        "if used for a prediction, the reliability of the result may be affected by their accuracy.</p></div>" +
        "</div>"
      );
    }

    const rows = review.rows.map(function (row) {
      return (
        "<tr>" +
        '<td class="review-k">' + esc(row.label) + "</td>" +
        '<td class="review-v">' + row.display + "</td>" +
        '<td class="review-source"><span class="source-badge ' + sourceBadgeClass(row.source) + '">' + esc(sourceLabel(row.source)) + "</span></td>" +
        "</tr>"
      );
    }).join("");

    return (
      '<div class="assess-section">' +
      '<div class="assess-section-head"><div>' +
      '<span class="field-label" style="font-size:13px">Assessment review</span>' +
      '<div class="assess-section-note">Check every value and its source before running the prediction.</div>' +
      "</div></div>" +
      (missingHtml ? missingHtml : "") +
      (warningHtml ? warningHtml : "") +
      '<div class="review-wrap"><table class="review-table">' +
      '<caption class="sr-only">Assessment review: entered health values and their measurement sources</caption>' +
      "<thead><tr>" +
      "<th>Health feature</th><th>Entered value</th><th>Source</th></tr></thead><tbody>" +
      rows +
      "</tbody></table></div>" +
      (review.needsAcknowledge
        ? '<div class="ack-box">' +
          '<span class="field-label">Acknowledgement</span>' +
          '<div class="ack-row">' +
          '<input type="checkbox" id="assess-acknowledge" required aria-required="true" aria-describedby="ack-warning"' +
          (state.acknowledged ? " checked" : "") + " />" +
          '<label for="assess-acknowledge">I understand that unverified measurements may affect the reliability of this prediction. This application is not a substitute for professional medical assessment or clinical diagnosis.</label>' +
          "</div></div>"
        : '<div class="callout mt-2 tiny">' + icon("shield") +
          " Both blood pressure and cholesterol are recorded as professionally verified. The prediction still comes from an academic prototype, not a clinical diagnostic service.</div>") +
      "</div>"
    );
  }

  function renderSectionForKey(key) {
    if (key === "personal") return renderSectionPersonal();
    if (key === "history") return renderSectionHistory();
    if (key === "lifestyle") return renderSectionLifestyle();
    if (key === "blood_pressure") return renderSectionBloodPressure();
    if (key === "cholesterol") return renderSectionCholesterol();
    if (key === "measurements") return renderSectionMeasurements();
    if (key === "stress") return renderSectionStress();
    if (key === "review") return renderSectionReview();
    return "";
  }

  function assessmentStageHTML() {
    const state = assessmentState();
    const step = ASSESS_STEPS[state.step - 1];
    const pct = Math.round((state.step / ASSESS_STEPS.length) * 100);
    const dots = ASSESS_STEPS.map(function (item, index) {
      const done = index + 1 < state.step;
      const current = index + 1 === state.step;
      return '<span class="assess-dot' + (done ? " done" : "") + (current ? " current" : "") +
        '" title="' + esc(item.title) + '"></span>';
    }).join("");
    return (
      '<div class="assess-stage-row">' +
      '<div class="assess-stage-meta"><b>Stage ' + state.step + " of " + ASSESS_STEPS.length + "</b>" +
      "<span>" + esc(step.title) + "</span></div>" +
      '<span class="assess-stage-pct">' + pct + "%</span>" +
      "</div>" +
      '<div class="assess-progress" role="progressbar" aria-valuemin="1" aria-valuemax="' +
      ASSESS_STEPS.length + '" aria-valuenow="' + state.step +
      '" aria-label="Assessment progress"><span style="width:' + pct + '%"></span></div>' +
      '<div class="assess-dots">' + dots + "</div>"
    );
  }

  function assessmentFooterHTML() {
    const state = assessmentState();
    const step = ASSESS_STEPS[state.step - 1];
    const isFirst = state.step === 1;
    const isReview = step.key === "review";
    let right = "";
    let hint = "";
    if (isReview) {
      const review = collectAssessmentReview();
      if (review.needsAcknowledge && !state.acknowledged) {
        hint = '<span class="tiny muted">Acknowledge the warning to enable prediction.</span>';
      }
      right =
        '<button type="button" class="btn ghost" data-action="assessment-prev"' +
        (state.busy ? " disabled" : "") + ">" + icon("chevronLeft") + " Previous</button>" +
        (review.canPredict
          ? '<button type="button" class="btn primary"' +
            (state.busy || (review.needsAcknowledge && !state.acknowledged) ? " disabled" : "") +
            ' data-action="assessment-run">' + icon("pulse") + " Run model</button>"
          : '<button type="button" class="btn primary" data-action="assessment-run" disabled>' +
            icon("pulse") + " Run model</button>") +
        (review.incompleteCount
          ? '<span class="incomplete-badge">' + icon("alert") + " " + review.incompleteCount + " incomplete</span>"
          : '<span class="complete-badge">' + icon("check") + " All required features complete</span>");
    } else {
      right =
        '<button type="button" class="btn ghost" data-action="assessment-prev"' +
        (isFirst ? " disabled" : "") + ">" + icon("chevronLeft") + " Previous</button>" +
        '<button type="button" class="btn primary" data-action="assessment-next">Next' +
        icon("chevronRight") + "</button>";
    }
    return (
      '<div class="modal-foot-left">' +
      '<button type="button" class="btn ghost" data-action="assessment-reset">Start over</button>' +
      hint +
      "</div>" +
      '<div class="modal-foot-right">' + right + "</div>"
    );
  }

  function renderAssessmentModal() {
    const state = assessmentState();
    const step = ASSESS_STEPS[state.step - 1];
    const title = $("#assessmentTitle");
    const subtitle = $("#assessmentSubtitle");
    if (title) title.textContent = step.title;
    if (subtitle) subtitle.textContent = step.sub;
    const progress = $("#assessmentProgress");
    if (progress) progress.innerHTML = assessmentStageHTML();
    const body = $("#assessmentBody");
    if (body) {
      body.setAttribute("aria-busy", state.busy ? "true" : "false");
      const errorBanner = state.stageError
        ? '<div class="callout red tiny assess-stage-error" id="assessmentStageError" role="alert" style="margin-bottom:12px">' +
          icon("alert") + " <b>Check this stage.</b> " + esc(state.stageError) + "</div>"
        : "";
      body.innerHTML = errorBanner + renderSectionForKey(step.key);
      body.scrollTop = 0;
      if (state.stageError) {
        const target = body.querySelector('input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])');
        if (target) {
          target.setAttribute("aria-invalid", "true");
          addAriaDescribedBy(target, "assessmentStageError");
        }
      }
    }
    const foot = $("#assessmentFoot");
    if (foot) foot.innerHTML = assessmentFooterHTML();
  }

  function validateAssessmentStage(key) {
    if (key === "blood_pressure" || key === "cholesterol") {
      const field = key === "blood_pressure" ? "blood_pressure" : "cholesterol";
      const label = key === "blood_pressure" ? "blood pressure" : "cholesterol";
      const spec = ASSESS_SCHEMA.find(function (item) { return item.name === field; });
      const stored = assessmentGet(field);
      if (!stored || !stored.source || stored.source === "unknown") {
        return "A " + label + " reading is required before continuing. Select a measurement source and enter a value.";
      }
      const value = stored.value === null || stored.value === undefined || stored.value === ""
        ? NaN
        : Number(stored.value);
      if (!Number.isFinite(value)) {
        return "Enter a " + label + " value before continuing.";
      }
      if (spec && (value < spec.min || value > spec.max)) {
        return "Enter a " + label + " value between " + spec.min + " and " + spec.max + " " + spec.unit + ".";
      }
    }
    if (key === "measurements") {
      const unit = assessmentState().heightUnit || "cm";
      if (unit === "ftin") {
        const feetInput = $("#assess-height-ft");
        const inchesInput = $("#assess-height-in");
        if (feetInput && inchesInput) {
          const feetRaw = feetInput.value.trim();
          const inchesRaw = inchesInput.value.trim();
          if (feetRaw === "" || inchesRaw === "") {
            return "Enter height in both feet and inches.";
          }
          const feet = Number(feetRaw);
          const inches = Number(inchesRaw);
          if (!Number.isFinite(feet) || !Number.isFinite(inches)) {
            return "Enter numeric values for feet and inches.";
          }
          if (inches < 0 || inches > 11) {
            return "Inches must be between 0 and 11.";
          }
          if (feet < 0 || feet > 8) {
            return "Feet must be between 0 and 8.";
          }
        }
      }
      const height = assessmentValueFor("height");
      const weight = assessmentValueFor("weight");
      const h = Number(height);
      const w = Number(weight);
      if (height === null || height === "" || weight === null || weight === "" ||
          !Number.isFinite(h) || !Number.isFinite(w) || h <= 0 || w <= 0) {
        return unit === "ftin"
          ? "Enter height in feet and inches and weight in kilograms."
          : "Enter both height in centimetres and weight in kilograms.";
      }
      if (h < 50 || h > 250) {
        return unit === "ftin"
          ? "Height must be between 50 and 250 cm (about 1 ft 8 in to 8 ft 2 in). Verify the measurement."
          : "Height must be between 50 and 250 cm. Verify the measurement.";
      }
      if (w < 20 || w > 250) {
        return "Weight must be between 20 and 250 kg. Verify the measurement.";
      }
      const bmi = calculateBMI(h, w);
      if (bmi === null) {
        return "Height and weight could not be used to calculate BMI. Verify the measurements.";
      }
      if (!bmiIsSupported(bmi)) {
        return bmiOutsideMessage(bmi, unit);
      }
    }
    return "";
  }

  function addAriaDescribedBy(element, id) {
    if (!element) return;
    const current = (element.getAttribute("aria-describedby") || "").split(/\s+/).filter(Boolean);
    if (current.indexOf(id) === -1) {
      current.push(id);
      element.setAttribute("aria-describedby", current.join(" "));
    }
  }

  function removeAriaDescribedBy(element, id) {
    if (!element) return;
    const remaining = (element.getAttribute("aria-describedby") || "")
      .split(/\s+/)
      .filter(function (token) { return token && token !== id; });
    if (remaining.length) element.setAttribute("aria-describedby", remaining.join(" "));
    else element.removeAttribute("aria-describedby");
  }

  function clearAssessmentStageError() {
    if (!assessmentState().stageError) return;
    assessmentState().stageError = "";
    const banner = $(".assess-stage-error");
    if (banner) banner.remove();
    const body = $("#assessmentBody");
    if (body) {
      $$('[aria-invalid="true"]', body).forEach(function (element) {
        element.removeAttribute("aria-invalid");
        removeAriaDescribedBy(element, "assessmentStageError");
      });
    }
  }

  function focusAssessmentContent() {
    const body = $("#assessmentBody");
    const target = body
      ? body.querySelector('input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [href]')
      : null;
    if (target) {
      target.focus();
      return;
    }
    const footerButton = $("#assessmentFoot button:not([disabled])");
    if (footerButton) {
      footerButton.focus();
      return;
    }
    const title = $("#assessmentTitle");
    if (title) {
      title.setAttribute("tabindex", "-1");
      title.focus();
    }
  }

  function focusAssessmentStage(key) {
    let selector = "";
    if (key === "blood_pressure") selector = 'input[name="assess-value-blood_pressure"]';
    else if (key === "cholesterol") selector = 'input[name="assess-value-cholesterol"]';
    else if (key === "measurements") selector = assessmentState().heightUnit === "ftin"
      ? 'input[name="assess-height-ft"]'
      : 'input[name="assess-height"]';
    let target = selector ? $(selector) : null;
    if (!target && key === "blood_pressure") target = $('input[name="assess-source-blood_pressure"]');
    if (!target && key === "cholesterol") target = $('input[name="assess-source-cholesterol"]');
    if (target && target.focus) target.focus();
    return target;
  }

  let assessmentOpener = null;

  function openAssessment() {
    const modal = $("#assessmentModal");
    if (!modal) return;
    if (!APP.ui.assessment.open) {
      const active = document.activeElement;
      assessmentOpener = active && active.closest && active.closest("#view") ? active : null;
      if (!assessmentOpener) assessmentOpener = $('[data-action="assessment-open"]');
    }
    APP.ui.assessment.open = true;
    APP.ui.assessment.busy = false;
    APP.ui.assessment.stageError = "";
    modal.hidden = false;
    const shell = $("#appShell");
    if (shell) shell.inert = true;
    document.body.classList.add("modal-open");
    renderAssessmentModal();
    const focusTarget = $("#assessmentBody input, #assessmentBody select, #assessmentBody textarea, #assessmentBody button, .modal-close");
    if (focusTarget && focusTarget.focus) focusTarget.focus();
  }

  function closeAssessment(goPredict) {
    const modal = $("#assessmentModal");
    if (!modal) return;
    const wasOpen = APP.ui.assessment.open || !modal.hidden;
    modal.hidden = true;
    APP.ui.assessment.open = false;
    const shell = $("#appShell");
    if (shell) shell.inert = false;
    document.body.classList.remove("modal-open");
    const opener = assessmentOpener;
    assessmentOpener = null;
    if (wasOpen && opener && opener.isConnected && !opener.disabled) {
      opener.focus();
    }
    if (goPredict && window.location.hash === "#/assessment") {
      navigate("predict");
    }
  }

  function trapModalFocus(event) {
    const modal = $("#assessmentModal .modal-card");
    if (!modal) return;
    const focusables = $$(
      'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), ' +
      'select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      modal
    ).filter(function (element) {
      return element.getClientRects().length > 0;
    });
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (!modal.contains(active)) {
      event.preventDefault();
      first.focus();
      return;
    }
    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function showAssessmentLoader() {
    const body = $("#assessmentBody");
    if (body) {
      body.setAttribute("aria-busy", "true");
      body.innerHTML =
        '<div class="assess-loader" role="status" aria-live="polite">' +
        '<span class="assess-spinner" aria-hidden="true"></span>' +
        "<div><b>Scoring patient&hellip;</b>" +
        "<p>Applying the verified pipeline for " + esc(modelName(selectedModelKey())) +
        ". This can take a moment.</p></div></div>";
      body.scrollTop = 0;
      const loader = body.querySelector(".assess-loader");
      if (loader) {
        loader.setAttribute("tabindex", "-1");
        loader.focus();
      }
    }
    const foot = $("#assessmentFoot");
    if (foot) {
      foot.innerHTML =
        '<div class="modal-foot-left"><span class="pill">' + icon("pulse") +
        " Final stage &middot; scoring</span></div>" +
        '<div class="modal-foot-right"><button type="button" class="btn primary" disabled>Scoring&hellip;</button></div>';
    }
  }

  function readDomIntoState(form) {
    if (!form) return;
    const heightUnit = assessmentState().heightUnit || "cm";
    ASSESS_SCHEMA.forEach(function (item) {
      if (item.type === "calculated") return;
      if (item.name === "height") return;
      const selector = '[name="assess-' + item.name + '"]' + (item.type === "categorical" ? ":checked" : "");
      const input = form.querySelector(selector);
      if (!input) return;
      const cur = assessmentGet(item.name) || { source: "user-reported", value: null };
      let value = input.value;
      if (input.type === "number" && value !== "") value = Number(value);
      assessmentSet(item.name, { source: cur.source, value: value });
    });

    // Height is stored canonically in centimetres regardless of the chosen
    // input method. Switching the unit never changes the stored height.
    if (heightUnit === "ftin") {
      const feetInput = form.querySelector('input[name="assess-height-ft"]');
      const inchesInput = form.querySelector('input[name="assess-height-in"]');
      if (feetInput && inchesInput) {
        assessmentSet("height", {
          source: "user-reported",
          value: ftInToCm(feetInput.value, inchesInput.value),
        });
      }
    } else {
      const cmInput = form.querySelector('input[name="assess-height"]');
      if (cmInput) {
        const cur = assessmentGet("height") || { source: "user-reported", value: null };
        let value = cmInput.value;
        if (value !== "") value = Number(value);
        assessmentSet("height", { source: cur.source, value: value });
      }
    }
    const bpSource = form.querySelector('input[name="assess-source-blood_pressure"]:checked');
    if (bpSource) {
      const cur = assessmentGet("blood_pressure") || { source: "unknown", value: null };
      assessmentSet("blood_pressure", { source: bpSource.value, value: cur.value });
    }
    const cholSource = form.querySelector('input[name="assess-source-cholesterol"]:checked');
    if (cholSource) {
      const cur = assessmentGet("cholesterol") || { source: "unknown", value: null };
      assessmentSet("cholesterol", { source: cholSource.value, value: cur.value });
    }
    const bpValue = form.querySelector('input[name="assess-value-blood_pressure"]');
    if (bpValue) {
      const cur = assessmentGet("blood_pressure") || { source: "self", value: null };
      assessmentSet("blood_pressure", {
        source: cur.source || "self",
        value: bpValue.value === "" ? null : Number(bpValue.value),
      });
    }
    const cholValue = form.querySelector('input[name="assess-value-cholesterol"]');
    if (cholValue) {
      const cur = assessmentGet("cholesterol") || { source: "self", value: null };
      assessmentSet("cholesterol", {
        source: cur.source || "self",
        value: cholValue.value === "" ? null : Number(cholValue.value),
      });
    }
    const selections = [];
    for (let i = 0; i < 3; i++) {
      const sel = form.querySelector('input[name="assess-stress-' + i + '"]:checked');
      selections.push(sel ? Number(sel.value) : null);
    }
    if (selections.every(function (v) { return v !== null; })) {
      assessmentSet("stress_selections", selections);
    }
    syncAssessmentBmi();
    const stress = calculateStress(assessmentGet("stress_selections") || []);
    if (stress !== null) assessmentSet("stress_level", stress);
  }

  function assessmentReadAndValidate() {
    const patient = {};
    const missing = [];
    const invalid = [];

    ASSESS_SCHEMA.forEach(function (item) {
      const stored = assessmentGet(item.name);
      let value = null;
      let source = stored && stored.source ? stored.source : "user-reported";

      if (item.type === "numeric") {
        value = stored && stored.value !== undefined ? Number(stored.value) : null;
        if (value === null || !Number.isFinite(value) || value < item.min || value > item.max) {
          invalid.push(item.label);
        } else {
          patient[item.name] = value;
        }
      } else if (item.type === "categorical") {
        value = stored && stored.value !== undefined ? String(stored.value) : null;
        if (item.options.indexOf(value) === -1) {
          invalid.push(item.label);
        } else {
          patient[item.name] = value;
        }
      } else if (item.type === "source-measured") {
        if (stored && stored.source === "unknown") {
          missing.push(item.label);
        } else if (stored && stored.value !== undefined && stored.value !== "") {
          value = Number(stored.value);
          if (!Number.isFinite(value) || value < item.min || value > item.max) {
            invalid.push(item.label);
          } else {
            patient[item.name] = value;
          }
        } else {
          missing.push(item.label);
        }
      } else if (item.type === "calculated") {
        const raw = stored && typeof stored === "object" && !Array.isArray(stored) ? stored.value : stored;
        value = raw !== undefined && raw !== null && raw !== "" ? Number(raw) : null;
        if (value === null || !Number.isFinite(value)) {
          missing.push(item.label);
        } else if (item.name === "bmi" && (value < BMI_MIN || value > BMI_MAX)) {
          invalid.push("BMI (" + value.toFixed(2) + " kg/m\u00b2; supported " + BMI_MIN + "\u2013" + BMI_MAX + " kg/m\u00b2)");
        } else {
          patient[item.name] = value;
        }
      }
    });

    // Height and weight are auxiliary inputs for the BMI calculation only.
    // The prediction API expects exactly the ten model features.
    delete patient.height;
    delete patient.weight;

    return { valid: missing.length === 0 && invalid.length === 0, patient, missing, invalid };
  }

  async function handleAssessmentRun() {
    if (expireSessionIfNeeded()) return;
    const state = assessmentState();
    syncAssessmentBmi();
    const selections = assessmentGet("stress_selections") || [];
    const stress = calculateStress(selections);
    if (stress !== null) assessmentSet("stress_level", stress);

    const read = assessmentReadAndValidate();
    if (!read.valid) {
      let message = "Please complete all required fields before running a prediction.";
      if (read.missing.length) message += " Missing: " + read.missing.join(", ") + ".";
      if (read.invalid.length) message += " Invalid: " + read.invalid.join(", ") + ".";
      toast(message, "error");
      return;
    }

    const bpSource = assessmentSourceFor("blood_pressure");
    const cholSource = assessmentSourceFor("cholesterol");
    const needsAcknowledge = (bpSource === "self" || bpSource === "unknown" || cholSource === "self" || cholSource === "unknown");
    if (needsAcknowledge && !state.acknowledged) {
      toast("Please acknowledge the verification warning before running the prediction.", "error");
      const box = $("#assess-acknowledge");
      if (box) box.focus();
      return;
    }

    const key = selectedModelKey();
    APP.ui.predicting = true;
    state.busy = true;
    showAssessmentLoader();

    try {
      const response = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: key, patient: read.patient }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.ok) {
        const message = (payload.error || "The prediction request failed.") +
          (payload.errors && payload.errors.length ? " " + payload.errors.join(" ") : "") +
          (payload.warnings && payload.warnings.length ? " " + payload.warnings.join(" ") : "");
        state.busy = false;
        renderAssessmentModal();
        focusAssessmentContent();
        toast("Prediction failed. " + message, "error");
        return;
      }
      APP.ui.result = payload;
      APP.ui.lastPatient = read.patient;
      APP.ui.selectedModel = key;
      APP.ui.assessmentVerification = { blood_pressure: bpSource, cholesterol: cholSource };
      const record = {
        id: "p_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        at: new Date().toISOString(),
        model: key,
        modelName: payload.model_name || modelName(key),
        probability: payload.probability,
        prediction: payload.prediction,
        label: payload.label,
        riskKey: (payload.risk_band && payload.risk_band.key) || "",
        riskLabel: (payload.risk_band && payload.risk_band.label) || "",
        patient: read.patient,
        assessment: true,
        assessmentStatus: "complete",
        acknowledged: Boolean(state.acknowledged),
        units: {
          age: "years",
          blood_pressure: "mmHg",
          cholesterol: "mg/dL",
          bmi: "kg/m\u00b2",
          physical_activity: "sessions / week",
          stress_level: "score (1-10)",
        },
        sources: (function () {
          const out = {};
          ASSESS_SCHEMA.forEach(function (item) {
            const stored = assessmentGet(item.name);
            out[item.name] = stored && stored.source ? stored.source : item.source || "user-reported";
          });
          return out;
        })(),
        verification: {
          blood_pressure: bpSource,
          cholesterol: cholSource,
        },
      };
      const saved = addHistory(record);
      APP.ui.resultRecordId = saved ? record.id : null;
      if (!saved) {
        toast(
          "Prediction completed, but it could not be saved to history. Check browser storage settings.",
          "error"
        );
      }
      // A completed assessment is saved to history; reset the wizard and close
      // the dialog. The result stays visible on the Predict page.
      APP.ui.assessment = freshAssessmentState();
      closeAssessment(false);
      navigate("predict");
    } catch (error) {
      state.busy = false;
      renderAssessmentModal();
      focusAssessmentContent();
      toast("Prediction service unavailable.", "error");
    } finally {
      APP.ui.predicting = false;
    }
  }

  function assessmentVerificationNotice(sections) {
    if (!sections) return "";
    const bp = sections.blood_pressure;
    const chol = sections.cholesterol;
    const bpSource = typeof bp === "string" ? bp : bp && bp.source;
    const cholSource = typeof chol === "string" ? chol : chol && chol.source;
    const bpUnverified = bpSource === "self" || bpSource === "unknown";
    const cholUnverified = cholSource === "self" || cholSource === "unknown";
    if (!bpUnverified && !cholUnverified) return "";
    const parts = [];
    if (bpUnverified) parts.push("blood pressure");
    if (cholUnverified) parts.push("cholesterol");
    const listed = parts.length === 2 ? "blood pressure and cholesterol" : parts[0];
    const verb = parts.length === 2 ? "were" : "was";
    const detail = bpUnverified && cholUnverified
      ? "Your blood pressure and cholesterol measurements were not confirmed through an appropriate healthcare professional, hospital, clinic, or laboratory."
      : bpUnverified
        ? "Your blood pressure measurement was not confirmed through an appropriate healthcare professional, hospital, clinic, or laboratory."
        : "Your cholesterol measurement was not confirmed through an appropriate healthcare professional, hospital, clinic, or laboratory.";
    return (
      '<div class="verify-banner red" style="margin-top:10px">' +
      '<span class="banner-icon">' + icon("alert") + "</span>" +
      "<div><b>IMPORTANT HEALTH INFORMATION NOTICE</b>" +
      "<p style=\"margin:6px 0 0 0\">Your model result was generated using the information you provided. Your " + listed + " " + verb + " not professionally confirmed.</p>" +
      "<p style=\"margin:6px 0 0 0\">Consequently, the reliability of this result may be affected by the accuracy of the information entered.</p>" +
      "<p style=\"margin:6px 0 0 0\">" + detail + "</p>" +
      "<p style=\"margin:6px 0 0 0\">This application is an academic heart disease prediction system and is not a substitute for professional medical assessment, laboratory testing, or clinical diagnosis. For a more reliable health assessment, obtain the necessary measurements from a qualified healthcare professional or appropriate medical facility.</p></div>" +
      "</div>"
    );
  }

  function directEntryVerificationNotice() {
    return (
      '<div class="verify-banner amber" style="margin-top:10px" role="status">' +
      '<span class="banner-icon">' + icon("alert") + "</span>" +
      "<div><b>Measurement verification was not captured.</b>" +
      '<p style="margin:6px 0 0 0">This result used values entered directly into the prediction form. ' +
      "CardioCare did not record whether blood pressure and cholesterol were professionally measured. " +
      "Treat these values as unverified and interpret the model score with additional caution. " +
      "Use the guided assessment to record measurement source and verification.</p></div></div>"
    );
  }

  function healthGuidanceHTML(payload, verification) {
    const positive = Number(payload.prediction) === 1;
    const bpRaw = verification ? verification.blood_pressure : null;
    const cholRaw = verification ? verification.cholesterol : null;
    const bpSource = typeof bpRaw === "string" ? bpRaw : bpRaw && bpRaw.source;
    const cholSource = typeof cholRaw === "string" ? cholRaw : cholRaw && cholRaw.source;
    const bpUnverified = bpSource === "self" || bpSource === "unknown";
    const cholUnverified = cholSource === "self" || cholSource === "unknown";

    const next = [];
    if (bpUnverified) {
      next.push("Obtain a blood pressure reading from a hospital, clinic, pharmacy or qualified healthcare professional.");
    }
    if (cholUnverified) {
      next.push("Ask a healthcare professional about a laboratory lipid profile to confirm your cholesterol level.");
    }
    next.push("Continue or adopt healthy habits: regular physical activity, a balanced diet, not smoking and managing stress.");
    next.push("Discuss this result with a qualified healthcare professional, especially if you have other risk factors or symptoms.");
    const list = next.map(function (item) { return "<li>" + esc(item) + "</li>"; }).join("");

    const explanation = positive
      ? "The model classified this assessment as positive. This is a model-estimated score, not a diagnosis. Some people with a positive model classification do not have heart disease, and a negative classification does not rule it out."
      : "The model classified this assessment as negative. A negative model classification does not rule out heart disease and does not replace evaluation by a qualified healthcare professional.";

    return (
      '<div class="result-section"><h4>What this means</h4>' +
      '<p class="small muted" style="line-height:1.7">' + explanation + "</p>" +
      '<ul class="guidance-list">' + list + "</ul>" +
      '<p class="tiny muted">Symptoms and medical concerns should be evaluated by a qualified healthcare professional regardless of the model score.</p>' +
      '<div class="urgent-notice">' + icon("alert") +
      "<div><b>Seek urgent medical attention if you have:</b> chest pain or pressure, severe difficulty breathing, fainting, " +
      "or sudden weakness, numbness, facial droop or difficulty speaking. Do not wait for a machine-learning model score.</div></div>" +
      '<p class="tiny muted" style="margin-top:8px">This application is an academic prototype. It is not a medical device and does not provide a clinical diagnosis, medication advice or treatment instructions.</p>' +
      "</div>"
    );
  }

  /* ======================================================================
     Models page
     ====================================================================== */
  function rocChart(models) {
    const width = 560;
    const height = 300;
    const pad = { left: 44, right: 16, top: 14, bottom: 38 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;
    const x = function (value) {
      return pad.left + value * plotW;
    };
    const y = function (value) {
      return pad.top + (1 - value) * plotH;
    };

    let grid = "";
    [0, 0.25, 0.5, 0.75, 1].forEach(function (tick) {
      grid +=
        '<line class="grid-line" x1="' + x(tick) + '" y1="' + y(0) + '" x2="' + x(tick) + '" y2="' + y(1) + '"></line>' +
        '<line class="grid-line" x1="' + x(0) + '" y1="' + y(tick) + '" x2="' + x(1) + '" y2="' + y(tick) + '"></line>' +
        '<text x="' + x(tick) + '" y="' + (height - 16) + '" text-anchor="middle" font-size="10">' +
        tick.toFixed(2) + "</text>" +
        '<text x="' + (pad.left - 10) + '" y="' + (y(tick) + 3.5) + '" text-anchor="end" font-size="10">' +
        tick.toFixed(2) + "</text>";
    });

    const lines = models.model_order
      .map(function (key) {
        const model = models.models[key];
        const points = model.roc_curve
          .map(function (point) {
            return x(point.fpr).toFixed(1) + "," + y(point.tpr).toFixed(1);
          })
          .join(" ");
        return (
          '<polyline points="' + points + '" fill="none" stroke="' + modelColor(key) +
          '" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round"></polyline>'
        );
      })
      .join("");

    return (
      '<svg class="chart" viewBox="0 0 ' + width + " " + height + '" role="img" ' +
      'aria-label="Receiver operating characteristic curves for all four models">' +
      grid +
      '<line class="axis-line" x1="' + x(0) + '" y1="' + y(0) + '" x2="' + x(1) + '" y2="' + y(0) + '"></line>' +
      '<line class="axis-line" x1="' + x(0) + '" y1="' + y(0) + '" x2="' + x(0) + '" y2="' + y(1) + '"></line>' +
      '<line x1="' + x(0) + '" y1="' + y(0) + '" x2="' + x(1) + '" y2="' + y(1) +
      '" stroke="#cbd5e1" stroke-width="1.2" stroke-dasharray="4 4"></line>' +
      lines +
      '<text x="' + (pad.left + plotW / 2) + '" y="' + (height - 2) + '" text-anchor="middle" font-size="10.5">' +
      "False positive rate</text>" +
      '<text x="12" y="' + (pad.top + plotH / 2) + '" text-anchor="middle" font-size="10.5" ' +
      'transform="rotate(-90 12 ' + (pad.top + plotH / 2) + ')">True positive rate</text>' +
      "</svg>"
    );
  }

  function hyperparameterText(model) {
    const params = model.hyperparameters || {};
    const entries = Object.keys(params).map(function (key) {
      const value = params[key];
      return key + " = " + (value === null ? "\u2014" : value);
    });
    return entries.join(" \u00b7 ");
  }

  function macroF1(model) {
    const row = (model.classification_report || []).find(function (item) {
      return /^macro/i.test(String(item.label || ""));
    });
    return row ? Number(row.f1) : null;
  }

  function specificity(model) {
    const matrix = model.confusion_matrix || {};
    const tn = Number(matrix.tn) || 0;
    const fp = Number(matrix.fp) || 0;
    return tn + fp > 0 ? tn / (tn + fp) : null;
  }

  function modelExplanationLabel(key) {
    if (key === "logistic_regression") return "Patient-specific coefficient contributions";
    if (key === "svm") return "No per-patient explanation implemented";
    return "Global feature importance only";
  }

  function modelCardHTML(key, selectedKey) {
    const model = APP.data.models.models[key];
    return (
      '<div class="card lift"><div class="card-head"><div class="algorithm">' +
      '<span class="acronym" style="--acronym:' + modelColor(key) + '">' + esc(model.acronym) + "</span>" +
      '<div><div class="name">' + esc(model.name) +
      (key === selectedKey ? ' <span class="badge blue">selected</span>' : "") + "</div>" +
      '<div class="family">' + esc(model.family) + "</div></div></div></div>" +
      "<p class=\"small muted\" style=\"line-height:1.6\">" + esc(model.description) + "</p>" +
      '<div class="param-box">' + esc(hyperparameterText(model)) + "</div>" +
      '<div class="strengths">' + esc(model.strengths) + "</div>" +
      '<div class="tiny muted mt-1">Explanation: ' + esc(modelExplanationLabel(key)) + "</div>" +
      '<div class="score-row">' +
      '<div class="score"><div class="k">CV F1 (pos.)</div><div class="v">' + score(model.cv.f1.mean) + "</div>" +
      '<div class="s">&plusmn; ' + score(model.cv.f1.std) + "</div></div>" +
      '<div class="score"><div class="k">Test F1 (pos.)</div><div class="v">' + score(model.metrics.f1) + "</div>" +
      '<div class="s">held-out</div></div>' +
      '<div class="score"><div class="k">ROC-AUC</div><div class="v">' + score(model.metrics.roc_auc) + "</div>" +
      '<div class="s">test set</div></div></div>' +
      '<div class="row mt-2" style="justify-content:space-between"><span class="tiny muted">' +
      model.test_samples + " test records</span>" +
      '<a class="card-link" href="#/predict">Score a patient</a></div></div>'
    );
  }

  function renderModels() {
    const models = APP.data.models;
    const training = APP.data.training;
    const selectedKey = models.best_model.key;
    const selected = models.models[selectedKey];
    const svm = models.models.svm;
    const verification = training.run.verification || {};
    const verifiedCount = Object.keys(verification.models || {}).filter(function (key) {
      return verification.models[key].passed;
    }).length;
    const bestAucKey = models.model_order.reduce(function (best, key) {
      const current = models.models[key].cv.roc_auc.mean;
      return current > models.models[best].cv.roc_auc.mean ? key : best;
    }, models.model_order[0]);

    const comparisonRows = models.model_order
      .map(function (key) {
        const model = models.models[key];
        const macro = macroF1(model);
        const spec = specificity(model);
        return (
          "<tr><td class=\"model-cell\"><span class=\"cell-dot\" style=\"--dot:" + modelColor(key) + '"></span>' +
          esc(model.name) + "</td>" +
          '<td class="num">' + score(model.cv.f1.mean) + ' <span class="tiny muted">&plusmn; ' +
          score(model.cv.f1.std) + "</span></td>" +
          '<td class="num">' + score(model.metrics.f1) + "</td>" +
          '<td class="num">' + (macro === null ? "&mdash;" : score(macro)) + "</td>" +
          '<td class="num">' + pct(model.metrics.precision) + "</td>" +
          '<td class="num">' + pct(model.metrics.recall) + "</td>" +
          '<td class="num">' + (spec === null ? "&mdash;" : pct(spec)) + "</td>" +
          '<td class="num">' + score(model.metrics.roc_auc) + "</td>" +
          '<td class="num">' + pct(model.metrics.accuracy) + "</td>" +
          "<td>" + (key === selectedKey
            ? '<span class="badge blue">Selected</span>'
            : '<span class="badge gray">Compared</span>') + "</td></tr>"
        );
      })
      .join("");

    const matrix = selected.confusion_matrix;
    const cmCells = [
      { label: "True negative", value: matrix.tn, cls: "positive" },
      { label: "False positive", value: matrix.fp, cls: "negative" },
      { label: "False negative", value: matrix.fn, cls: "negative" },
      { label: "True positive", value: matrix.tp, cls: "positive" },
    ]
      .map(function (cell) {
        return (
          '<div class="cm-cell ' + cell.cls + '"><div class="n">' + cell.value + "</div>" +
          '<div class="t">' + cell.label + "</div></div>"
        );
      })
      .join("");

    const reportRows = selected.classification_report
      .map(function (row) {
        return (
          "<tr><td>" + esc(row.label) + "</td>" +
          '<td class="num">' + score(row.precision) + "</td>" +
          '<td class="num">' + score(row.recall) + "</td>" +
          '<td class="num">' + score(row.f1) + "</td>" +
          '<td class="num">' + row.support + "</td></tr>"
        );
      })
      .join("");

    const legend = models.model_order
      .map(function (key) {
        return (
          '<span class="legend-item"><span class="legend-swatch" style="--swatch:' + modelColor(key) +
          '"></span>' + esc(models.models[key].name) + "</span>"
        );
      })
      .join("");

    const pipeline = (training.pipeline_steps || [])
      .map(function (step, index) {
        return (
          '<div class="timeline-item"><span class="timeline-num">' + String(index + 1).padStart(2, "0") + "</span>" +
          '<div><div class="timeline-title">' + esc(step.title) + "</div>" +
          '<div class="timeline-detail">' + esc(step.detail) + "</div></div></div>"
        );
      })
      .join("");

    const verificationRows = Object.keys(verification.models || {})
      .map(function (key) {
        const item = verification.models[key];
        return (
          '<div class="kv-row"><span class="k"><span class="cell-dot" style="--dot:' + modelColor(key) + '"></span>' +
          esc(models.models[key].name) + "</span>" +
          '<span class="v">' + (item.passed
            ? '<span class="badge green">Verified</span>'
            : '<span class="badge red">Failed</span>') +
          ' <span class="tiny muted">max diff ' + Number(item.max_abs_probability_diff).toExponential(1) +
          "</span></span></div>"
        );
      })
      .join("");

    return (
      '<div class="page">' +
      '<div class="page-head"><div><span class="eyebrow">Model development</span>' +
      '<h1 class="mt-1">Four classifiers, one decision rule</h1>' +
      "<p>Cross-validated selection, a stratified hold-out evaluation and parity-verified inference. These are experimental models: held-out discrimination is weak in this synthetic sample and none is clinically validated.</p></div>" +
      '<div class="page-actions"><span class="badge ' + (verification.passed ? "green" : "red") + '">' +
      (verification.passed ? "Parity passed" : "Parity failed") + "</span>" +
      '<span class="date-chip">' + icon("calendar") + " Trained " + shortDate(training.run.trained_at) + "</span></div></div>" +

      '<div class="grid kpi-grid">' +
      metricCard({
        label: "Selected model",
        value: selected.acronym,
        icon: "shield",
        sub: esc(selected.name) + " &middot; CV F1 (pos.) " + score(selected.cv.f1.mean),
      }) +
      metricCard({
        label: "Best CV ROC-AUC",
        value: score(models.signal_assessment.best_cv_roc_auc),
        icon: "gauge",
        sub: esc(models.models[bestAucKey].name) + " &middot; close to chance",
      }) +
      metricCard({
        label: "Held-out patients",
        value: training.run.dataset.test_rows,
        icon: "users",
        sub: selected.test_positives + " positive &middot; " + selected.test_negatives + " negative",
      }) +
      metricCard({
        label: "Inference parity",
        value: verifiedCount + " / " + models.model_order.length,
        icon: "check",
        sub: "max probability difference &lt; 1e-8",
      }) +
      "</div>" +

      '<div class="section-head"><div><h2>Model comparison</h2>' +
      "<p>Cross-validation on the training partition, then a single stratified 80/20 hold-out.</p></div>" +
      '<span class="pill">' + icon("shield") + " P &ge; 0.50</span></div>" +
      '<div class="table-wrap"><table class="table" style="min-width:1080px"><thead><tr>' +
      "<th>Model</th><th class=\"num\">CV F1 (pos.)</th><th class=\"num\">Test F1 (pos.)</th>" +
      "<th class=\"num\">Macro F1</th><th class=\"num\">Precision</th><th class=\"num\">Recall</th>" +
      "<th class=\"num\">Specificity</th><th class=\"num\">ROC-AUC</th><th class=\"num\">Accuracy</th><th>Status</th>" +
      "</tr></thead><tbody>" + comparisonRows + "</tbody></table></div>" +
      '<p class="tiny muted" style="margin-top:8px;line-height:1.6">CV and Test F1 are positive-class F1. Macro F1 averages both classes. Specificity is TN / (TN + FP). Training/CV performance is not held-out performance.</p>' +
      '<div class="callout warn mt-2" role="note">' + icon("alert") +
      " <b>Signal quality and metric interpretation.</b> ROC-AUC values close to 0.50 indicate limited ability to distinguish positive from negative cases. " +
      "The selected model's held-out ROC-AUC is <b>" + score(selected.metrics.roc_auc) + "</b>. " +
      "SVM recall <b>" + pct(svm.metrics.recall) + "</b> is paired with specificity <b>" +
      pct(specificity(svm)) + "</b> and ROC-AUC <b>" + score(svm.metrics.roc_auc) +
      "</b>; its held-out predictions were all positive, so high recall alone is not evidence of strong performance. " +
      "No model has been clinically calibrated or externally validated.</div>" +

      '<div class="grid split-2-1 mt-2">' +
      '<div class="card lift"><div class="card-head"><div><div class="card-title">ROC curves</div>' +
      '<div class="card-sub">True positive rate against false positive rate on the held-out set</div></div>' +
      '<span class="badge gray">100 patients</span></div>' +
      rocChart(models) + '<div class="legend">' + legend + "</div></div>" +

      '<div class="card lift"><div class="card-head"><div><div class="card-title">Confusion matrix</div>' +
      '<div class="card-sub">' + esc(selected.name) + " &middot; threshold 0.50</div></div></div>" +
      '<div class="cm-grid">' + cmCells + "</div>" +
      '<div class="cm-axis"><span>Predicted model-negative &larr;</span><span>&rarr; predicted model-positive</span></div>' +
      '<div class="table-wrap mt-2" style="border:0"><table class="table" style="min-width:0"><thead><tr>' +
      "<th>Class</th><th class=\"num\">Prec.</th><th class=\"num\">Recall</th><th class=\"num\">F1</th><th class=\"num\">n</th>" +
      "</tr></thead><tbody>" + reportRows + "</tbody></table></div></div></div>" +

      sectionHead("Algorithms", "Same inputs and preprocessing &middot; different inductive biases.") +
      '<div class="grid split-even">' +
      models.model_order
        .map(function (key) {
          return modelCardHTML(key, selectedKey);
        })
        .join("") +
      "</div>" +

      '<div class="grid split-2-1 mt-2">' +
      '<div class="card lift"><div class="card-head"><div><div class="card-title">Training pipeline</div>' +
      '<div class="card-sub">Leakage-safe preprocessing fitted inside each pipeline</div></div></div>' +
      '<div class="timeline">' + pipeline + "</div></div>" +
      '<div class="card lift"><div class="card-head"><div><div class="card-title">Run record</div>' +
      '<div class="card-sub">Saved artifacts served by the live API</div></div></div>' +
      '<div class="kv">' +
      '<div class="kv-row"><span class="k">Trained</span><span class="v">' + dateTime(training.run.trained_at) + "</span></div>" +
      '<div class="kv-row"><span class="k">Duration</span><span class="v">' + training.run.duration_seconds + " s</span></div>" +
      '<div class="kv-row"><span class="k">Split</span><span class="v">' + Math.round(training.run.split.train_size * 100) +
      " / " + Math.round(training.run.split.test_size * 100) + " stratified</span></div>" +
      '<div class="kv-row"><span class="k">Cross-validation</span><span class="v">' + training.run.cv.folds +
      "-fold " + esc(training.run.cv.strategy) + "</span></div>" +
      '<div class="kv-row"><span class="k">scikit-learn</span><span class="v">' +
      esc(training.run.environment.scikit_learn) + "</span></div>" +
      '<div class="kv-row"><span class="k">Python</span><span class="v">' + esc(training.run.environment.python) + "</span></div>" +
      "</div>" +
      '<div class="form-section-title">Inference parity</div>' + verificationRows +
      '<div class="callout mt-2 tiny">The hosted function replays the saved pipelines; it never retrains or edits metrics.</div>' +
      "</div></div>" +

      '<div class="callout warn mt-2" style="margin-bottom:6px">' + icon("alert") +
      " <b>Signal quality.</b> " + esc(models.signal_assessment.interpretation) +
      " No calibration study, reliability curve or external validation has been completed; model scores are demonstration outputs, not clinical probabilities.</div>" +
      "</div>"
    );
  }

  /* ======================================================================
     Dataset page
     ====================================================================== */
  function correlationStyle(value) {
    const magnitude = Math.abs(Number(value) || 0);
    if (value >= 0) {
      return "background:rgba(37,99,235," + (0.07 + magnitude * 0.78).toFixed(2) + ");" +
        "color:" + (magnitude > 0.55 ? "#ffffff" : "#0f172a");
    }
    return "background:rgba(100,116,139," + (0.08 + magnitude * 0.62).toFixed(2) + ");" +
      "color:" + (magnitude > 0.55 ? "#ffffff" : "#0f172a");
  }

  function previewCell(column, value) {
    if (column === "Heart Disease") {
      return Number(value) === 1
        ? '<span class="badge red">Disease</span>'
        : '<span class="badge green">No disease</span>';
    }
    if (typeof value === "number") {
      return Number.isInteger(value) ? String(value) : num(value, 1);
    }
    return esc(value);
  }

  function datasetOverviewPanel(profile) {
    const preview = profile.preview || [];
    const columns = preview.length ? Object.keys(preview[0]) : [];
    const rows = preview
      .slice(0, 8)
      .map(function (row) {
        return (
          "<tr>" + columns
            .map(function (column) {
              return "<td>" + previewCell(column, row[column]) + "</td>";
            })
            .join("") + "</tr>"
        );
      })
      .join("");

    const positives = profile.target_counts.disease || 0;
    const negatives = profile.target_counts.no_disease || 0;
    const sex = profile.sex_distribution;
    const sexRows = hbars(
      sex.labels.map(function (label, index) {
        const withDisease = sex.disease[index];
        const withoutDisease = sex.no_disease[index];
        const total = withDisease + withoutDisease;
        const rate = total ? (withDisease / total) * 100 : 0;
        return {
          label: label + " (n=" + total + ")",
          value: rate / 100,
          display: rate.toFixed(1) + "%",
          color: index === 0 ? "#2563eb" : "#0ea5e9",
        };
      })
    );

    return (
      '<div class="grid split-2-1">' +
      '<div class="card lift"><div class="card-head"><div><div class="card-title">Record preview</div>' +
      '<div class="card-sub">First eight rows &middot; all eleven columns</div></div>' +
      '<span class="badge gray">' + profile.shape.rows + " rows</span></div>" +
      '<div class="table-wrap"><table class="table" style="min-width:900px"><thead><tr>' +
      columns.map(function (column) {
        return "<th>" + esc(column) + "</th>";
      }).join("") +
      "</tr></thead><tbody>" + rows + "</tbody></table></div>" +
      '<p class="tiny muted mt-2">Source file: ' + esc(APP.data.dataset.source_file) +
      " &middot; " + profile.feature_count + " independent features plus the target. " +
      "Scroll horizontally to see all eleven columns.</p></div>" +

      '<div class="card lift"><div class="card-head"><div><div class="card-title">Target distribution</div>' +
      '<div class="card-sub">0 = no disease &middot; 1 = heart disease</div></div></div>' +
      '<div class="donut-wrap">' +
      donut(
        [
          { value: positives, color: "#dc2626" },
          { value: negatives, color: "#2563eb" },
        ],
        pctRaw(profile.target_prevalence, 1),
        "heart disease",
        148
      ) +
      '<div class="donut-legend">' +
      '<div class="donut-row"><span class="legend-swatch" style="--swatch:#dc2626"></span>Disease <b>' + positives + "</b></div>" +
      '<div class="donut-row"><span class="legend-swatch" style="--swatch:#2563eb"></span>No disease <b>' + negatives + "</b></div>" +
      '</div></div>' +
      '<div class="form-section-title">Disease rate by sex</div>' + sexRows +
      '<div class="form-section-title">Data quality</div>' +
      '<div class="kv">' +
      '<div class="kv-row"><span class="k">Missing values</span><span class="v">' + profile.missing_total + "</span></div>" +
      '<div class="kv-row"><span class="k">Duplicate rows</span><span class="v">' + profile.duplicate_rows + "</span></div>" +
      '<div class="kv-row"><span class="k">Memory footprint</span><span class="v">' + num(profile.memory_kb, 1) + " KB</span></div>" +
      "</div></div></div>"
    );
  }

  function datasetNumericPanel(profile) {
    const rows = profile.numeric_summary
      .map(function (item) {
        return (
          "<tr><td class=\"model-cell\">" + esc(item.label) + "</td>" +
          '<td class="num">' + num(item.mean, 2) + "</td>" +
          '<td class="num">' + num(item.std, 2) + "</td>" +
          '<td class="num">' + num(item.min, 1) + "</td>" +
          '<td class="num">' + num(item.q1, 1) + "</td>" +
          '<td class="num">' + num(item.median, 1) + "</td>" +
          '<td class="num">' + num(item.q3, 1) + "</td>" +
          '<td class="num">' + num(item.max, 1) + "</td></tr>"
        );
      })
      .join("");

    const spread = profile.numeric_summary
      .map(function (item) {
        const span = Math.max(1, item.max - item.min);
        const iqrStart = ((item.q1 - item.min) / span) * 100;
        const iqrWidth = ((item.q3 - item.q1) / span) * 100;
        const median = ((item.median - item.min) / span) * 100;
        return (
          '<div class="driver"><div class="driver-head"><span>' + esc(item.label) + "</span>" +
          "<b>" + num(item.q1, 1) + " &ndash; " + num(item.q3, 1) + "</b></div>" +
          '<div class="driver-track" style="position:relative;height:8px">' +
          '<div class="driver-fill" style="position:absolute;left:' + iqrStart.toFixed(1) + "%;width:" +
          Math.max(2, iqrWidth).toFixed(1) + '%;--driver:#2563eb"></div>' +
          '<div style="position:absolute;top:-2px;left:' + median.toFixed(1) + "%;width:2px;height:12px;background:#0f172a\"></div>" +
          "</div></div>"
        );
      })
      .join("");

    return (
      '<div class="grid split-2-1">' +
      '<div class="card lift"><div class="card-head"><div><div class="card-title">Numerical summary</div>' +
      '<div class="card-sub">Descriptive statistics across 500 records</div></div></div>' +
      '<div class="table-wrap"><table class="table" style="min-width:680px"><thead><tr>' +
      "<th>Feature</th><th class=\"num\">Mean</th><th class=\"num\">Std</th><th class=\"num\">Min</th>" +
      "<th class=\"num\">Q1</th><th class=\"num\">Median</th><th class=\"num\">Q3</th><th class=\"num\">Max</th>" +
      "</tr></thead><tbody>" + rows + "</tbody></table></div></div>" +
      '<div class="card lift"><div class="card-head"><div><div class="card-title">Interquartile ranges</div>' +
      '<div class="card-sub">Middle 50% with the median marked</div></div></div>' + spread +
      '<div class="callout mt-2 tiny">Numerical features are standardised inside every model pipeline, fitted on the training partition only.</div>' +
      "</div></div>"
    );
  }

  function datasetCategoricalPanel(profile) {
    const cards = Object.keys(profile.category_target)
      .map(function (key) {
        const label = APP.data.dataset.column_labels[key] || key;
        const categories = profile.category_target[key];
        const rows = categories.map(function (item) {
          return {
            label: item.category + " (n=" + item.total + ")",
            value: item.rate / 100,
            display: item.rate.toFixed(1) + "%",
            color: key === "sex" ? "#2563eb" : "#0ea5e9",
          };
        });
        return (
          '<div class="card lift"><div class="card-head"><div><div class="card-title">' + esc(label) + "</div>" +
          '<div class="card-sub">Heart disease rate by category</div></div>' +
          '<span class="badge gray">' + categories.length + " groups</span></div>" +
          hbars(rows) +
          '<p class="tiny muted mt-2">A rate near 50% indicates no meaningful separation in this synthetic sample.</p></div>'
        );
      })
      .join("");
    return '<div class="grid split-even">' + cards + "</div>";
  }

  function datasetCorrelationPanel(profile) {
    const correlation = profile.correlation;
    const labels = correlation.labels;
    const matrix = correlation.matrix;
    const head = "<tr><th></th>" + labels.map(function (label) {
      return "<th>" + esc(label) + "</th>";
    }).join("") + "</tr>";
    const body = matrix
      .map(function (row, rowIndex) {
        return (
          "<tr><th class=\"row-head\">" + esc(labels[rowIndex]) + "</th>" +
          row
            .map(function (value, columnIndex) {
              return (
                '<td style="' + correlationStyle(value) + '" title="' +
                esc(labels[rowIndex] + " vs " + labels[columnIndex]) + '">' +
                Number(value).toFixed(2) + "</td>"
              );
            })
            .join("") + "</tr>"
        );
      })
      .join("");

    return (
      '<div class="grid split-2-1">' +
      '<div class="card lift"><div class="card-head"><div><div class="card-title">Correlation matrix</div>' +
      '<div class="card-sub">Pearson correlation across numerical features and the target</div></div></div>' +
      '<div class="table-wrap" style="border:0;overflow-x:auto"><table class="heatmap">' +
      "<thead>" + head + "</thead><tbody>" + body + "</tbody></table></div>" +
      '<div class="legend"><span class="legend-item"><span class="legend-swatch" style="--swatch:#2563eb"></span>Positive association</span>' +
      '<span class="legend-item"><span class="legend-swatch" style="--swatch:#64748b"></span>Negative association</span></div></div>' +
      '<div class="card lift"><div class="card-head"><div><div class="card-title">Reading the matrix</div>' +
      '<div class="card-sub">What to expect from this cohort</div></div></div>' +
      '<p class="small muted" style="line-height:1.7">Coefficients close to zero mean the feature carries little linear signal for the target. ' +
      "On this synthetic dataset every association is weak, which is why held-out discrimination sits near chance.</p>" +
      '<div class="kv mt-2">' +
      '<div class="kv-row"><span class="k">Missing values</span><span class="v">' + profile.missing_total + "</span></div>" +
      '<div class="kv-row"><span class="k">Duplicate rows</span><span class="v">' + profile.duplicate_rows + "</span></div>" +
      '<div class="kv-row"><span class="k">Memory footprint</span><span class="v">' + num(profile.memory_kb, 1) + " KB</span></div>" +
      '<div class="kv-row"><span class="k">Columns</span><span class="v">' + profile.shape.columns + " (10 features + target)</span></div>" +
      "</div>" +
      '<div class="callout warn mt-2 tiny">Correlation is not causation, and a synthetic sample cannot establish clinical relationships.</div>' +
      "</div></div>"
    );
  }

  function activateDatasetTab(key, focusTab) {
    APP.ui.datasetTab = key || "overview";
    const view = $("#view");
    if (view) {
      view.innerHTML = renderDataset();
      playAnimations();
    }
    if (focusTab) {
      const active = $('[data-action="dataset-tab"][data-tab="' + APP.ui.datasetTab + '"]');
      if (active) active.focus();
    }
  }

  function renderDataset() {
    const dataset = APP.data.dataset;
    const profile = dataset.profile;
    const tab = APP.ui.datasetTab || "overview";
    const tabs = [
      { key: "overview", label: "Overview" },
      { key: "numeric", label: "Numerical profile" },
      { key: "categorical", label: "Categorical associations" },
      { key: "correlations", label: "Correlations" },
    ]
      .map(function (item) {
        return (
          '<button type="button" class="tab' + (tab === item.key ? " active" : "") + '"' +
          ' role="tab" id="datasetTab-' + item.key + '" aria-selected="' + (tab === item.key ? "true" : "false") + '"' +
          ' aria-controls="datasetPanel" tabindex="' + (tab === item.key ? "0" : "-1") + '"' +
          ' data-action="dataset-tab" data-tab="' + item.key + '">' + item.label + "</button>"
        );
      })
      .join("");

    let panel = "";
    if (tab === "numeric") panel = datasetNumericPanel(profile);
    else if (tab === "categorical") panel = datasetCategoricalPanel(profile);
    else if (tab === "correlations") panel = datasetCorrelationPanel(profile);
    else panel = datasetOverviewPanel(profile);

    return (
      '<div class="page">' +
      '<div class="page-head"><div><span class="eyebrow">Source data</span>' +
      '<h1 class="mt-1">Synthetic hospital cohort</h1>' +
      "<p>" + profile.shape.rows + " patient records, " + profile.shape.columns +
      " columns, published from " + esc(dataset.source_file) + ".</p></div>" +
      '<div class="page-actions"><span class="badge blue">Synthetic dataset</span>' +
      '<span class="date-chip">' + icon("table") + " 0 missing &middot; 0 duplicates</span></div></div>" +

      '<div class="grid kpi-grid">' +
      metricCard({ label: "Patients", value: profile.shape.rows, icon: "users", sub: "complete records" }) +
      metricCard({ label: "Clinical features", value: profile.feature_count, icon: "layers", sub: "plus one target column" }) +
      metricCard({ label: "Disease prevalence", value: pctRaw(profile.target_prevalence), icon: "heart", sub: "266 positive &middot; 234 negative" }) +
      metricCard({ label: "Data quality", value: "Clean", icon: "check", sub: "no missing values or duplicate rows" }) +
      "</div>" +

      '<div class="tabs mt-2" role="tablist" aria-label="Dataset views">' + tabs + "</div>" +
      '<div id="datasetPanel" role="tabpanel" aria-labelledby="datasetTab-' + tab + '" tabindex="0">' +
      panel + "</div>" +

      '<div class="callout mt-2" style="margin-bottom:6px">' + icon("shield") +
      " <b>About this data.</b> The cohort is a synthetic teaching dataset generated for an academic machine-learning project. " +
      "It does not describe real patients, and the metrics reported here should not be treated as clinical evidence.</div>" +
      "</div>"
    );
  }

  /* ======================================================================
     History
     ====================================================================== */
  function historyMatches(record, query, filter) {
    if (filter === "disease" && Number(record.prediction) !== 1) return false;
    if (filter === "no-disease" && Number(record.prediction) === 1) return false;
    if (filter === "high" && Number(record.probability) < 0.65) return false;
    if (filter === "low" && Number(record.probability) >= 0.35) return false;
    if (!query) return true;
    const haystack = [
      record.modelName,
      record.label,
      record.riskLabel,
      record.patient && patientSummary(record.patient),
      record.patient && record.patient.age,
      record.patient && record.patient.sex,
      pct(record.probability),
      dateTime(record.at),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.indexOf(query.toLowerCase()) !== -1;
  }

  function filteredHistory() {
    const query = (APP.ui.historyQuery || "").trim();
    const filter = APP.ui.historyFilter || "all";
    return getHistory().filter(function (record) {
      return historyMatches(record, query, filter);
    });
  }

  function historyTableHTML(records) {
    if (!records.length) {
      const emptySearch = getHistory().length > 0;
      return (
        '<div class="card lift"><div class="empty">' +
        '<div class="empty-icon">' + icon(emptySearch ? "search" : "clock") + "</div>" +
        "<h3>" + (emptySearch ? "No matching records" : "No model assessments saved yet") + "</h3>" +
        "<p>" + (emptySearch
          ? "Try a different search term or clear the filter."
          : "Every successful assessment is saved here for this browser account.") + "</p>" +
        (emptySearch
          ? '<button class="btn sm mt-2" data-action="clear-history-filters">Clear filters</button>'
          : '<a class="btn primary sm mt-2" href="#/predict">' + icon("plus") + " Run first assessment</a>") +
        "</div></div>"
      );
    }

    const rows = records
      .map(function (record) {
        return (
          "<tr>" +
          '<td><div class="strong">' + esc(patientSummary(record.patient)) +
          (record.assessment ? ' <span class="badge blue">Guided</span>' : "") + "</div>" +
          '<div class="tiny muted">' + esc(record.id) + "</div></td>" +
          "<td>" + esc(record.modelName || modelName(record.model)) + "</td>" +
          '<td class="num">' + probabilityCell(record.probability) + "</td>" +
          "<td>" + outcomeBadge(record) + "</td>" +
          '<td><span class="tiny muted">' + esc(normalizeScoreBandLabel(record.riskLabel)) + "</span></td>" +
          "<td>" + dateTime(record.at) + "</td>" +
          '<td><div class="row-actions">' +
          '<button type="button" class="action-btn export" data-action="download-record" data-id="' +
          esc(record.id) + '" title="Download this record as CSV" aria-label="Download record">' +
          icon("download") + "</button>" +
          '<button type="button" class="action-btn delete" data-action="delete-record" data-id="' +
          esc(record.id) + '" title="Delete this record" aria-label="Delete record">' +
          icon("trash") + "</button></div></td></tr>"
        );
      })
      .join("");

    return (
      '<div class="table-wrap"><table class="table" style="min-width:860px"><thead><tr>' +
      "<th>Patient</th><th>Model</th><th class=\"num\">Model score</th><th>Model classification</th>" +
      "<th>Score band</th><th>Recorded</th><th class=\"num\">Actions</th></tr></thead>" +
      "<tbody>" + rows + "</tbody></table></div>"
    );
  }

  function historyMetaHTML(records) {
    const total = getHistory().length;
    return (
      "<span class=\"tiny muted\" id=\"historyMeta\">" +
      (records.length === total
        ? total + (total === 1 ? " record" : " records") + " saved in this browser"
        : records.length + " of " + total + " records") +
      "</span>"
    );
  }

  function renderHistory() {
    const records = filteredHistory();
    const total = getHistory().length;
    return (
      '<div class="page">' +
      '<div class="page-head"><div><span class="eyebrow">Assessment records</span>' +
      '<h1 class="mt-1">Model assessment history</h1>' +
      "<p>Private to this browser account. Export a copy before clearing your records.</p></div>" +
      '<div class="page-actions">' +
      '<button type="button" class="btn green" data-action="export-csv"' + (total ? "" : " disabled") + ">" +
      icon("download") + " Export CSV</button>" +
      '<button type="button" class="btn outline-green" data-action="export-json"' + (total ? "" : " disabled") + ">" +
      icon("file") + " Export JSON</button>" +
      '<button type="button" class="btn outline-red" data-action="clear-history"' + (total ? "" : " disabled") + ">" +
      icon("trash") + " Clear all</button></div></div>" +

      '<div class="card lift">' +
      '<div class="toolbar">' +
      '<div class="search">' + icon("search") +
      '<input type="search" id="historySearch" placeholder="Search by patient, model or date\u2026" ' +
      'aria-label="Search model assessment history" value="' + esc(APP.ui.historyQuery) + '" /></div>' +
      '<select class="select" id="historyFilter" aria-label="Filter by model classification or score band">' +
      [
        { value: "all", label: "All records" },
        { value: "disease", label: "Model positive" },
        { value: "no-disease", label: "Model negative" },
        { value: "high", label: "Model score \u2265 65%" },
        { value: "low", label: "Model score < 35%" },
      ]
        .map(function (option) {
          return '<option value="' + option.value + '"' +
            (APP.ui.historyFilter === option.value ? " selected" : "") + ">" + option.label + "</option>";
        })
        .join("") +
      "</select>" + historyMetaHTML(records) + "</div>" +
      '<div id="historyTableWrap">' + historyTableHTML(records) + "</div></div>" +

      '<div class="callout mt-2" style="margin-bottom:6px">' + icon("shield") +
      " <b>Storage.</b> Records live in this browser's local storage under your account email. " +
      "Clearing browser data or using another device will make them unavailable.</div>" +
      "</div>"
    );
  }

  function refreshHistoryTable() {
    const wrap = $("#historyTableWrap");
    if (!wrap) return;
    const records = filteredHistory();
    wrap.innerHTML = historyTableHTML(records);
    const meta = $("#historyMeta");
    if (meta) meta.outerHTML = historyMetaHTML(records);
    playAnimations();
  }

  /* ======================================================================
     Downloads
     ====================================================================== */
  function downloadFile(filename, content, type) {
    const blob = new Blob([content], { type: type || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1200);
  }

  function csvCell(value) {
    const text = String(value === null || value === undefined ? "" : value);
    return '"' + text.replace(/"/g, '""') + '"';
  }

  function recordToCsv(record) {
    const patient = record.patient || {};
    return [
      record.at,
      record.modelName || record.model,
      record.probability,
      record.prediction,
      modelClassificationShort(record.prediction),
      normalizeScoreBandLabel(record.riskLabel),
      patient.age,
      patient.sex,
      patient.blood_pressure,
      patient.cholesterol,
      patient.bmi,
      patient.physical_activity,
      patient.stress_level,
      patient.smoker,
      patient.diabetes,
      patient.family_history,
      record.id,
    ]
      .map(csvCell)
      .join(",");
  }

  const CSV_HEADER = [
    "Recorded",
    "Model",
    "Model score",
    "Model classification code",
    "Model classification",
    "Score band",
    "Age",
    "Sex",
    "Blood pressure",
    "Cholesterol",
    "BMI",
    "Physical activity",
    "Stress level",
    "Smoker",
    "Diabetes",
    "Family history",
    "Record ID",
  ]
    .map(csvCell)
    .join(",");

  function exportHistoryCsv() {
    const records = getHistory();
    if (!records.length) {
      toast("There is no history to export.", "error");
      return;
    }
    const body = records.map(recordToCsv).join("\r\n");
    downloadFile(
      "cardiocare-history-" + todayISO() + ".csv",
      CSV_HEADER + "\r\n" + body,
      "text/csv;charset=utf-8"
    );
    toast("History exported as CSV.", "success");
  }

  function exportHistoryJson() {
    const records = getHistory();
    if (!records.length) {
      toast("There is no history to export.", "error");
      return;
    }
    downloadFile(
      "cardiocare-history-" + todayISO() + ".json",
      JSON.stringify({ account: APP.user.email, exportedAt: new Date().toISOString(), records: records }, null, 2),
      "application/json;charset=utf-8"
    );
    toast("History exported as JSON.", "success");
  }

  function downloadRecord(id) {
    const record = getHistory().find(function (item) {
      return item.id === id;
    });
    if (!record) return;
    downloadFile(
      "cardiocare-record-" + id + ".csv",
      CSV_HEADER + "\r\n" + recordToCsv(record),
      "text/csv;charset=utf-8"
    );
    toast("Record downloaded.", "success");
  }

  function downloadCurrentResult() {
    if (!APP.ui.result || !APP.ui.lastPatient) {
      toast("Run a prediction before downloading the result.", "error");
      return;
    }
    const payload = APP.ui.result;
    const saved = getHistory().find(function (item) {
      return item.id === APP.ui.resultRecordId;
    });
    const record = saved || {
      id: "unsaved",
      at: new Date().toISOString(),
      model: (APP.data.models.model_order.find(function (key) {
        return modelName(key) === payload.model_name;
      })) || selectedModelKey(),
      modelName: payload.model_name || modelName(selectedModelKey()),
      probability: payload.probability,
      prediction: payload.prediction,
      label: payload.label,
      riskLabel: (payload.risk_band && payload.risk_band.label) || "",
      patient: APP.ui.lastPatient,
    };
    downloadFile(
      "cardiocare-result-" + todayISO() + ".csv",
      CSV_HEADER + "\r\n" + recordToCsv(record),
      "text/csv;charset=utf-8"
    );
    toast("Assessment downloaded.", "success");
  }

  function clearAllHistory() {
    if (!getHistory().length) return;
    const confirmed = window.confirm(
      "Delete every saved prediction for this account? This cannot be undone. Export a copy first if you need one."
    );
    if (!confirmed) return;
    if (!clearHistory()) {
      toast("History could not be cleared. Check browser storage settings.", "error");
      return;
    }
    toast("Assessment history cleared.", "success");
    if (APP.route === "history" || APP.route === "dashboard" || APP.route === "profile") {
      renderRoute();
    }
  }

  function deleteRecord(id) {
    const confirmed = window.confirm("Delete this prediction record? This cannot be undone.");
    if (!confirmed) return;
    if (!removeHistory(id)) {
      toast("The record could not be deleted. Check browser storage settings.", "error");
      return;
    }
    toast("Record deleted.", "success");
    if (APP.route === "dashboard") {
      renderRoute();
    } else {
      refreshHistoryTable();
    }
  }

  function clearHistoryFilters() {
    APP.ui.historyQuery = "";
    APP.ui.historyFilter = "all";
    const search = $("#searchInput");
    if (search) search.value = "";
    renderRoute();
  }

  /* ======================================================================
     Profile
     ====================================================================== */
  function renderProfile() {
    const history = getHistory();
    const last = history[0];
    const created = APP.user.createdAt ? longDate(APP.user.createdAt) : "—";
    return (
      '<div class="page">' +
      '<div class="page-head"><div><span class="eyebrow">Account</span>' +
      '<h1 class="mt-1">Your profile</h1>' +
      "<p>Manage the local account that holds your model assessment history.</p></div>" +
      '<div class="page-actions"><span class="badge ' + (APP.user.demo ? "blue" : "gray") + '">' +
      (APP.user.demo ? "Demo account" : "Local account") + "</span>" +
      '<span class="date-chip">' + icon("calendar") + " Joined " + created + "</span></div></div>" +

      '<div class="grid split-2-1">' +
      "<div>" +
      '<div class="card lift profile-card"><span class="avatar lg">' + esc(initials(APP.user.name)) + "</span>" +
      '<div class="profile-identity"><h3>' + esc(APP.user.name) + "</h3>" +
      "<p>" + esc(APP.user.email) + "</p>" +
      '<div class="row mt-1"><span class="badge blue">' + esc(APP.user.role || "Clinician") + "</span>" +
      (APP.user.hospital ? '<span class="badge gray">' + esc(APP.user.hospital) + "</span>" : "") +
      "</div></div></div>" +

      '<div class="card lift mt-2"><div class="card-head"><div><div class="card-title">Personal details</div>' +
      '<div class="card-sub">Shown across the workspace and in exported records</div></div></div>' +
      '<form id="profileForm" novalidate>' +
      '<div class="form-grid" style="grid-template-columns:repeat(2,minmax(0,1fr))">' +
      '<div class="field"><label class="field-label" for="profileName">Full name' +
      requiredMarkHTML() + '</label>' +
      '<input type="text" id="profileName" name="name" value="' + esc(APP.user.name) + '" required ' +
      'aria-describedby="profileNameError" />' +
      '<div class="field-error" id="profileNameError" role="alert"></div></div>' +
      '<div class="field"><label class="field-label" for="profileEmail">Email address</label>' +
      '<input type="email" id="profileEmail" value="' + esc(APP.user.email) + '" disabled /></div>' +
      '<div class="field"><label class="field-label" for="profileRole">Role</label>' +
      '<input type="text" id="profileRole" name="role" value="' + esc(APP.user.role || "") +
      '" placeholder="Clinician" /></div>' +
      '<div class="field"><label class="field-label" for="profileHospital">Hospital or unit</label>' +
      '<input type="text" id="profileHospital" name="hospital" value="' + esc(APP.user.hospital || "") +
      '" placeholder="Optional" /></div></div>' +
      '<div class="row mt-2" style="justify-content:space-between">' +
      '<span class="tiny muted">Email cannot be changed in this demo.</span>' +
      '<button type="submit" class="btn primary" id="profileSave">Save changes</button></div>' +
      "</form></div>" +

      '<div class="card lift mt-2"><div class="card-head"><div><div class="card-title">Workspace storage</div>' +
      '<div class="card-sub">Local browser storage (not encrypted)</div></div></div>' +
      '<div class="kv">' +
      '<div class="kv-row"><span class="k">Model assessments saved</span><span class="v">' + history.length + "</span></div>" +
      '<div class="kv-row"><span class="k">Most recent</span><span class="v">' +
      (last ? timeAgo(last.at) : "No assessments yet") + "</span></div>" +
      '<div class="kv-row"><span class="k">Storage location</span><span class="v">Browser local storage</span></div>' +
      '<div class="kv-row"><span class="k">Account created</span><span class="v">' + created + "</span></div>" +
      "</div>" +
      '<div class="callout warn mt-2 tiny">' + icon("alert") +
      " <b>Privacy notice.</b> Browser storage is not secure medical-record storage. Do not enter real patient-identifiable or confidential information. " +
      "Prediction inputs are sent to the CardioCare API for scoring; the API does not save them.</div>" +
      '<div class="row mt-2"><button type="button" class="btn outline-green" data-action="export-account">' +
      icon("download") + " Download my data</button>" +
      '<a class="btn ghost" href="#/history">Open history</a></div></div>' +
      "</div>" +

      '<div class="stack">' +
      '<div class="card lift"><div class="card-head"><div><div class="card-title">Session</div>' +
      '<div class="card-sub">Signed in on this device</div></div></div>' +
      '<div class="kv">' +
      '<div class="kv-row"><span class="k">Email</span><span class="v">' + esc(APP.user.email) + "</span></div>" +
      '<div class="kv-row"><span class="k">Method</span><span class="v">Local demo authentication</span></div>' +
      '<div class="kv-row"><span class="k">History records</span><span class="v">' + history.length + "</span></div>" +
      "</div>" +
      '<button type="button" class="btn wide mt-2" data-action="signout">' + icon("logout") + " Sign out</button></div>" +

      '<div class="card lift danger-zone"><div class="card-head"><div><div class="card-title">Danger zone</div>' +
      '<div class="card-sub">These actions cannot be undone</div></div></div>' +
      '<p class="tiny muted" style="line-height:1.6">Clearing history removes every assessment for this account. ' +
      "Deleting the account also removes the login and its saved predictions from this browser.</p>" +
      '<button type="button" class="btn outline-red wide mt-2" data-action="clear-history"' +
      (history.length ? "" : " disabled") + ">" + icon("trash") + " Clear assessment history</button>" +
      '<button type="button" class="btn red wide mt-1" data-action="delete-account">' +
      icon("trash") + " Delete account</button></div>" +
      "</div></div>" +

      '<div class="callout mt-2" style="margin-bottom:6px">' + icon("shield") +
      " <b>Demo authentication.</b> Passwords are stored as salted PBKDF2-SHA-256 hashes in this browser; plaintext passwords are never stored. " +
      "This is still a local prototype: account separation is not a server-enforced security boundary, and anyone with access to this browser profile can modify local storage.</div>" +
      "</div>"
    );
  }

  function handleProfileSubmit(event) {
    event.preventDefault();
    const nameInput = $("#profileName");
    const field = nameInput ? nameInput.closest(".field") : null;
    const name = nameInput ? nameInput.value.trim() : "";
    if (name.length < 2) {
      if (field) {
        field.classList.add("invalid");
        const error = field.querySelector(".field-error");
        if (error) error.textContent = "Enter your full name.";
      }
      if (nameInput) nameInput.setAttribute("aria-invalid", "true");
      if (nameInput) nameInput.focus();
      toast("Please enter your full name.", "error");
      return;
    }
    if (field) {
      field.classList.remove("invalid");
      const error = field.querySelector(".field-error");
      if (error) error.textContent = "";
    }
    if (nameInput) nameInput.setAttribute("aria-invalid", "false");
    const updated = updateAccount(APP.user.email, {
      name: name,
      role: ($("#profileRole").value || "").trim() || "Clinician",
      hospital: ($("#profileHospital").value || "").trim(),
    });
    if (!updated) {
      toast("Profile changes could not be saved. Check browser storage settings.", "error");
      return;
    }
    renderChrome();
    renderRoute();
    toast("Profile updated.", "success");
  }

  function exportAccountData() {
    const payload = {
      exportedAt: new Date().toISOString(),
      account: {
        name: APP.user.name,
        email: APP.user.email,
        role: APP.user.role || "",
        hospital: APP.user.hospital || "",
        createdAt: APP.user.createdAt || "",
      },
      history: getHistory(),
    };
    downloadFile(
      "cardiocare-account-" + todayISO() + ".json",
      JSON.stringify(payload, null, 2),
      "application/json;charset=utf-8"
    );
    toast("Account data downloaded.", "success");
  }

  function deleteAccount() {
    const confirmed = window.confirm(
      "Delete this account and all of its saved predictions from this browser? This cannot be undone."
    );
    if (!confirmed) return;
    const email = APP.user.email;
    const remaining = getAccounts().filter(function (account) {
      return normalizeEmail(account.email) !== normalizeEmail(email);
    });
    if (!saveAccounts(remaining)) {
      toast("The account could not be deleted because browser storage is unavailable.", "error");
      return;
    }
    const historyCleared = removeStore(historyKey(email));
    resetSessionScopedState();
    clearSession();
    APP.user = null;
    closeDrawer();
    closeNotifications();
    showAuth("signin");
    toast(
      historyCleared
        ? "Account deleted."
        : "Account deleted, but saved history could not be removed from this browser.",
      historyCleared ? "success" : "error"
    );
  }

  /* ======================================================================
     Event bindings
     ====================================================================== */
  function handleAction(action, element) {
    if (action === "signout") {
      signOut();
    } else if (action === "slide-prev") {
      goSlide(APP.ui.slide - 1);
    } else if (action === "slide-next") {
      goSlide(APP.ui.slide + 1);
    } else if (action === "slide-dot") {
      goSlide(Number(element.getAttribute("data-index")) || 0);
    } else if (action === "open-history") {
      closeNotifications();
      navigate("history");
    } else if (action === "reload") {
      window.location.reload();
    } else if (action === "dataset-tab") {
      activateDatasetTab(element.getAttribute("data-tab") || "overview", true);
    } else if (action === "prefill") {
      prefillAverages();
    } else if (action === "reset-assessment") {
      resetAssessment();
    } else if (action === "assessment-open") {
      openAssessment();
    } else if (action === "assessment-close") {
      closeAssessment(true);
    } else if (action === "assessment-prev") {
      const state = assessmentState();
      if (state.step > 1 && !state.busy) {
        const body = $("#assessmentBody");
        if (body) readDomIntoState(body);
        state.stageError = "";
        state.step -= 1;
        renderAssessmentModal();
        focusAssessmentContent();
      }
    } else if (action === "assessment-next") {
      const state = assessmentState();
      if (state.step < ASSESS_STEPS.length && !state.busy) {
        const body = $("#assessmentBody");
        if (body) readDomIntoState(body);
        const current = ASSESS_STEPS[state.step - 1];
        const error = validateAssessmentStage(current.key);
        if (error) {
          state.stageError = error;
          renderAssessmentModal();
          const target = focusAssessmentStage(current.key);
          if (target) {
            target.setAttribute("aria-invalid", "true");
            addAriaDescribedBy(target, "assessmentStageError");
          }
          return;
        }
        state.stageError = "";
        state.step += 1;
        renderAssessmentModal();
        focusAssessmentContent();
      }
    } else if (action === "assessment-run") {
      const body = $("#assessmentBody");
      if (body) readDomIntoState(body);
      assessmentState().stageError = "";
      handleAssessmentRun();
    } else if (action === "height-unit") {
      const unit = element.getAttribute("data-unit") === "ftin" ? "ftin" : "cm";
      const state = assessmentState();
      if (state.heightUnit !== unit) {
        state.heightUnit = unit;
        state.stageError = "";
        renderAssessmentModal();
        focusAssessmentContent();
      }
    } else if (action === "assessment-reset") {
      const wasOpen = Boolean(APP.ui.assessment.open);
      APP.ui.assessment = freshAssessmentState();
      APP.ui.assessment.open = wasOpen;
      APP.ui.assessmentVerification = null;
      if (wasOpen) {
        renderAssessmentModal();
        focusAssessmentContent();
      } else renderRoute();
      toast("Assessment cleared. Start again whenever you are ready.");
    } else if (action === "download-result") {
      downloadCurrentResult();
    } else if (action === "export-csv") {
      exportHistoryCsv();
    } else if (action === "export-json") {
      exportHistoryJson();
    } else if (action === "export-account") {
      exportAccountData();
    } else if (action === "clear-history") {
      clearAllHistory();
    } else if (action === "delete-record") {
      deleteRecord(element.getAttribute("data-id"));
    } else if (action === "download-record") {
      downloadRecord(element.getAttribute("data-id"));
    } else if (action === "clear-history-filters") {
      clearHistoryFilters();
    } else if (action === "delete-account") {
      deleteAccount();
    }
  }

  function bindEvents() {
    document.addEventListener("click", function (event) {
      const target = event.target;
      if (!target || !target.closest) return;

      const routeLink = target.closest("[data-route]");
      if (routeLink) closeDrawer();

      const actionEl = target.closest("[data-action]");
      if (actionEl) {
        event.preventDefault();
        handleAction(actionEl.getAttribute("data-action"), actionEl);
        return;
      }

      const panel = $("#notificationPanel");
      const notificationButton = $("#notificationButton");
      if (
        panel &&
        !panel.hidden &&
        !panel.contains(target) &&
        notificationButton &&
        !notificationButton.contains(target)
      ) {
        closeNotifications();
      }
    });

    document.addEventListener("keydown", function (event) {
      if (APP.ui.assessment.open) {
        if (event.key === "Escape") {
          event.preventDefault();
          closeAssessment(true);
          return;
        }
        if (event.key === "Tab") {
          trapModalFocus(event);
        }
        return;
      }

      const tab = event.target.closest && event.target.closest('[role="tab"][data-action="dataset-tab"]');
      if (!tab) {
        if (event.key === "Escape") {
          const sidebar = $("#sidebar");
          if (sidebar && sidebar.classList.contains("open")) {
            event.preventDefault();
            closeDrawer();
            return;
          }
          const panel = $("#notificationPanel");
          if (panel && !panel.hidden) {
            event.preventDefault();
            closeNotifications();
          }
        }
        return;
      }
      const tabs = $$('[role="tab"][data-action="dataset-tab"]');
      const index = tabs.indexOf(tab);
      let next = -1;
      if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
      else if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = tabs.length - 1;
      if (next >= 0) {
        event.preventDefault();
        activateDatasetTab(tabs[next].getAttribute("data-tab"), true);
      }
    });

    document.addEventListener("submit", function (event) {
      if (event.target.id === "authForm") {
        handleAuthSubmit(event);
      } else if (event.target.id === "predictForm") {
        handlePredictSubmit(event);
      } else if (event.target.id === "profileForm") {
        handleProfileSubmit(event);
      } else if (event.target.id === "globalSearch") {
        event.preventDefault();
        runGlobalSearch();
      }
    });

    document.addEventListener("input", function (event) {
      if (
        event.target.id === "authName" ||
        event.target.id === "authEmail" ||
        event.target.id === "authPassword"
      ) {
        clearFieldErrorFor(event.target);
        authMessage("");
      } else if (event.target.id === "profileName") {
        clearFieldErrorFor(event.target);
      } else if (event.target.closest("#predictForm")) {
        clearPredictFieldError(event.target);
      } else if (event.target.id === "historySearch") {
        APP.ui.historyQuery = event.target.value;
        const global = $("#searchInput");
        if (global) global.value = event.target.value;
        window.clearTimeout(bindEvents.historyTimer);
        bindEvents.historyTimer = window.setTimeout(refreshHistoryTable, 140);
      } else if (event.target.name && String(event.target.name).indexOf("assess-") === 0) {
        const name = String(event.target.name);
        if (name.indexOf("assess-stress-") === 0 || name.indexOf("assess-source-") === 0) return;
        if (name === "assess-height-ft" || name === "assess-height-in") {
          const feetInput = $("#assess-height-ft");
          const inchesInput = $("#assess-height-in");
          const cm = ftInToCm(
            feetInput ? feetInput.value : "",
            inchesInput ? inchesInput.value : ""
          );
          assessmentSet("height", { source: "user-reported", value: cm });
          validateHeightUnitFields();
          refreshBmiUI();
          clearAssessmentStageError();
          return;
        }
        const field = name.replace("assess-", "");
        const cur = assessmentGet(field) || { source: "user-reported", value: null };
        let value = event.target.value;
        if (event.target.type === "number" && value !== "") value = Number(value);
        assessmentSet(field, { source: cur.source, value: value });
        clearAssessmentStageError();
        if (event.target.type === "number") {
          const key = field.replace("value-", "");
          const item = ASSESS_SCHEMA.find(function (entry) { return entry.name === key; });
          if (item) validateAssessmentNumeric(event.target, item);
        }
        if (field === "height" || field === "weight") {
          refreshBmiUI();
        }
      }
    });

    document.addEventListener("change", function (event) {
      if (event.target.id === "historyFilter") {
        APP.ui.historyFilter = event.target.value;
        refreshHistoryTable();
      } else if (event.target.id === "modelSelect") {
        updatePredictModel(event.target.value);
        if (APP.ui.result && APP.ui.result.model_name !== modelName(event.target.value)) {
          toast("Model changed. Run the prediction again to score with this classifier.");
        }
      } else if (event.target.closest("#predictForm")) {
        clearPredictFieldError(event.target);
      } else if (event.target.name && String(event.target.name).indexOf("assess-source-") === 0) {
        const field = String(event.target.name).replace("assess-source-", "");
        const cur = assessmentGet(field) || { source: "unknown", value: null };
        assessmentSet(field, { source: event.target.value, value: cur.value });
        clearAssessmentStageError();
        if (APP.ui.assessment.open) {
          const selected = event.target.value;
          renderAssessmentModal();
          const replacement = document.querySelector(
            'input[name="assess-source-' + field + '"][value="' + selected + '"]'
          );
          if (replacement) replacement.focus();
        } else renderRoute();
      } else if (event.target.name && String(event.target.name).indexOf("assess-stress-") === 0) {
        const index = Number(String(event.target.name).replace("assess-stress-", ""));
        const selections = assessmentGet("stress_selections") || [];
        selections[index] = Number(event.target.value);
        assessmentSet("stress_selections", selections);
        const stress = calculateStress(selections);
        if (stress !== null) assessmentSet("stress_level", stress);
        const question = event.target.closest(".stress-q");
        if (question) {
          $$(".stress-btn", question).forEach(function (btn) { btn.classList.remove("selected"); });
          const chosen = event.target.closest(".stress-btn");
          if (chosen) chosen.classList.add("selected");
        }
        const help = $(".stress-help");
        if (help) {
          help.innerHTML = "Stress level: " + (stress !== null ? stress : "&ndash;") + " / 10 &middot; " +
            (stress !== null ? "Questionnaire-derived self-assessment" : "Not yet answered") + ".";
        }
      } else if (event.target.id === "assess-acknowledge") {
        assessmentState().acknowledged = event.target.checked;
        const runButton = $('[data-action="assessment-run"]');
        const review = collectAssessmentReview();
        if (runButton) runButton.disabled = !event.target.checked || !review.canPredict;
      } else if (event.target.name && String(event.target.name).indexOf("assess-value-") === 0) {
        const field = String(event.target.name).replace("assess-value-", "");
        const cur = assessmentGet(field) || { source: "self", value: null };
        assessmentSet(field, { source: cur.source || "self", value: Number(event.target.value) });
        clearAssessmentStageError();
      } else if (event.target.name && String(event.target.name).indexOf("assess-") === 0) {
        const field = String(event.target.name).replace("assess-", "");
        const cur = assessmentGet(field) || { source: "user-reported", value: null };
        let value = event.target.value;
        if (event.target.type === "number" && value !== "") value = Number(value);
        assessmentSet(field, { source: cur.source, value: value });
      }
    });

    document.addEventListener("keydown", function (event) {
      const tag = document.activeElement ? document.activeElement.tagName : "";
      const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if (event.key === "Tab" && APP.ui.assessment.open) {
        const card = $(".modal-card");
        if (card) {
          const focusables = $$("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])", card)
            .filter(function (el) { return !el.disabled && el.offsetParent !== null; });
          if (focusables.length) {
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (event.shiftKey && document.activeElement === first) {
              event.preventDefault();
              last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
              event.preventDefault();
              first.focus();
            }
          }
        }
      }
      if (event.key === "/" && !typing) {
        const input = $("#searchInput");
        if (input && input.offsetParent !== null) {
          event.preventDefault();
          input.focus();
          input.select();
        }
      }
      if (event.key === "Escape") {
        if (APP.ui.assessment.open) closeAssessment(true);
        closeNotifications();
        closeDrawer();
      }
    });

    window.addEventListener("hashchange", onRouteChange);
    window.addEventListener("resize", syncSidebarA11y);

    const menuButton = $("#menuButton");
    if (menuButton) {
      menuButton.addEventListener("click", function () {
        const sidebar = $("#sidebar");
        if (sidebar && sidebar.classList.contains("open")) closeDrawer();
        else openDrawer();
      });
    }

    const scrim = $("#sidebarScrim");
    if (scrim) scrim.addEventListener("click", closeDrawer);

    const notificationButton = $("#notificationButton");
    if (notificationButton) notificationButton.addEventListener("click", toggleNotifications);

    const notificationClose = $("#notificationClose");
    if (notificationClose) notificationClose.addEventListener("click", closeNotifications);

    const topUser = $("#topUser");
    if (topUser) {
      topUser.addEventListener("click", function () {
        navigate("profile");
      });
    }

    const passwordToggle = $("#passwordToggle");
    if (passwordToggle) passwordToggle.addEventListener("click", togglePassword);

    const authSwitch = $("#authSwitch");
    if (authSwitch) {
      authSwitch.addEventListener("click", function () {
        setAuthMode(APP.ui.authMode === "signup" ? "signin" : "signup");
        const email = $("#authEmail");
        if (email) email.focus();
      });
    }

    const demoLoginButton = $("#demoLogin");
    if (demoLoginButton) demoLoginButton.addEventListener("click", demoLogin);

    const forgotButton = $("#forgotButton");
    if (forgotButton) {
      forgotButton.addEventListener("click", function () {
        toast("Password reset is not available in this local demo. Use the demo button, sign in with your existing password, or create a new account.");
      });
    }
  }

  function runGlobalSearch() {
    const input = $("#searchInput");
    APP.ui.historyQuery = input ? input.value : "";
    if (APP.route === "history") {
      renderRoute();
      const local = $("#historySearch");
      if (local) local.value = APP.ui.historyQuery;
    } else {
      navigate("history");
    }
  }

  /* ======================================================================
     Boot
     ====================================================================== */
  async function loadData() {
    const files = ["data/dataset.json", "data/models.json", "data/training.json"];
    const responses = await Promise.all(
      files.map(function (file) {
        return fetch(file, { cache: "no-cache" });
      })
    );
    if (responses.some(function (response) { return !response.ok; })) {
      throw new Error("Published data files could not be loaded.");
    }
    const payloads = await Promise.all(
      responses.map(function (response) {
        return response.json();
      })
    );
    APP.data.dataset = payloads[0];
    APP.data.models = payloads[1];
    APP.data.training = payloads[2];
  }

  async function boot() {
    try {
      await loadData();
      APP.ui.selectedModel =
        APP.data.models.best_model.key || APP.data.models.model_order[0];
      migrateAccounts();
      await ensureDemoAccount();
      APP.ui.ready = true;

      const hadSession = hasStoredSessionRecord();
      const session = resolveSession();
      if (session) {
        resetSessionScopedState();
        APP.user = session.account;
        APP.sessionExpiresAt = session.expiresAt;
        enterApp();
        return;
      }
      showAuth("signin");
      if (hadSession) {
        authMessage(
          "Your previous session expired or could not be validated. Please sign in again."
        );
      }
    } catch (error) {
      APP.ui.ready = true;
      hideBootScreen();
      $("#authScreen").hidden = false;
      $("#appShell").hidden = true;
      authMessage(
        "The published dataset and model artifacts could not be loaded. " +
        "Check your connection and refresh the page."
      );
      toast("Workspace data unavailable.", "error");
    }
  }

  bindEvents();

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
