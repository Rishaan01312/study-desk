(() => {
  const form = document.querySelector("#study-form");
  const topicInput = document.querySelector("#topic-input");
  const formError = document.querySelector("#form-error");
  const sessionPanel = document.querySelector("#session-panel");
  const questionCard = document.querySelector("#question-card");
  const toast = document.querySelector("#toast");
  const settingsDialog = document.querySelector("#settings-dialog");
  const updateLogDialog = document.querySelector("#update-log-dialog");
  const confirmDialog = document.querySelector("#confirm-dialog");
  const resetAppDialog = document.querySelector("#reset-app-dialog");
  const actionConfirmDialog = document.querySelector("#action-confirm-dialog");
  const outOfHeartsDialog = document.querySelector("#out-of-hearts-dialog");
  const resourceShopDialog = document.querySelector("#resource-shop-dialog");
  const hintRefillDialog = document.querySelector("#hint-refill-dialog");
  const editSetDialog = document.querySelector("#edit-set-dialog");
  const devDialog = document.querySelector("#dev-dialog");
  const devAuthView = document.querySelector("#dev-auth-view");
  const devCommandView = document.querySelector("#dev-command-view");
  const devAuthForm = document.querySelector("#dev-auth-form");
  const devPasscodeInput = document.querySelector("#dev-passcode-input");
  const devAuthError = document.querySelector("#dev-auth-error");
  const devUnlockBtn = document.querySelector("#dev-unlock-btn");
  const devCommandForm = document.querySelector("#dev-command-form");
  const devCommandInput = document.querySelector("#dev-command-input");
  const devOutput = document.querySelector("#dev-output");
  const devMinimizeBtn = document.querySelector("#dev-minimize-btn");
  const devCloseBtn = document.querySelector("#dev-close-btn");
  const devDockTab = document.querySelector("#dev-dock-tab");
  const devLockBtn = document.querySelector("#dev-lock-btn");

  const QUESTION_API_URL = window.STUDY_QUESTION_API || "";
  const APPEAL_FORM_URL = window.STUDY_APPEAL_FORM_URL || "";
  const LOG_DECKS_API_URL = QUESTION_API_URL.replace(/\/api\/questions\/?$/, "/api/log-decks");
  const CHECK_ANSWER_API_URL = QUESTION_API_URL.replace(/\/api\/questions\/?$/, "/api/check-answer");
  const ADMIN_AUTH_API_URL = QUESTION_API_URL.replace(/\/api\/questions\/?$/, "/api/admin-auth");
  const WALLET_STATUS_API_URL = QUESTION_API_URL.replace(/\/api\/questions\/?$/, "/api/wallet-status");
  const STORAGE_KEY = "study-desk-data-v2";
  const BACKUP_KEY = "study-desk-backup-v1";
  const LEGACY_SAVED_KEY = "studyroom-saved-sets";
  const DECK_BACKFILL_KEY = "study-desk-deck-backfill-v1";
  const BADGE_THRESHOLDS = [4, 10, 30, 50, 70, 100];
  const BADGE_NAMES = ["Aqua", "Gold", "Sapphire", "Amethyst", "Rose", "Emerald"];
  const MAX_HEARTS = 5;
  const STARTING_HINTS = 5;
  const SHOP_PACKS = {
    hints: { 1: 5, 5: 22, 10: 40 },
    hearts: { 1: 8, refill: 35 },
    streakFreezes: { 1: 35, 3: 99 },
    streakRepairs: { 1: 49, 3: 140 },
    darkTheme: { 1: 25 },
  };
  const HEART_REGEN_MS = 25 * 60 * 1000;
  const BADGE_GEM_SVG = `<svg viewBox="0 0 40 44" focusable="false">
  <path d="M12 2h16l10 10-5 20-13 10L7 32 2 12z" fill="currentColor" stroke="#fff" stroke-opacity=".72" stroke-width="1.5" stroke-linejoin="round"/>
  <path d="M12 3h16l4 8H8z" fill="#fff" fill-opacity=".52"/>
  <path d="M3 12l5-1 12 31L8 32z" fill="#fff" fill-opacity=".16"/>
  <path d="M37 12l-5-1-12 31 13-10z" fill="#000" fill-opacity=".12"/>
  <path d="M8 11h24L20 22z" fill="#fff" fill-opacity=".34"/>
  <path d="M8 11l12 11v20z" fill="#000" fill-opacity=".1"/>
  <path d="M32 11L20 22v20z" fill="#fff" fill-opacity=".25"/>
  <path d="M12 6h7M10 9h3" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="1.4" stroke-linecap="round"/>
</svg>`;
  const STREAK_FREEZE_SVG = `<svg viewBox="0 0 48 48" focusable="false"><circle cx="24" cy="24" r="19" fill="#6bd4dd"/><path d="M24 10v28M12 17l24 14M12 31l24-14M18 12l6 5 6-5M18 36l6-5 6 5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const STREAK_REPAIR_SVG = `<svg viewBox="0 0 48 48" focusable="false"><circle cx="24" cy="24" r="19" fill="#f7c948"/><path d="M31 12a10 10 0 0 0-12 13L10 34l4 4 9-9a10 10 0 0 0 13-12l-6 6-5-5z" fill="#ef4654" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>`;
  const CHOICE_TYPES = ["Multiple choice", "True or false"];
  const ALLOWED_TYPES = [...CHOICE_TYPES, "Short answer", "Fill in the blank", "Flashcard", "Math practice"];
  const PAGE_TITLES = {
    home: "Study Desk",
    create: "Make a set - Study Desk",
    sets: "My sets - Study Desk",
    progress: "Your progress - Study Desk",
    shop: "Shop - Study Desk",
    quiz: "Quiz - Study Desk",
    results: "Set complete - Study Desk",
  };

  let data;
  let currentQuestion = 0;
  let answered = new Set();
  let activeSet = null;
  let sessionState = null;
  let toastTimeout;
  let pendingConfirmationAction = null;
  let devUnlocked = false;
  let editingSetId = null;
  let calendarMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  let setFilterQuery = "";
  let setFilterDifficulty = "";
  let setSortOrder = "newest";
  let readAloudEnabled = false;

  function createEmptyData(walletId = createId()) {
    return {
      walletId,
      walletLocked: false,
      walletLockReason: "",
      savedSets: [],
      history: [],
      dailyQuestions: {},
      tokens: 0,
      tokenAudit: {
        expectedTokens: 0,
      },
      hearts: MAX_HEARTS,
      hints: STARTING_HINTS,
      streakFreezes: 0,
      streakRepairs: 0,
      darkThemeUnlocked: false,
      streakFreezeDates: [],
      streakRepairedDates: [],
      nextHeartAt: null,
      settings: { defaultDifficulty: "Steady", theme: "light", shuffleQuestions: false },
    };
  }

  function readLegacySets() {
    const saved = localStorage.getItem(LEGACY_SAVED_KEY);
    if (!saved) return [];
    const legacySets = JSON.parse(saved);
    if (!Array.isArray(legacySets)) return [];
    return legacySets
      .filter((set) => set && typeof set.topic === "string")
      .map((set) => ({
        ...set,
        id: createId(),
        questions: [],
        legacy: true,
        savedAt: new Date().toISOString(),
      }));
  }

  function readStudyData() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return {
        ...createEmptyData(),
        savedSets: readLegacySets(),
      };
    }

    const parsed = JSON.parse(stored);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Saved study data is not in the expected format.");
    }

    const tokens = Number.isSafeInteger(parsed.tokens) && parsed.tokens >= 0 ? parsed.tokens : 0;
    const hasValidAudit =
      parsed.tokenAudit &&
      typeof parsed.tokenAudit === "object" &&
      Number.isSafeInteger(parsed.tokenAudit.expectedTokens) &&
      parsed.tokenAudit.expectedTokens >= 0;

    const walletId =
      typeof parsed.walletId === "string" && /^[a-zA-Z0-9-]{16,80}$/.test(parsed.walletId)
        ? parsed.walletId
        : createId();
    let tokenAudit = hasValidAudit
      ? {
          expectedTokens: parsed.tokenAudit.expectedTokens,
          ...(typeof parsed.tokenAudit.sig === "string" ? { sig: parsed.tokenAudit.sig } : {}),
        }
      : { expectedTokens: 0 };
    let walletLocked = parsed.walletLocked === true;
    let walletLockReason = typeof parsed.walletLockReason === "string" ? parsed.walletLockReason : "";

    if (!hasValidAudit && tokens > 0) {
      walletLocked = true;
      walletLockReason = "Token integrity data was missing or removed. Access is blocked pending review.";
    } else if (hasValidAudit && typeof parsed.tokenAudit.sig === "string") {
      const expectedSig = computeTokenSig(
        walletId,
        tokens,
        parsed.tokenAudit.expectedTokens,
        parsed.walletLocked === true
      );
      if (parsed.tokenAudit.sig !== expectedSig) {
        walletLocked = true;
        walletLockReason = "Token integrity signature mismatch detected. Access is blocked pending review.";
      }
    }

    return {
      ...createEmptyData(),
      ...parsed,
      walletId,
      walletLocked,
      walletLockReason,
      savedSets: Array.isArray(parsed.savedSets) ? parsed.savedSets : [],
      history: Array.isArray(parsed.history) ? parsed.history : [],
      tokens,
      tokenAudit,
      hearts: Number.isSafeInteger(parsed.hearts)
        ? Math.min(MAX_HEARTS, Math.max(0, parsed.hearts))
        : MAX_HEARTS,
      hints: Number.isSafeInteger(parsed.hints) && parsed.hints >= 0 ? parsed.hints : STARTING_HINTS,
      streakFreezes: Number.isSafeInteger(parsed.streakFreezes) && parsed.streakFreezes >= 0
        ? parsed.streakFreezes
        : 0,
      streakRepairs: Number.isSafeInteger(parsed.streakRepairs) && parsed.streakRepairs >= 0
        ? parsed.streakRepairs
        : 0,
      darkThemeUnlocked: parsed.darkThemeUnlocked === true,
      streakFreezeDates: Array.isArray(parsed.streakFreezeDates) ? parsed.streakFreezeDates : [],
      streakRepairedDates: Array.isArray(parsed.streakRepairedDates) ? parsed.streakRepairedDates : [],
      nextHeartAt: Number.isFinite(parsed.nextHeartAt) ? parsed.nextHeartAt : null,
      dailyQuestions: parsed.dailyQuestions && typeof parsed.dailyQuestions === "object"
        ? parsed.dailyQuestions
        : {},
      settings: {
        ...createEmptyData().settings,
        ...(parsed.settings || {}),
        theme: parsed.settings?.theme === "dark" && parsed.darkThemeUnlocked === true
          ? "dark"
          : "light",
      },
    };
  }

  function saveCleanBackup() {
    if (!data || data.walletLocked) return;
    try {
      const snapshot = structuredClone(data);
      snapshot.walletLocked = false;
      snapshot.walletLockReason = "";
      localStorage.setItem(BACKUP_KEY, JSON.stringify(snapshot));
    } catch (error) {
      console.warn("Could not save clean backup snapshot:", error);
    }
  }

  function restoreCleanBackup() {
    try {
      const raw = localStorage.getItem(BACKUP_KEY);
      if (!raw) return false;
      const backup = JSON.parse(raw);
      if (!backup || typeof backup !== "object" || Array.isArray(backup)) return false;
      const walletId = data.walletId;
      data = {
        ...createEmptyData(walletId),
        ...backup,
        walletId,
        walletLocked: false,
        walletLockReason: "",
      };
      return true;
    } catch (error) {
      console.warn("Could not restore clean backup snapshot:", error);
      return false;
    }
  }

  function persistData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    if (!data.walletLocked) {
      saveCleanBackup();
    }
  }

  function triggerAccountLock(reason) {
    data.walletLocked = true;
    data.walletLockReason = reason;
    syncTokenAudit();
    persistData();
    renderAccountLock();
  }

  function computeTokenSig(walletId, tokens, expectedTokens, walletLocked = false) {
    const input = `${walletId}:${tokens}:${expectedTokens}:${walletLocked ? "1" : "0"}:sd-integrity-v1`;
    let hash = 0x811c9dc5;
    for (let i = 0; i < input.length; i += 1) {
      hash ^= input.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0).toString(16).padStart(8, "0");
  }

  function syncTokenAudit() {
    const sig = computeTokenSig(data.walletId, data.tokens, data.tokens, data.walletLocked);
    data.tokenAudit = { expectedTokens: data.tokens, sig };
  }

  function verifyTokenIntegrity(maxExpectedIncrease = 0) {
    if (data.walletLocked) return false;
    if (!data.tokenAudit) {
      triggerAccountLock(
        "Token integrity data was missing or removed. Access is blocked pending review."
      );
      return false;
    }
    const expectedSig = computeTokenSig(
      data.walletId,
      data.tokens,
      data.tokenAudit.expectedTokens,
      data.walletLocked === true
    );
    if (typeof data.tokenAudit.sig === "string" && data.tokenAudit.sig !== expectedSig) {
      triggerAccountLock(
        "Token integrity signature mismatch detected. Access is blocked pending review."
      );
      return false;
    }
    const diff = data.tokens - data.tokenAudit.expectedTokens;
    if (diff > maxExpectedIncrease) {
      triggerAccountLock(
        `Suspicious token increase detected (+${diff} tokens). Access is blocked pending review.`
      );
      return false;
    }
    return true;
  }

  function createId() {
    return globalThis.crypto && typeof globalThis.crypto.randomUUID === "function"
      ? globalThis.crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[character]);
  }

  function getDateKey(date = new Date()) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }

  function dateFromKey(key) {
    const [year, month, day] = key.split("-").map(Number);
    return new Date(year, month - 1, day);
  }

  function addDays(date, amount) {
    const next = new Date(date);
    next.setDate(next.getDate() + amount);
    return next;
  }

  function formatDate(date, options = { day: "numeric", month: "short", year: "numeric" }) {
    return new Intl.DateTimeFormat("en-NZ", options).format(date);
  }

  function stopSpeech() {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  function speakQuestion(question) {
    if (!readAloudEnabled || !question || !("speechSynthesis" in window)) return;
    stopSpeech();
    const columnPrompt = question.type === "Math practice" ? parseColumnMathPrompt(question.prompt) : null;
    let spoken = columnPrompt
      ? `${columnPrompt.left} ${columnPrompt.operation === "+" ? "plus" : "minus"} ${columnPrompt.right}`
      : question.prompt.replace(/_____/g, "blank");
    if (CHOICE_TYPES.includes(question.type) && Array.isArray(question.options) && question.options.length) {
      const optionsText = question.options
        .map((opt, idx) => (question.type === "True or false" ? opt : `${String.fromCharCode(65 + idx)}: ${opt}`))
        .join(". ");
      spoken += `. Options: ${optionsText}`;
    }
    const utterance = new SpeechSynthesisUtterance(spoken);
    utterance.lang = "en-NZ";
    window.speechSynthesis.speak(utterance);
  }

  function toggleReadAloud() {
    if (!("speechSynthesis" in window)) {
      showToast("Read aloud is not supported in this browser.");
      return;
    }
    readAloudEnabled = !readAloudEnabled;
    const btn = document.querySelector("#read-aloud-toggle");
    if (btn) {
      btn.setAttribute("aria-pressed", String(readAloudEnabled));
      const labelEl = document.querySelector("#read-aloud-label");
      if (labelEl) labelEl.textContent = readAloudEnabled ? "Read aloud: On" : "Read aloud: Off";
      else btn.textContent = readAloudEnabled ? "Read aloud: On" : "Read aloud: Off";
    }
    if (readAloudEnabled) {
      const quizActive = document.querySelector("#quiz-page")?.classList.contains("active");
      if (quizActive && activeSet && activeSet.questions[currentQuestion]) {
        speakQuestion(activeSet.questions[currentQuestion]);
      }
      showToast("Read aloud enabled.");
    } else {
      stopSpeech();
      showToast("Read aloud turned off.");
    }
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("visible");
    window.clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(() => toast.classList.remove("visible"), 3000);
  }

  function openDevDialog() {
    if (devDockTab) devDockTab.hidden = true;
    if (!devDialog) return;
    if (devUnlocked) {
      devAuthView.hidden = true;
      devCommandView.hidden = false;
      if (!devDialog.open) devDialog.showModal();
      devCommandInput.focus();
    } else {
      devAuthView.hidden = false;
      devCommandView.hidden = true;
      devAuthError.textContent = "";
      devPasscodeInput.value = "";
      if (!devDialog.open) devDialog.showModal();
      devPasscodeInput.focus();
    }
  }

  function lockDevConsole() {
    if (!devUnlocked) return;
    devUnlocked = false;
    devPasscodeInput.value = "";
    devCommandInput.value = "";
    devAuthError.textContent = "";
    devOutput.textContent = "";
    devCommandView.hidden = true;
    devAuthView.hidden = false;
    showToast("Admin console locked.");
    if (devDialog.open) devPasscodeInput.focus();
  }

  function minimizeDevDialog() {
    if (!devDialog || !devDialog.open || devDialog.classList.contains("is-minimizing")) return;
    devDialog.classList.remove("is-restoring");
    devDialog.classList.add("is-minimizing");
    devDialog.addEventListener("animationend", () => {
      devDialog.close();
      devDialog.classList.remove("is-minimizing");
      if (devDockTab) devDockTab.hidden = false;
    }, { once: true });
  }

  function restoreDevDialog() {
    if (!devDialog) return;
    if (devDockTab) devDockTab.hidden = true;
    openDevDialog();
    devDialog.classList.remove("is-minimizing");
    devDialog.classList.add("is-restoring");
    devDialog.addEventListener("animationend", () => {
      devDialog.classList.remove("is-restoring");
    }, { once: true });
  }

  function formatDevStatus() {
    return [
      `tokens: ${data.tokens}`,
      `hints: ${data.hints}`,
      `hearts: ${data.hearts}/${MAX_HEARTS}`,
      `walletLocked: ${data.walletLocked}`,
      `walletLockReason: ${data.walletLockReason || "(none)"}`,
    ].join("\n");
  }

  function runDevCommand(rawCommand) {
    const command = rawCommand.trim();
    if (!command) return "";

    if (command === "status") {
      return formatDevStatus();
    }

    const eqIndex = command.indexOf("=");
    if (eqIndex === -1) {
      return `Unknown command: ${command}\nAvailable: status, tokens=N, hints=N, hearts_refill=true, unlock=true`;
    }

    const key = command.slice(0, eqIndex).trim();
    const value = command.slice(eqIndex + 1).trim();

    if (key === "tokens") {
      const parsed = Number(value);
      if (!Number.isInteger(parsed) || parsed < 0) {
        return "Invalid value for tokens. Use a whole number >= 0 (e.g. tokens=50).";
      }
      data.tokens = parsed;
      syncTokenAudit();
      persistData();
      renderResources();
      renderShop();
      return `Updated tokens to ${data.tokens} (audit signature synced).`;
    }

    if (key === "hints") {
      const parsed = Number(value);
      if (!Number.isInteger(parsed) || parsed < 0) {
        return "Invalid value for hints. Use a whole number >= 0 (e.g. hints=10).";
      }
      data.hints = parsed;
      persistData();
      renderResources();
      renderShop();
      return `Updated hints to ${data.hints}.`;
    }

    if (key === "hearts_refill" && value === "true") {
      data.hearts = MAX_HEARTS;
      data.nextHeartAt = null;
      persistData();
      renderResources();
      renderShop();
      return `Hearts refilled to ${MAX_HEARTS}/${MAX_HEARTS} and regeneration timer cleared.`;
    }

    if (key === "unlock" && value === "true") {
      data.walletLocked = false;
      data.walletLockReason = "";
      syncTokenAudit();
      persistData();
      renderAccountLock();
      return "Account unlocked (walletLocked cleared and audit signature synced).";
    }

    return `Unknown command: ${command}\nAvailable: status, tokens=N, hints=N, hearts_refill=true, unlock=true`;
  }

  function formatCountdown(milliseconds) {
    const totalSeconds = Math.ceil(Math.max(0, milliseconds) / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = String(totalSeconds % 60).padStart(2, "0");
    return `${minutes}:${seconds}`;
  }

  function refreshHearts(now = Date.now()) {
    if (data.hearts >= MAX_HEARTS) {
      if (data.nextHeartAt !== null) {
        data.nextHeartAt = null;
        return true;
      }
      return false;
    }
    if (!Number.isFinite(data.nextHeartAt)) {
      data.nextHeartAt = now + HEART_REGEN_MS;
      return true;
    }

    let changed = false;
    while (data.hearts < MAX_HEARTS && data.nextHeartAt <= now) {
      data.hearts += 1;
      data.nextHeartAt += HEART_REGEN_MS;
      changed = true;
    }
    if (data.hearts >= MAX_HEARTS) {
      data.hearts = MAX_HEARTS;
      data.nextHeartAt = null;
      changed = true;
    }
    return changed;
  }

  function persistHeartRegeneration() {
    try {
      persistData();
    } catch (error) {
      console.error("Could not save your heart regeneration.", error);
      showToast("Your heart count could not be saved on this device.");
    }
  }

  function renderResources(previousHeartCount = data.hearts) {
    if (!data) return;
    const heartTimer = data.hearts < MAX_HEARTS && Number.isFinite(data.nextHeartAt)
      ? `Next heart in ${formatCountdown(data.nextHeartAt - Date.now())}`
      : "Full hearts";
    const heartIcons = document.querySelector("#heart-icons");
    if (heartIcons) {
      const heartCapacity = Math.max(MAX_HEARTS, data.hearts);
      const lostHeartIndex = previousHeartCount > data.hearts ? previousHeartCount - 1 : -1;
      heartIcons.innerHTML = Array.from({ length: heartCapacity }, (_, index) =>
        `<span class="heart-icon ${index >= data.hearts ? "is-lost" : ""} ${index === lostHeartIndex ? "heart-lost" : ""}" data-heart="${index}" aria-hidden="true">♥</span>`
      ).join("");
      heartIcons.setAttribute("aria-label", `${data.hearts} ${data.hearts === 1 ? "heart" : "hearts"} left`);
    }
    [
      ["#hint-count", data.hints],
      ["#token-count", data.tokens],
      ["#heart-timer", heartTimer],
    ].forEach(([selector, value]) => {
      const element = document.querySelector(selector);
      if (element) element.textContent = value;
    });
    if (data.hearts < MAX_HEARTS && Number.isFinite(data.nextHeartAt)) {
      document.querySelector("#out-of-hearts-copy").textContent =
        `You’re out of hearts. One heart regenerates every 25 minutes. Your next heart arrives in ${formatCountdown(data.nextHeartAt - Date.now())}.`;
    }
  }

  function updateHeartRegeneration() {
    if (refreshHearts()) {
      persistHeartRegeneration();
    }
    renderResources();
  }

  function spendHeart() {
    if (data.hearts <= 0) return false;
    const previousHeartCount = data.hearts;
    if (data.hearts === MAX_HEARTS) data.nextHeartAt = Date.now() + HEART_REGEN_MS;
    data.hearts -= 1;
    persistHeartRegeneration();
    renderResources(previousHeartCount);
    return true;
  }

  function renderShop() {
    document.querySelector("#shop-token-count").textContent = data.tokens;
    document.querySelector("#shop-hint-count").textContent = data.hints;
    document.querySelector("#shop-heart-count").textContent = data.hearts;
    document.querySelector("#shop-freeze-count").textContent = data.streakFreezes;
    document.querySelector("#shop-repair-count").textContent = data.streakRepairs;
    const darkThemeButton = document.querySelector('[data-buy="darkTheme"]');
    const darkThemeStatus = document.querySelector("#dark-theme-status");
    darkThemeStatus.textContent = data.darkThemeUnlocked ? "Unlocked" : "Not unlocked";
    darkThemeButton.disabled = data.darkThemeUnlocked || data.tokens < SHOP_PACKS.darkTheme[1];
    darkThemeButton.querySelector("span").textContent = data.darkThemeUnlocked
      ? "Dark theme unlocked"
      : "Unlock dark theme";
    document.querySelector("#back-to-quiz").hidden = !activeSet;
    document.querySelectorAll("[data-buy]").forEach((button) => {
      const resource = button.dataset.buy;
      const quantity = button.dataset.quantity === "refill"
        ? "refill"
        : Number(button.dataset.quantity);
      const cost = SHOP_PACKS[resource][quantity];
      const resourceFull = resource === "hearts" && data.hearts >= MAX_HEARTS;
      const themeUnlocked = resource === "darkTheme" && data.darkThemeUnlocked;
      button.disabled = data.tokens < cost || resourceFull || themeUnlocked;
    });
  }

  function purchaseResource(resource, quantity) {
    if (data.walletLocked) { renderAccountLock(); return; }
    if (!verifyTokenIntegrity(0)) return;
    const cost = SHOP_PACKS[resource]?.[quantity];
    if (!cost) return;
    if (data.tokens < cost) {
      showToast("You do not have enough tokens.");
      return;
    }
    if (resource === "hearts" && quantity !== "refill" && data.hearts >= MAX_HEARTS) {
      showToast("Your hearts are already full.");
      return;
    }
    if (resource === "darkTheme" && data.darkThemeUnlocked) {
      showToast("Dark theme is already unlocked.");
      return;
    }

    data.tokens -= cost;
    if (resource === "hints") data.hints += quantity;
    if (resource === "hearts" && quantity === "refill") data.hearts = MAX_HEARTS;
    else if (resource === "hearts") data.hearts = Math.min(MAX_HEARTS, data.hearts + quantity);
    if (resource === "hearts" && data.hearts >= MAX_HEARTS) data.nextHeartAt = null;
    if (resource === "streakFreezes") data.streakFreezes += quantity;
    if (resource === "streakRepairs") data.streakRepairs += quantity;
    if (resource === "darkTheme") data.darkThemeUnlocked = true;

    syncTokenAudit();
    try {
      persistData();
    } catch (error) {
      console.error("Could not save your purchase.", error);
      showToast("Your purchase could not be saved on this device.");
      return;
    }
    renderResources();
    renderShop();
    if (quantity === "refill") {
      showToast("Hearts fully refilled.");
    } else if (resource === "streakFreezes") {
      showToast(`${quantity} streak ${quantity === 1 ? "freeze" : "freezes"} added.`);
    } else if (resource === "streakRepairs") {
      showToast(`${quantity} streak ${quantity === 1 ? "repair" : "repairs"} added.`);
    } else if (resource === "darkTheme") {
      showToast("Dark theme unlocked.");
    } else {
      const resourceName = quantity === 1
        ? (resource === "hints" ? "hint" : "heart")
        : (resource === "hints" ? "hints" : "hearts");
      showToast(`${quantity} ${resourceName} added.`);
    }
  }

  function showActionConfirmation({ title, copy, confirmLabel, danger = false, action }) {
    document.querySelector("#action-confirm-title").textContent = title;
    document.querySelector("#action-confirm-copy").textContent = copy;
    const confirmButton = document.querySelector("#confirm-action");
    confirmButton.textContent = confirmLabel;
    confirmButton.className = danger ? "danger-button" : "primary-button";
    pendingConfirmationAction = action;
    actionConfirmDialog.showModal();
  }

  function showResourceShopDialog(resource) {
    const isHints = resource === "hints";
    document.querySelector("#resource-shop-title").textContent =
      isHints ? "You’re out of hints" : "You’re out of hearts";
    document.querySelector("#resource-shop-copy").textContent =
      isHints ? "Visit the shop to buy more hints." : "Visit the shop to buy more hearts.";
    resourceShopDialog.dataset.resource = resource;
    resourceShopDialog.showModal();
  }

  const HINT_REFILL_QTY = 5;
  const HINT_REFILL_COST = SHOP_PACKS.hints[HINT_REFILL_QTY];

  function openHintRefillDialog() {
    if (!hintRefillDialog) {
      showResourceShopDialog("hints");
      return;
    }
    const balanceEl = document.querySelector("#hint-refill-token-balance");
    const confirmBtn = document.querySelector("#confirm-hint-refill");
    if (balanceEl) balanceEl.textContent = data.tokens;
    if (confirmBtn) confirmBtn.disabled = data.tokens < HINT_REFILL_COST;
    hintRefillDialog.showModal();
  }

  function renderAccountLock() {
    const screen = document.querySelector("#account-lock-screen");
    if (!screen || !data) return;
    screen.hidden = !data.walletLocked;
    document.body.classList.toggle("wallet-locked", data.walletLocked);
    document.querySelector(".app-shell")?.toggleAttribute("inert", data.walletLocked);
    document.querySelector(".mobile-nav")?.toggleAttribute("inert", data.walletLocked);
    const link = document.querySelector("#account-lock-appeal");
    const pending = document.querySelector("#account-lock-link-pending");
    const copy = document.querySelector("#account-lock-copy");
    const walletId = document.querySelector("#account-lock-wallet-id");
    if (copy) copy.textContent = data.walletLockReason
      ? `${data.walletLockReason} Quiz rewards and shop access are paused while this is reviewed.`
      : "Suspicious token activity was detected. Quiz rewards and shop access are paused while this is reviewed.";
    if (walletId) walletId.textContent = data.walletId;
    if (link) {
      link.href = APPEAL_FORM_URL;
      link.hidden = !APPEAL_FORM_URL;
    }
    if (pending) pending.hidden = Boolean(APPEAL_FORM_URL);
  }

  async function checkRemoteUnlock() {
  if (!data || !data.walletLocked || !data.walletId || !WALLET_STATUS_API_URL) return;

  try {
    const res = await fetch(`${WALLET_STATUS_API_URL}?id=${encodeURIComponent(data.walletId)}`);
    if (!res.ok) return;
    const result = await res.json();

    if (result && result.unlock === true) {
      const restored = restoreCleanBackup();
      if (!restored) {
        data.walletLocked = false;
        data.walletLockReason = "";
      }
      syncTokenAudit();
      persistData();
      renderAll();
      renderAccountLock();
      showToast(
        restored
          ? "Your appeal was approved. Your last valid save has been restored!"
          : "Your appeal was approved. Study Desk is unlocked!"
      );
    }
    } catch (err) {
      console.warn("Could not check remote unlock status:", err);
    }
  }

  function showPage(page) {
    if (page === "quiz" && !activeSet) page = "home";
    const target = document.querySelector(`#${page}-page`);
    if (!target) return;
    if (page === "shop") renderShop();
    document.querySelectorAll(".page").forEach((section) => section.classList.toggle("active", section === target));
    document.querySelectorAll("[data-page]").forEach((button) => {
      button.classList.toggle("active", button.dataset.page === page);
    });
    document.body.classList.toggle("quiz-mode", page === "quiz");
    document.title = PAGE_TITLES[page] || PAGE_TITLES.home;
    if (window.location.hash !== `#${page}`) {
      window.history.replaceState(null, "", `#${page}`);
    }
    const scrollBehavior = window.matchMedia("(max-width: 720px)").matches ? "auto" : "smooth";
    window.scrollTo({ top: 0, behavior: scrollBehavior });
  }

  function applyTheme(theme) {
    const selectedTheme = theme === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = selectedTheme;
    document.querySelector('meta[name="theme-color"]').content =
      selectedTheme === "dark" ? "#18151f" : "#fffaf4";
  }

  function getStreaks() {
    const activityKeys = getStreakActivityKeys();
    const studyDays = [...activityKeys].sort();
    const today = getDateKey();
    const yesterday = getDateKey(addDays(new Date(), -1));
    let current = 0;
    let cursor = studyDays.includes(today) ? today : yesterday;
    while (studyDays.includes(cursor)) {
      current += 1;
      cursor = getDateKey(addDays(dateFromKey(cursor), -1));
    }

    let longest = 0;
    let run = 0;
    let previous = null;
    for (const key of studyDays) {
      if (previous && getDateKey(addDays(dateFromKey(previous), 1)) === key) run += 1;
      else run = 1;
      longest = Math.max(longest, run);
      previous = key;
    }
    return { current, longest };
  }

  function getStreakActivityKeys() {
    return new Set([
      ...Object.keys(data.dailyQuestions).filter((key) => Number(data.dailyQuestions[key]) > 0),
      ...data.streakFreezeDates,
      ...data.streakRepairedDates,
    ]);
  }

  function applyAutomaticStreakFreezes() {
    const studyDays = Object.keys(data.dailyQuestions)
      .filter((key) => Number(data.dailyQuestions[key]) > 0)
      .sort();
    if (!studyDays.length || data.streakFreezes <= 0) return false;

    const today = getDateKey();
    let cursor = getDateKey(addDays(dateFromKey(studyDays.at(-1)), 1));
    let changed = false;
    while (cursor < today && data.streakFreezes > 0) {
      if (!getStreakActivityKeys().has(cursor)) {
        data.streakFreezeDates.push(cursor);
        data.streakFreezes -= 1;
        changed = true;
      }
      cursor = getDateKey(addDays(dateFromKey(cursor), 1));
    }
    return changed;
  }

  function isRepairableDate(key) {
    if (
      data.streakRepairs <= 0 ||
      key >= getDateKey() ||
      getStreakActivityKeys().has(key)
    ) {
      return false;
    }
    const activityKeys = [...getStreakActivityKeys()].sort();
    return activityKeys.some((activeKey) => activeKey < key) &&
      activityKeys.some((activeKey) => activeKey > key);
  }

  function applyStreakRepair(key) {
    if (!isRepairableDate(key)) {
      showToast("That day can’t be repaired.");
      return;
    }
    data.streakRepairs -= 1;
    data.streakRepairedDates.push(key);
    try {
      persistData();
    } catch (error) {
      data.streakRepairs += 1;
      data.streakRepairedDates.pop();
      console.error("Could not save your streak repair.", error);
      showToast("Your streak repair could not be saved.");
      return;
    }
    renderAll();
    showToast("Streak repair applied.");
  }

  function getBadgeLevel(questionCount) {
    return BADGE_THRESHOLDS.filter((threshold) => questionCount >= threshold).length;
  }

  function getChoiceAnswerIndex(options, answer) {
    if (!Array.isArray(options) || typeof answer !== "string") return -1;
    const normalise = (value) => typeof value === "string"
      ? value.normalize("NFKC").trim().replace(/[.!?]+$/, "").toLowerCase()
      : "";
    const answerText = normalise(answer);
    const matchingIndexes = options.reduce((matches, option, index) => {
      if (normalise(option) === answerText) matches.push(index);
      return matches;
    }, []);
    return matchingIndexes.length === 1 ? matchingIndexes[0] : -1;
  }

  function normaliseWrittenAnswer(value) {
    const words = String(value)
      .normalize("NFKC")
      .trim()
      .toLowerCase()
      .replace(/\bgo\s+to\b/g, "visit")
      .replace(/[.,!?;:()[\]{}"'’]/g, " ")
      .replace(/\s+/g, " ")
      .split(" ")
      .filter((word) => word && word !== "and" && word !== "or");

    const canonicalWords = {
      surfing: "surf",
      swimming: "swim",
      visiting: "visit",
      going: "go",
      parks: "park",
    };
    return words.map((word) => canonicalWords[word] || word).join(" ");
  }

  function parseColumnMathPrompt(prompt) {
    const match = /^COLUMN:([+-])\|([0-9]+(?:,[0-9]{3})*)\|([0-9]+(?:,[0-9]{3})*)$/.exec(prompt);
    if (!match) return null;
    return {
      operation: match[1],
      left: match[2],
      right: match[3],
    };
  }

  function isColumnMathAnswerValid(prompt, answer) {
    const parsed = parseColumnMathPrompt(prompt);
    if (!parsed) return false;
    const left = BigInt(parsed.left.replaceAll(",", ""));
    const right = BigInt(parsed.right.replaceAll(",", ""));
    const expected = parsed.operation === "+" ? left + right : left - right;
    const supplied = answer.trim().replaceAll(",", "").replace(/\s+/g, "");
    return /^-?\d+$/.test(supplied) && BigInt(supplied) === expected;
  }

  function renderColumnMathPrompt(question) {
    const parsed = parseColumnMathPrompt(question.prompt);
    if (!parsed) return "";
    const answer = question.answer.trim();
    const isNegative = answer.startsWith("-");
    const answerDigits = answer.replace(/[,\s]/g, "").replace(/^-/, "");
    const signInput = isNegative
      ? `<input class="math-answer-input math-sign-input" type="text" inputmode="text" maxlength="1" aria-label="Answer sign" autocomplete="off" />`
      : "";
    const digitInputs = [...answerDigits].map((_, index) =>
      `<input class="math-answer-input math-digit-input" type="text" inputmode="numeric" maxlength="1" aria-label="Answer digit ${index + 1}" autocomplete="off" />`
    ).join("");

    return `<div class="column-math" aria-label="Column arithmetic question">
      <span class="column-number">${escapeHtml(parsed.left)}</span>
      <span class="column-number"><span class="column-operation">${parsed.operation}</span>${escapeHtml(parsed.right)}</span>
      <span class="column-line" aria-hidden="true"></span>
      <span class="column-answer">${signInput}${digitInputs}</span>
    </div>`;
  }

  function renderMathPrompt(question) {
    if (parseColumnMathPrompt(question.prompt)) {
      return renderColumnMathPrompt(question);
    }
    const prompt = question.prompt;
    const parts = prompt.split("_____");
    return parts.map((part, index) => {
      const input = index < parts.length - 1
        ? `<input class="math-answer-input" type="text" inputmode="decimal" aria-label="Answer for blank ${index + 1}" autocomplete="off" />`
        : "";
      return `${escapeHtml(part)}${input}`;
    }).join("");
  }

  function getMathAnswerResponse(questionCard) {
    const digitInputs = [...questionCard.querySelectorAll(".math-digit-input")];
    if (digitInputs.length) {
      const signInput = questionCard.querySelector(".math-sign-input");
      return `${signInput ? signInput.value.trim() : ""}${digitInputs.map((input) => input.value.trim()).join("")}`;
    }
    const blankInputs = [...questionCard.querySelectorAll(".math-answer-input:not(.math-digit-input):not(.math-sign-input)")];
    if (blankInputs.length) {
      return blankInputs.map((input) => input.value.trim()).filter(Boolean).join(", ");
    }
    const answerInput = questionCard.querySelector("#written-answer");
    return answerInput ? answerInput.value.trim() : "";
  }

  function isWrittenAnswerCorrect(question, answer) {
    const acceptedAnswers = Array.isArray(question.acceptedAnswers) ? question.acceptedAnswers : [];
    return [question.answer, ...acceptedAnswers]
      .some((acceptedAnswer) => normaliseWrittenAnswer(acceptedAnswer) === normaliseWrittenAnswer(answer));
  }

  function renderBadgeIcon(level) {
    return level
      ? `<span class="badge-gem badge-level-${level}" aria-hidden="true">${BADGE_GEM_SVG}</span>`
      : '<span class="badge-gem-empty" aria-hidden="true"></span>';
  }

  function renderStreakMark(key) {
    if (data.streakRepairedDates.includes(key)) {
      return `<span class="streak-mark streak-repair-mark" title="Streak repair used" aria-label="Streak repair used">${STREAK_REPAIR_SVG}</span>`;
    }
    if (data.streakFreezeDates.includes(key)) {
      return `<span class="streak-mark streak-freeze-mark" title="Streak freeze used" aria-label="Streak freeze used">${STREAK_FREEZE_SVG}</span>`;
    }
    return "";
  }

  function recordAnsweredQuestion(index) {
    if (answered.has(index)) return;
    answered.add(index);
    const day = getDateKey();
    data.dailyQuestions[day] = (Number(data.dailyQuestions[day]) || 0) + 1;
    try {
      persistData();
    } catch (error) {
      console.error("Could not save your study activity.", error);
      showToast("Your answer is recorded, but your study activity could not be saved.");
    }
    renderStats();
    renderResources();
  }

  function getDifficultyDescription(difficulty) {
    return { Gentle: "Gentle", Steady: "Steady", Stretch: "Stretch" }[difficulty] || difficulty;
  }

  function validateQuestions(questions, selectedTypes, count) {
    if (!Array.isArray(questions) || questions.length !== count) {
      throw new Error("The question service returned the wrong number of questions. Please try again.");
    }

    const validatedQuestions = questions.map((question) => {
      if (
        !question ||
        !ALLOWED_TYPES.includes(question.type) ||
        !selectedTypes.includes(question.type) ||
        typeof question.prompt !== "string" ||
        !question.prompt.trim() ||
        question.prompt.length > 400 ||
        typeof question.answer !== "string" ||
        !question.answer.trim() ||
        question.answer.length > 1200
      ) {
        throw new Error("The question service returned an invalid question. Please try again.");
      }

      const hint = typeof question.hint === "string" && question.hint.trim()
        ? question.hint.trim()
        : "Think about the key idea in the question.";
      if (hint.length > 400) {
        throw new Error("The question service returned an invalid hint. Please try again.");
      }

      const explanation = typeof question.explanation === "string" && question.explanation.trim()
        ? question.explanation.trim()
        : "";
      if (explanation.length > 400) {
        throw new Error("The question service returned an invalid explanation. Please try again.");
      }

      if (question.type === "Multiple choice") {
        if (
          !Array.isArray(question.options) ||
          question.options.length !== 4 ||
          question.options.some((option) => typeof option !== "string" || !option.trim() || option.length > 240) ||
          !Number.isInteger(question.correctIndex) ||
          question.correctIndex < 0 ||
          question.correctIndex > 3
        ) {
          throw new Error("The question service returned invalid multiple choice options. Please try again.");
        }
      } else if (question.type === "True or false") {
        if (
          !Array.isArray(question.options) ||
          question.options.length !== 2 ||
          question.options[0] !== "True" ||
          question.options[1] !== "False" ||
          !Number.isInteger(question.correctIndex) ||
          question.correctIndex < 0 ||
          question.correctIndex > 1
        ) {
          throw new Error("The question service returned an invalid true or false question. Please try again.");
        }
      } else if (!Array.isArray(question.options) || question.options.length !== 0 || question.correctIndex !== 0) {
        throw new Error("The question service returned invalid options for a non-choice question. Please try again.");
      }

      if (question.type === "Math practice") {
        const columnPrompt = parseColumnMathPrompt(question.prompt);
        const blankCount = question.prompt.split("_____").length - 1;
        if (
          (!columnPrompt && (blankCount < 1 || blankCount > 4)) ||
          (columnPrompt && !isColumnMathAnswerValid(question.prompt, question.answer))
        ) {
          throw new Error("The question service returned a math question with invalid blank boxes. Please try again.");
        }
      }

      if (CHOICE_TYPES.includes(question.type)) {
        const answerIndex = getChoiceAnswerIndex(question.options, question.answer);
        if (answerIndex === -1) {
          throw new Error("The question service returned an answer that does not match exactly one option. Please try again.");
        }
        question.correctIndex = answerIndex;
      }

      let acceptedAnswers = [];
      if (!CHOICE_TYPES.includes(question.type)) {
        if (question.acceptedAnswers !== undefined && (
          !Array.isArray(question.acceptedAnswers) ||
          question.acceptedAnswers.length < 1 ||
          question.acceptedAnswers.length > 5 ||
          question.acceptedAnswers.some((answer) =>
            typeof answer !== "string" || !answer.trim() || answer.length > 240
          )
        )) {
          throw new Error("The question service returned invalid accepted answers. Please try again.");
        }
        acceptedAnswers = (question.acceptedAnswers || [question.answer]).map((answer) => answer.trim());
      }

      return {
        type: question.type,
        prompt: question.prompt.trim(),
        options: question.options.map((option) => option.trim()),
        correctIndex: question.correctIndex,
        answer: question.answer.trim(),
        hint,
        explanation,
        acceptedAnswers,
      };
    });

    if (!selectedTypes.every((type) => validatedQuestions.some((question) => question.type === type))) {
      throw new Error("The question service did not include every question type you selected. Please try again.");
    }
    return validatedQuestions;
  }

  async function requestQuestions(requestData) {
    if (!QUESTION_API_URL) {
      throw new Error("Question generation is not set up yet. Please contact the site owner.");
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 90000);
    let response;
    try {
      response = await fetch(QUESTION_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestData),
        signal: controller.signal,
      });
    } catch (error) {
      if (error.name === "AbortError") {
        throw new Error("Question generation took too long. Please try again.");
      }
      throw new Error("Could not reach the question service. Check the Worker URL and your connection.");
    } finally {
      window.clearTimeout(timeoutId);
    }

    let result;
    try {
      result = await response.json();
    } catch {
      throw new Error("The question service returned an unreadable response. Please try again.");
    }
    if (!result || typeof result !== "object" || Array.isArray(result)) {
      throw new Error("The question service returned an invalid response. Please try again.");
    }
    if (!response.ok) {
      if (result.error === "Choose one or more valid question types.") {
        throw new Error("The question service is out of date. Publish the latest Worker code to support all question styles.");
      }
      throw new Error(typeof result.error === "string" && result.error
        ? result.error
        : `Question generation failed with status ${response.status}.`);
    }
    const effectiveTypes = result.mathTopic ? ["Math practice"] : requestData.types;
    return {
      questions: validateQuestions(result.questions, effectiveTypes, requestData.count),
      effectiveTypes,
      setId: typeof result.setId === "string" ? result.setId : null,
    };
  }

  async function backfillSavedDecks() {
    if (!LOG_DECKS_API_URL || localStorage.getItem(DECK_BACKFILL_KEY)) return;

    const decks = data.savedSets
      .filter((set) => set && Array.isArray(set.questions) && set.questions.length)
      .map((set) => ({
        id: set.id,
        createdAt: set.createdAt || set.savedAt || new Date().toISOString(),
        topic: set.topic,
        difficulty: set.difficulty,
        types: Array.isArray(set.types) ? set.types : [],
        questionCount: set.questions.length,
      }));

    if (!decks.length) {
      localStorage.setItem(DECK_BACKFILL_KEY, "complete");
      return;
    }

    try {
      const response = await fetch(LOG_DECKS_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decks }),
      });
      const result = await response.json();
      if (!response.ok || !result || result.ok !== true) {
        throw new Error(result?.error || `Deck backfill failed with status ${response.status}.`);
      }
      localStorage.setItem(DECK_BACKFILL_KEY, "complete");
    } catch (error) {
      console.error("Could not backfill previously saved decks.", error);
    }
  }

  function updateProgress() {
    if (!activeSet || !sessionState) return;
    const total = activeSet.questions.length;
    const completed = answered.size;
    const percent = Math.round((completed / total) * 100);
    document.querySelector("#progress-text").textContent = `Question ${currentQuestion + 1} of ${total}`;
    document.querySelector("#progress-percent").textContent = `${percent}% done`;
    document.querySelector("#progress-fill").style.width = `${percent}%`;
    const nextBtnEl = document.querySelector("#next-question");
    if (nextBtnEl) {
      const isLast = currentQuestion === total - 1;
      nextBtnEl.setAttribute("aria-label", isLast ? "Finish set" : "Next question");
      nextBtnEl.setAttribute("title", isLast ? "Finish set" : "Next question");
      nextBtnEl.innerHTML = isLast
        ? `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`
        : `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`;
    }
    const skipBtn = document.querySelector("#skip-question");
    if (skipBtn) {
      skipBtn.disabled = answered.has(currentQuestion) || sessionState.endedForHearts;
    }
  }

  async function submitQuestionAnswer(question, answer, localCorrect, { skipAiCheck = false } = {}) {
    if (answered.has(currentQuestion) || sessionState.answerPending || data.walletLocked) return;
    if (!verifyTokenIntegrity(0)) return;

    sessionState.answerPending = true;
    let correct = localCorrect;
    if (
      !skipAiCheck &&
      !correct &&
      !CHOICE_TYPES.includes(question.type) &&
      question.type !== "Flashcard" &&
      !(question.type === "Math practice" && parseColumnMathPrompt(question.prompt)) &&
      CHECK_ANSWER_API_URL
    ) {
      try {
        const res = await fetch(CHECK_ANSWER_API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: {
              prompt: question.prompt,
              answer: question.answer,
              acceptedAnswers: Array.isArray(question.acceptedAnswers) ? question.acceptedAnswers : [],
            },
            answer,
          }),
        });
        const result = await res.json();
        if (res.ok && typeof result.correct === "boolean") {
          correct = result.correct;
        }
      } catch (error) {
        console.error("AI answer check failed, falling back to local check.", error);
      }
    }

    let awarded = false;

    if (correct && question.type !== "Flashcard") {
      if (sessionState.tokensEarnedInSession + 1 > sessionState.maxTokensForSession) {
        sessionState.answerPending = false;
        triggerAccountLock(
          "More tokens were earned during this quiz than the quiz can award. Access is blocked pending review."
        );
        return;
      }

      const previousTokens = data.tokens;
      const previousEarned = sessionState.tokensEarnedInSession;
      const previousAudit = data.tokenAudit ? { ...data.tokenAudit } : null;

      data.tokens += 1;
      sessionState.tokensEarnedInSession += 1;
      syncTokenAudit();
      try {
        persistData();
        awarded = true;
      } catch (error) {
        data.tokens = previousTokens;
        sessionState.tokensEarnedInSession = previousEarned;
        data.tokenAudit = previousAudit;
        sessionState.answerPending = false;
        console.error("Could not save token reward.", error);
        showToast("Your answer was checked, but your token could not be saved on this device.");
        return;
      }
    }

    sessionState.answerPending = false;
    sessionState.scoredCount += 1;
    if (correct) {
      sessionState.correctCount += 1;
    } else {
      sessionState.mistakes.push(question);
      spendHeart();
    }
    recordAnsweredQuestion(currentQuestion);

    const explanationMarkup = question.explanation
      ? `<p class="answer-explanation">${escapeHtml(question.explanation)}</p>`
      : "";
    const feedback = questionCard.querySelector("#answer-feedback");
    const correctLabel = awarded
      ? "Correct! +1 token"
      : question.type === "Flashcard"
        ? "Nice! (Flashcards don’t award tokens)"
        : "Correct!";
    feedback.className = `answer-feedback ${correct ? "answer-correct" : "answer-incorrect"}`;
    feedback.innerHTML = `<strong>${correct ? correctLabel : data.hearts ? "Not quite. One heart lost." : "Not quite. You ran out of hearts."}</strong><span>Answer: ${escapeHtml(question.answer)}</span>${explanationMarkup}`;
    updateProgress();

    if (!correct && data.hearts === 0) {
      sessionState.endedForHearts = true;
      document.querySelector("#next-question").disabled = true;
      outOfHeartsDialog.showModal();
    }
    return correct;
  }

  function skipCurrentQuestion() {
    if (!activeSet || !sessionState || sessionState.endedForHearts) return;
    if (answered.has(currentQuestion)) {
      moveToNextQuestion();
      return;
    }
    const question = activeSet.questions[currentQuestion];
    answered.add(currentQuestion);
    sessionState.skipped.push(question);
    showToast("Question skipped (no heart lost).");
    if (currentQuestion === activeSet.questions.length - 1) {
      finishSession();
      return;
    }
    currentQuestion += 1;
    renderQuestion();
    questionCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function renderQuestion() {
    const question = activeSet.questions[currentQuestion];
    const questionIndex = currentQuestion + 1;
    const isFlagged = sessionState.flaggedQuestions.has(currentQuestion);
    let answerMarkup = "";

    if (CHOICE_TYPES.includes(question.type)) {
      answerMarkup = `<div class="answer-options" role="group" aria-label="Answer options">
        ${question.options.map((option, index) => `
          <button class="answer-option" type="button" data-option="${index}">
            <span class="option-letter">${question.type === "True or false" ? "" : String.fromCharCode(65 + index)}</span>
            <span>${escapeHtml(option)}</span>
          </button>
        `).join("")}
      </div>`;
    } else if (question.type === "Math practice") {
      answerMarkup = `
        <div class="math-answer-actions">
          <button class="primary-button" id="check-answer" type="button">Check answer <span>→</span></button>
        </div>
      `;
    } else if (question.type === "Flashcard") {
      answerMarkup = `
        <div class="flashcard-stage">
          <button class="flashcard-card" id="flashcard-toggle" type="button" aria-label="Flip flashcard">
            <div class="flashcard-inner">
              <div class="flashcard-face flashcard-front">
                <span class="flashcard-label">Prompt (click to flip)</span>
                <p class="flashcard-text">${escapeHtml(question.prompt)}</p>
              </div>
              <div class="flashcard-face flashcard-back">
                <span class="flashcard-label">Answer</span>
                <p class="flashcard-text">${escapeHtml(question.answer)}</p>
                ${question.explanation ? `<small class="flashcard-explanation">${escapeHtml(question.explanation)}</small>` : ""}
              </div>
            </div>
          </button>
          <div class="flashcard-actions hidden" id="flashcard-grade-actions">
            <button class="danger-button" id="flashcard-missed" type="button">Still learning</button>
            <button class="primary-button" id="flashcard-got-it" type="button">Got it!</button>
          </div>
        </div>
      `;
    } else {
      const placeholder = question.type === "Fill in the blank" ? "Type your answer here…" : "Write what you remember…";
      answerMarkup = `
        <div class="short-answer-wrap">
          <textarea id="written-answer" aria-label="Your answer" placeholder="${placeholder}"></textarea>
          <button class="primary-button" id="check-answer" type="button">Check answer <span>→</span></button>
        </div>
      `;
    }

    questionCard.innerHTML = `
      <div class="question-meta">
        <span class="question-type-badge">${escapeHtml(question.type)}</span>
        <span>Question ${questionIndex}</span>
        <button class="flag-question-btn ${isFlagged ? "is-flagged" : ""}" id="flag-question" type="button" aria-pressed="${isFlagged}">
          ${isFlagged ? "⚑ Flagged" : "⚐ Flag"}
        </button>
      </div>
      ${question.type === "Flashcard"
        ? ""
        : question.type === "Math practice"
          ? `<div class="question-prompt math-equation">${renderMathPrompt(question)}</div>`
          : `<p class="question-prompt">${escapeHtml(question.prompt)}</p>`}
      ${answerMarkup}
      <div class="question-help">
        <button class="hint-button" id="use-hint" type="button">💡 Use a hint</button>
        <p class="hint-feedback hidden" id="hint-feedback" role="status"></p>
      </div>
      <div class="answer-feedback hidden" id="answer-feedback" aria-live="polite"></div>
    `;

    const flagButton = questionCard.querySelector("#flag-question");
    if (flagButton) {
      flagButton.addEventListener("click", () => {
        if (sessionState.flaggedQuestions.has(currentQuestion)) {
          sessionState.flaggedQuestions.delete(currentQuestion);
          flagButton.classList.remove("is-flagged");
          flagButton.setAttribute("aria-pressed", "false");
          flagButton.textContent = "⚐ Flag";
        } else {
          sessionState.flaggedQuestions.add(currentQuestion);
          flagButton.classList.add("is-flagged");
          flagButton.setAttribute("aria-pressed", "true");
          flagButton.textContent = "⚑ Flagged";
          showToast("Question flagged for review.");
        }
      });
    }

    const flashcardToggle = questionCard.querySelector("#flashcard-toggle");
    if (flashcardToggle) {
      const gradeActions = questionCard.querySelector("#flashcard-grade-actions");
      flashcardToggle.addEventListener("click", () => {
        flashcardToggle.classList.toggle("is-flipped");
        if (gradeActions && !answered.has(currentQuestion)) {
          gradeActions.classList.remove("hidden");
        }
      });
      questionCard.querySelector("#flashcard-got-it")?.addEventListener("click", async () => {
        if (answered.has(currentQuestion)) return;
        questionCard.querySelector("#flashcard-got-it").disabled = true;
        questionCard.querySelector("#flashcard-missed").disabled = true;
        await submitQuestionAnswer(question, "Got it", true, { skipAiCheck: true });
      });
      questionCard.querySelector("#flashcard-missed")?.addEventListener("click", async () => {
        if (answered.has(currentQuestion)) return;
        questionCard.querySelector("#flashcard-got-it").disabled = true;
        questionCard.querySelector("#flashcard-missed").disabled = true;
        await submitQuestionAnswer(question, "Still learning", false, { skipAiCheck: true });
      });
    }

    questionCard.querySelectorAll(".answer-option").forEach((button) => {
      button.addEventListener("click", async () => {
        if (answered.has(currentQuestion)) return;
        const selectedIndex = Number(button.dataset.option);
        questionCard.querySelectorAll(".answer-option").forEach((option) => {
          option.disabled = true;
        });
        button.classList.add("selected");
        const correct = await submitQuestionAnswer(question, question.options[selectedIndex], selectedIndex === question.correctIndex);
        if (typeof correct === "boolean") {
          questionCard.querySelectorAll(".answer-option").forEach((option, index) => {
            if (index === question.correctIndex) option.classList.add("correct");
          });
          if (!correct) button.classList.add("incorrect");
        }
      });
    });

    const checkButton = questionCard.querySelector("#check-answer");
    if (checkButton) {
      checkButton.addEventListener("click", async () => {
        if (answered.has(currentQuestion)) return;
        const answerInputs = [...questionCard.querySelectorAll(".math-answer-input")];
        const answerInput = questionCard.querySelector("#written-answer");
        const response = getMathAnswerResponse(questionCard);
        if (!response) {
          showToast("Write an answer before checking it.");
          (answerInputs[0] || answerInput).focus();
          return;
        }
        if (answerInputs.some((input) => !input.value.trim())) {
          showToast("Fill in every answer box.");
          answerInputs.find((input) => !input.value.trim())?.focus();
          return;
        }
        answerInputs.forEach((input) => { input.disabled = true; });
        if (answerInput) answerInput.disabled = true;
        checkButton.disabled = true;
        const localCorrect = question.type === "Math practice" && parseColumnMathPrompt(question.prompt)
          ? isColumnMathAnswerValid(question.prompt, response)
          : isWrittenAnswerCorrect(question, response);
        await submitQuestionAnswer(question, response, localCorrect);
      });
    }

    const signInput = questionCard.querySelector(".math-sign-input");
    const digitInputs = [...questionCard.querySelectorAll(".math-digit-input")];
    if (signInput) {
      signInput.addEventListener("input", () => {
        signInput.value = signInput.value === "-" ? "-" : "";
        if (signInput.value && digitInputs[0]) digitInputs[0].focus();
      });
    }
    digitInputs.forEach((input, index) => {
      input.addEventListener("input", () => {
        input.value = input.value.replace(/\D/g, "").slice(-1);
        if (input.value && digitInputs[index + 1]) digitInputs[index + 1].focus();
      });
      input.addEventListener("keydown", (event) => {
        if (event.key === "Backspace" && !input.value) {
          if (digitInputs[index - 1]) digitInputs[index - 1].focus();
          else if (signInput) signInput.focus();
        }
      });
    });

    questionCard.querySelector("#use-hint").addEventListener("click", (event) => {
      if (answered.has(currentQuestion) || sessionState.hintedQuestions.has(currentQuestion)) return;
      if (data.hints <= 0) {
        openHintRefillDialog();
        return;
      }

      data.hints -= 1;
      sessionState.hintedQuestions.add(currentQuestion);
      const hintFeedback = questionCard.querySelector("#hint-feedback");
      if (question.type === "Multiple choice") {
        const wrongOptions = [...questionCard.querySelectorAll(".answer-option")]
          .filter((option) => Number(option.dataset.option) !== question.correctIndex);
        const removedOption = wrongOptions[Math.floor(Math.random() * wrongOptions.length)];
        if (removedOption) removedOption.hidden = true;
        hintFeedback.textContent = "One incorrect option has been removed.";
      } else {
        hintFeedback.textContent = question.hint || "Think about the key idea in the question.";
      }
      hintFeedback.classList.remove("hidden");
      event.currentTarget.disabled = true;
      event.currentTarget.textContent = "Hint used";
      renderResources();
      try {
        persistData();
      } catch (error) {
        console.error("Could not save your hint use.", error);
        showToast("Your hint was used, but the updated balance could not be saved.");
      }
    });

    updateProgress();
    renderResources();
    speakQuestion(question);
  }

  function shuffleArray(array) {
    const copy = [...array];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function startSession(set) {
    if (data.walletLocked) { renderAccountLock(); return; }
    updateHeartRegeneration();
    if (data.hearts <= 0) {
      outOfHeartsDialog.showModal();
      return;
    }
    activeSet = structuredClone(set);
    if (data.settings?.shuffleQuestions && Array.isArray(activeSet.questions) && activeSet.questions.length > 1) {
      activeSet.questions = shuffleArray(activeSet.questions);
    }
    activeSet.questions.forEach((question) => {
      if (!CHOICE_TYPES.includes(question.type)) return;
      if (data.settings?.shuffleQuestions && question.type === "Multiple choice" && Array.isArray(question.options) && question.options.length > 1) {
        question.options = shuffleArray(question.options);
      }
      const answerIndex = getChoiceAnswerIndex(question.options, question.answer);
      if (answerIndex !== -1) question.correctIndex = answerIndex;
    });
    currentQuestion = 0;
    answered = new Set();
    sessionState = {
      correctCount: 0,
      scoredCount: 0,
      tokensEarnedInSession: 0,
      maxTokensForSession: activeSet.questions.filter((q) => q.type !== "Flashcard").length,
      mistakes: [],
      skipped: [],
      flaggedQuestions: new Set(),
      completed: false,
      hintedQuestions: new Set(),
      endedForHearts: false,
    };
    document.querySelector("#session-title").textContent = activeSet.topic;
    const questionCount = activeSet.questions.length;
    document.querySelector("#session-subtitle").textContent =
      `${getDifficultyDescription(activeSet.difficulty)} difficulty, ${questionCount} ${questionCount === 1 ? "question" : "questions"}`;
    sessionPanel.classList.remove("hidden");
    document.querySelector("#next-question").disabled = false;
    renderQuestion();
    showPage("quiz");
  }

  async function createStudySet(event) {
    event.preventDefault();
    if (data.walletLocked) { renderAccountLock(); return; }
    updateHeartRegeneration();
    if (data.hearts <= 0) {
      formError.textContent = "You’re out of hearts. Visit the shop to buy more.";
      showToast("You’re out of hearts. Visit the shop to buy more.");
      outOfHeartsDialog.showModal();
      return;
    }
    const topic = topicInput.value.trim();
    const types = [...form.querySelectorAll('input[name="questionType"]:checked')].map((input) => input.value);
    const count = Number(document.querySelector("#question-count").value);
    const difficulty = document.querySelector("#difficulty").value;

    if (!topic) {
      formError.textContent = "Add a topic to get your study set started.";
      topicInput.focus();
      return;
    }
    if (types.length === 0) {
      formError.textContent = "Choose at least one question style.";
      return;
    }
    if (!Number.isInteger(count) || count < 5 || count > 100) {
      formError.textContent = "Choose a whole number from 5 to 100 questions.";
      document.querySelector("#question-count").focus();
      return;
    }

    formError.textContent = "";
    const submitButton = form.querySelector('button[type="submit"]');
    const submitLabel = submitButton.querySelector("span");
    submitButton.disabled = true;
    submitLabel.textContent = "Making your questions…";

    try {
      const generated = await requestQuestions({ topic, difficulty, types, count });
      const set = { id: createId(), setId: generated.setId, topic, difficulty, types: generated.effectiveTypes, count, questions: generated.questions, createdAt: new Date().toISOString() };
      data.savedSets.unshift({ ...structuredClone(set), savedAt: new Date().toISOString() });
      try {
        persistData();
      } catch (error) {
        data.savedSets.shift();
        console.error("Could not save the generated study set.", error);
        formError.textContent = "Your set couldn’t be saved to My sets. Check the available storage on this device and try again.";
        return;
      }
      renderAll();
      startSession(set);
      form.reset();
      document.querySelector("#difficulty").value = data.settings.defaultDifficulty;
  const initShuffleToggle = document.querySelector("#shuffle-toggle");
  if (initShuffleToggle) initShuffleToggle.checked = data.settings.shuffleQuestions === true;
      form.querySelector('input[value="Multiple choice"]').checked = true;
      form.querySelector('input[value="Short answer"]').checked = true;
    } catch (error) {
      console.error("Question generation failed.", error);
      formError.textContent = error.message || "Could not make questions. Please try again.";
    } finally {
      submitButton.disabled = false;
      submitLabel.textContent = "Make questions";
    }
  }

  function finishSession() {
    if (!activeSet || !sessionState || sessionState.completed) return;
    stopSpeech();
    sessionState.completed = true;
    const finishedAt = new Date().toISOString();
    data.history.unshift({
      id: createId(),
      setId: activeSet.id,
      topic: activeSet.topic,
      questionCount: sessionState.scoredCount,
      correctCount: sessionState.correctCount,
      scoredCount: sessionState.scoredCount,
      completedAt: finishedAt,
    });
    try {
      persistData();
    } catch (error) {
      console.error("Could not save your completed study session.", error);
      showToast("Your results are ready, but this session could not be saved.");
    }

    document.querySelector("#results-subtitle").textContent = `${activeSet.topic}, completed ${formatDate(new Date(finishedAt))}`;
    document.querySelector("#result-score").textContent = sessionState.scoredCount
      ? `${sessionState.correctCount}/${sessionState.scoredCount}`
      : "Not scored";
    document.querySelector("#result-answered").textContent = sessionState.scoredCount;
    document.querySelector("#result-streak").textContent = `${getStreaks().current} ${getStreaks().current === 1 ? "day" : "days"}`;

    const mistakes = document.querySelector("#result-mistakes");
    if (!sessionState.mistakes.length) {
      mistakes.innerHTML = `<p class="empty-note">No misses this time. Lovely work!</p>`;
    } else {
      mistakes.innerHTML = sessionState.mistakes.map((question) => `
        <article class="mistake-item"><p>${escapeHtml(question.prompt)}</p><small>Answer: ${escapeHtml(question.answer)}</small>${question.explanation ? `<small class="mistake-explanation">${escapeHtml(question.explanation)}</small>` : ""}</article>
      `).join("");
    }

    const flaggedPanel = document.querySelector("#flagged-review-panel");
    const flaggedContainer = document.querySelector("#result-flagged");
    const flaggedList = [...sessionState.flaggedQuestions]
      .sort((a, b) => a - b)
      .map((index) => activeSet.questions[index])
      .filter(Boolean);
    if (flaggedPanel && flaggedContainer) {
      flaggedPanel.classList.toggle("hidden", flaggedList.length === 0);
      flaggedContainer.innerHTML = flaggedList.map((question) => `
        <article class="mistake-item"><p>${escapeHtml(question.prompt)}</p><small>Answer: ${escapeHtml(question.answer)}</small></article>
      `).join("");
    }

    const retryMistakesBtn = document.querySelector("#retry-mistakes-btn");
    if (retryMistakesBtn) {
      const missedQuestions = structuredClone(sessionState.mistakes);
      retryMistakesBtn.hidden = missedQuestions.length === 0;
      retryMistakesBtn.onclick = () => {
        startSession({
          ...activeSet,
          id: activeSet.id,
          topic: `${activeSet.topic} (Missed)`,
          questions: missedQuestions,
        });
      };
    }

    const retryFlaggedBtn = document.querySelector("#retry-flagged-btn");
    if (retryFlaggedBtn) {
      const flaggedQuestions = structuredClone(flaggedList);
      retryFlaggedBtn.hidden = flaggedQuestions.length === 0;
      retryFlaggedBtn.onclick = () => {
        startSession({
          ...activeSet,
          id: activeSet.id,
          topic: `${activeSet.topic} (Flagged)`,
          questions: flaggedQuestions,
        });
      };
    }

    renderAll();
    showPage("results");
  }

  function moveToNextQuestion() {
    if (!activeSet || sessionState.endedForHearts) return;
    if (!answered.has(currentQuestion)) {
      showToast("Answer this question (or skip it) before moving on.");
      return;
    }
    if (currentQuestion === activeSet.questions.length - 1) {
      finishSession();
      return;
    }
    currentQuestion += 1;
    renderQuestion();
    questionCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function printSet(set) {
    const questions = set.questions.map((question, index) => {
      const columnPrompt = question.type === "Math practice" ? parseColumnMathPrompt(question.prompt) : null;
      const promptText = columnPrompt
        ? `${columnPrompt.left} ${columnPrompt.operation} ${columnPrompt.right}`
        : question.prompt;
      return `
      <article class="question">
        <h2>${index + 1}. ${escapeHtml(promptText)}</h2>
        ${question.options.length ? `<ol type="A">${question.options.map((option) => `<li>${escapeHtml(option)}</li>`).join("")}</ol>` : ""}
      </article>
    `;
    }).join("");
    const answerKey = set.questions.map((question, index) =>
      `<li><strong>${index + 1}.</strong> ${escapeHtml(question.answer)}</li>`
    ).join("");
    document.querySelector("#print-content").innerHTML = `
      <header class="print-heading"><h1>${escapeHtml(set.topic)}</h1><p>${escapeHtml(set.difficulty || "Steady")} difficulty, ${set.questions.length} questions</p></header>
      ${questions}
      <section class="answer-key"><h2>Answer key</h2><ol>${answerKey}</ol></section>
    `;
    document.querySelector("#print-dialog").showModal();
  }

  function setFormFromSavedSet(set) {
    if (!set) return;
    topicInput.value = set.topic;
    const difficultySelect = document.querySelector("#difficulty");
    const countInput = document.querySelector("#question-count");
    const difficulties = [...difficultySelect.options].map((option) => option.value);
    difficultySelect.value = difficulties.includes(set.difficulty)
      ? set.difficulty
      : difficulties.includes(data.settings.defaultDifficulty)
        ? data.settings.defaultDifficulty
        : difficulties[0];
    countInput.value = Number.isInteger(set.count) && set.count >= 5 && set.count <= 100
      ? String(set.count)
      : "8";

    const typeInputs = [...form.querySelectorAll('input[name="questionType"]')];
    const savedTypes = Array.isArray(set.types) ? set.types : [];
    const selectedTypes = typeInputs.filter((input) => savedTypes.includes(input.value));
    const typesToSelect = selectedTypes.length
      ? selectedTypes
      : typeInputs.filter((input) => ["Multiple choice", "Short answer"].includes(input.value));
    typeInputs.forEach((input) => {
      input.checked = typesToSelect.includes(input);
    });
    sessionPanel.classList.add("hidden");
    showPage("create");
    topicInput.focus();
  }

  function openEditSetDialog(set) {
    if (!set || !Array.isArray(set.questions) || !set.questions.length || !editSetDialog) return;
    editingSetId = set.id;
    document.querySelector("#edit-set-title").textContent = `Edit “${set.topic}”`;
    const nameInput = document.querySelector("#edit-set-name-input");
    if (nameInput) nameInput.value = set.topic;
    const list = document.querySelector("#edit-questions-list");
    list.innerHTML = set.questions.map((question, index) => `
      <article class="edit-question-item" data-index="${index}">
        <div class="edit-question-head">
          <span class="question-type-badge">${escapeHtml(question.type)}</span>
          <button class="danger-button compact-button edit-delete-question" type="button" data-delete-index="${index}">Delete</button>
        </div>
        <label class="field-group">
          <span>Prompt</span>
          <textarea class="edit-q-prompt" rows="2">${escapeHtml(question.prompt)}</textarea>
        </label>
        <label class="field-group">
          <span>Answer</span>
          <input class="edit-q-answer" type="text" value="${escapeHtml(question.answer)}" />
        </label>
        <label class="field-group">
          <span>Explanation</span>
          <input class="edit-q-explanation" type="text" value="${escapeHtml(question.explanation || "")}" placeholder="Optional 1-sentence explanation" />
        </label>
      </article>
    `).join("");
    editSetDialog.showModal();
  }

  function saveEditedSet() {
    const set = data.savedSets.find((s) => s.id === editingSetId);
    if (!set) {
      editSetDialog.close();
      return;
    }
    const nameInput = document.querySelector("#edit-set-name-input");
    const newTopic = nameInput ? nameInput.value.trim() : set.topic;
    if (!newTopic) {
      showToast("Set name cannot be empty.");
      nameInput?.focus();
      return;
    }
    const items = [...document.querySelectorAll("#edit-questions-list .edit-question-item")];
    if (!items.length) {
      showToast("A set must keep at least one question.");
      return;
    }
    const updatedQuestions = [];
    for (const item of items) {
      const idx = Number(item.dataset.index);
      const original = set.questions[idx];
      if (!original) continue;
      const prompt = item.querySelector(".edit-q-prompt").value.trim();
      const answer = item.querySelector(".edit-q-answer").value.trim();
      const explanation = item.querySelector(".edit-q-explanation").value.trim();
      if (!prompt || !answer) {
        showToast("Each question needs a prompt and an answer.");
        return;
      }
      let updatedOptions = Array.isArray(original.options) ? [...original.options] : [];
      let updatedCorrectIndex = original.correctIndex;
      let updatedAcceptedAnswers = Array.isArray(original.acceptedAnswers) ? [...original.acceptedAnswers] : [];
      if (CHOICE_TYPES.includes(original.type)) {
        const matchedIndex = getChoiceAnswerIndex(updatedOptions, answer);
        if (matchedIndex !== -1) {
          updatedCorrectIndex = matchedIndex;
        } else if (original.type === "True or false") {
          showToast("For True or false questions, the answer must be True or False.");
          return;
        } else if (updatedOptions.length > 0 && Number.isInteger(original.correctIndex) && updatedOptions[original.correctIndex] !== undefined) {
          updatedOptions[original.correctIndex] = answer;
        }
      } else {
        const answerChanged = normaliseWrittenAnswer(answer) !== normaliseWrittenAnswer(original.answer || "");
        if (answerChanged || !updatedAcceptedAnswers.length) {
          updatedAcceptedAnswers = [answer];
        }
      }
      updatedQuestions.push({
        ...original,
        prompt,
        answer,
        explanation,
        options: updatedOptions,
        correctIndex: updatedCorrectIndex,
        acceptedAnswers: updatedAcceptedAnswers,
      });
    }
    set.topic = newTopic;
    set.questions = updatedQuestions;
    set.count = updatedQuestions.length;
    if (activeSet && activeSet.id === set.id) {
      activeSet.topic = newTopic;
      const sessionTitleEl = document.querySelector("#session-title");
      if (sessionTitleEl) sessionTitleEl.textContent = newTopic;
    }
    try {
      persistData();
      renderAll();
      editSetDialog.close();
      editingSetId = null;
      showToast("Set updated.");
    } catch (error) {
      console.error("Could not save edited set.", error);
      showToast("Could not save your edits.");
    }
  }

  function getFilteredAndSortedSets() {
    const query = setFilterQuery.trim().toLowerCase();
    const filtered = data.savedSets.filter((set) => {
      if (query && !String(set.topic || "").toLowerCase().includes(query)) return false;
      if (setFilterDifficulty && set.difficulty !== setFilterDifficulty) return false;
      return true;
    });
    const sorted = [...filtered];
    if (setSortOrder === "oldest") {
      sorted.sort((a, b) => new Date(a.savedAt || a.createdAt || 0) - new Date(b.savedAt || b.createdAt || 0));
    } else if (setSortOrder === "az") {
      sorted.sort((a, b) => String(a.topic || "").localeCompare(String(b.topic || "")));
    } else if (setSortOrder === "most") {
      sorted.sort((a, b) => (b.questions?.length || 0) - (a.questions?.length || 0));
    } else {
      sorted.sort((a, b) => new Date(b.savedAt || b.createdAt || 0) - new Date(a.savedAt || a.createdAt || 0));
    }
    return sorted;
  }

  function getSetMasteryText(setId) {
    if (!Array.isArray(data.history)) return "";
    const sessions = data.history.filter((entry) => entry.setId === setId && entry.scoredCount > 0);
    if (!sessions.length) return "";
    let bestPct = -1;
    let bestLabel = "";
    for (const entry of sessions) {
      const pct = entry.correctCount / entry.scoredCount;
      if (pct > bestPct) {
        bestPct = pct;
        bestLabel = `${entry.correctCount}/${entry.scoredCount}`;
      }
    }
    const lastDate = formatDate(new Date(sessions[0].completedAt), { day: "numeric", month: "short" });
    return ` • Best: ${bestLabel} • Last practised ${lastDate}`;
  }

  function renderSavedSets() {
    const setList = document.querySelector("#set-list");
    document.querySelector("#saved-count").textContent = data.savedSets.length;
    if (!data.savedSets.length) {
      setList.innerHTML = `<div class="empty-state"><h2>Your library is empty</h2><p>Save a study set to keep it here.</p><button class="primary-button" type="button" data-page="create">Create a set <span>→</span></button></div>`;
      return;
    }

    const setsToShow = getFilteredAndSortedSets();
    if (!setsToShow.length) {
      setList.innerHTML = `<div class="empty-state"><h2>No matching sets</h2><p>Try a different search or filter.</p><button class="secondary-button" id="clear-set-filters" type="button">Clear filters</button></div>`;
      return;
    }

    setList.innerHTML = setsToShow.map((set) => `
      <article class="saved-set-card">
        <div class="set-art" aria-hidden="true"></div><div class="set-card-copy"><p class="eyebrow">${escapeHtml(set.difficulty || "Steady")} difficulty</p><h2>${escapeHtml(set.topic)}</h2><p>${set.questions.length ? `${set.questions.length} questions, saved ${formatDate(new Date(set.savedAt || set.createdAt || Date.now()))}${getSetMasteryText(set.id)}` : "Saved before full sets were available"}</p></div>
        <div class="set-card-actions">
          ${set.questions.length ? `<button class="primary-button compact-button" type="button" data-action="study" data-id="${escapeHtml(set.id)}">Study <span>→</span></button><button class="secondary-button compact-button" type="button" data-action="edit" data-id="${escapeHtml(set.id)}">Edit</button><button class="secondary-button compact-button" type="button" data-action="export" data-id="${escapeHtml(set.id)}">Export</button><button class="secondary-button compact-button" type="button" data-action="print" data-id="${escapeHtml(set.id)}">Print</button>` : ""}
          <button class="secondary-button compact-button" type="button" data-action="remix" data-id="${escapeHtml(set.id)}">${set.questions.length ? "Remix" : "Make again"}</button>
          <button class="icon-button delete-set" type="button" data-action="delete" data-id="${escapeHtml(set.id)}" aria-label="Remove ${escapeHtml(set.topic)}">×</button>
        </div>
      </article>
    `).join("");
  }

  function renderHistory(container, items, emptyMessage) {
    if (!items.length) {
      container.innerHTML = `<p class="empty-note">${emptyMessage}</p>`;
      return;
    }
    container.innerHTML = items.map((item) => `
      <article class="history-item"><span class="history-check">✓</span><div><strong>${escapeHtml(item.topic)}</strong><small>${formatDate(new Date(item.completedAt))}, ${item.questionCount} questions</small></div><span class="history-score">${item.scoredCount ? `${item.correctCount}/${item.scoredCount}` : "Practised"}</span></article>
    `).join("");
  }

  function renderWeekStrip() {
    const today = new Date();
    const sunday = addDays(today, -today.getDay());
    document.querySelector("#week-strip").innerHTML = Array.from({ length: 7 }, (_, index) => {
      const date = addDays(sunday, index);
      const key = getDateKey(date);
      const count = Number(data.dailyQuestions[key]) || 0;
      const level = getBadgeLevel(count);
      const isToday = key === getDateKey(today);
      return `<div class="week-day ${isToday ? "is-today" : ""}"><span>${formatDate(date, { weekday: "short" })}</span><strong class="week-date">${date.getDate()}</strong>${renderBadgeIcon(level)}<small>${count ? `${count} ${count === 1 ? "Q" : "Qs"}` : ""}</small>${renderStreakMark(key)}</div>`;
    }).join("");
  }

  function renderCalendar() {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    document.querySelector("#calendar-month").textContent = formatDate(calendarMonth, { month: "long", year: "numeric" });
    const firstDay = new Date(year, month, 1);
    const startOffset = firstDay.getDay();
    const today = getDateKey();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const calendarCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;
    const days = Array.from({ length: calendarCells }, (_, index) => {
      const date = addDays(firstDay, index - startOffset);
      const inMonth = date.getMonth() === month;
      const key = getDateKey(date);
      const count = Number(data.dailyQuestions[key]) || 0;
      const level = getBadgeLevel(count);
      const repairable = isRepairableDate(key);
      const repaired = data.streakRepairedDates.includes(key);
      const frozen = data.streakFreezeDates.includes(key);
      const markText = repaired ? " Streak repair used." : frozen ? " Streak freeze used." : "";
      const label = `${formatDate(date, { weekday: "long", day: "numeric", month: "long" })}: ${count} ${count === 1 ? "question" : "questions"} answered.${markText}`;
      return `<div class="calendar-day ${inMonth ? "" : "outside-month"} ${key === today ? "is-today" : ""} ${repairable ? "repairable" : ""} ${repaired ? "streak-repaired" : ""} ${frozen ? "streak-frozen" : ""}" role="gridcell" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}">
        <span class="calendar-date">${date.getDate()}</span>${renderBadgeIcon(level)}${count ? `<small>${count} ${count === 1 ? "Q" : "Qs"}</small>` : '<span class="calendar-count-empty" aria-hidden="true"></span>'}${renderStreakMark(key)}${repairable ? `<button class="calendar-repair" type="button" data-repair-date="${key}" aria-label="Repair streak for ${formatDate(date)}">Repair</button>` : ""}
      </div>`;
    }).join("");
    document.querySelector("#calendar-days").innerHTML = days;
    document.querySelector("#next-month").disabled =
      year === new Date().getFullYear() && month === new Date().getMonth();
  }

  document.querySelector("#calendar-days").addEventListener("click", (event) => {
    const button = event.target.closest("[data-repair-date]");
    if (!button) return;
    const key = button.dataset.repairDate;
    showActionConfirmation({
      title: "Repair this streak day?",
      copy: `This uses one streak repair to restore ${formatDate(dateFromKey(key))}.`,
      confirmLabel: "Apply repair",
      action: () => applyStreakRepair(key),
    });
  });

  function renderLegend() {
    const labels = BADGE_NAMES.map((name, index) => {
      return `<span>${renderBadgeIcon(index + 1)}${name} badge, ${BADGE_THRESHOLDS[index]} questions</span>`;
    });
    document.querySelector("#calendar-legend").innerHTML = `
      <span><i class="legend-swatch no-badge"></i>No activity</span>
      ${labels.join("")}
    `;
  }

  function renderStats() {
    const todayCount = Number(data.dailyQuestions[getDateKey()]) || 0;
    const streaks = getStreaks();
    const totalQuestions = Object.values(data.dailyQuestions).reduce((total, count) => total + (Number(count) || 0), 0);
    const nextBadgeIndex = BADGE_THRESHOLDS.findIndex((threshold) => todayCount < threshold);
    const targetLevel = nextBadgeIndex === -1 ? BADGE_NAMES.length : nextBadgeIndex + 1;
    const targetThreshold = nextBadgeIndex === -1
      ? BADGE_THRESHOLDS[BADGE_THRESHOLDS.length - 1]
      : BADGE_THRESHOLDS[nextBadgeIndex];
    const previousThreshold = targetLevel === 1 ? 0 : BADGE_THRESHOLDS[targetLevel - 2];
    const tierQuestionCount = targetThreshold - previousThreshold;
    const targetBadge = BADGE_NAMES[targetLevel - 1];
    const badgeComplete = nextBadgeIndex === -1;
    const questionsRemaining = Math.max(0, targetThreshold - todayCount);
    const badgeMessage = badgeComplete
      ? `${targetBadge} badge earned today`
      : `${questionsRemaining} more ${questionsRemaining === 1 ? "question" : "questions"} for the ${targetBadge} badge`;
    const displayedProgress = Math.min(Math.max(0, todayCount - previousThreshold), tierQuestionCount);
    const progressBar = document.querySelector("#today-badge-progress");
    document.querySelector("#today-label").textContent = formatDate(new Date(), { weekday: "long", day: "numeric", month: "long" });
    const streakLabel = `${streaks.current}-day`;
    document.querySelector("#sidebar-streak").textContent = `${streakLabel} streak`;
    document.querySelector("#top-streak").textContent = streakLabel;
    document.querySelector("#home-streak").textContent = streakLabel;
    document.querySelector("#today-questions").textContent = todayCount;
    document.querySelector("#home-sets").textContent = data.history.length;
    document.querySelector("#current-streak").textContent = `${streaks.current} ${streaks.current === 1 ? "day" : "days"}`;
    document.querySelector("#longest-streak").textContent = `${streaks.longest} ${streaks.longest === 1 ? "day" : "days"}`;
    document.querySelector("#total-questions").textContent = totalQuestions;
    document.querySelector("#result-streak").textContent = `${streaks.current} ${streaks.current === 1 ? "day" : "days"}`;
    document.querySelector("#home-next-tier").textContent = badgeMessage;
    document.querySelector("#today-next-tier").textContent = badgeMessage;
    const nextBadgeMark = document.querySelector("#next-badge-mark");
    nextBadgeMark.className = `badge-gem badge-level-${targetLevel}`;
    nextBadgeMark.innerHTML = BADGE_GEM_SVG;
    document.querySelector("#today-badge-fill").className = `badge-progress-fill badge-level-${targetLevel}`;
    progressBar.dataset.level = targetLevel;
    progressBar.setAttribute("aria-valuemax", tierQuestionCount);
    progressBar.setAttribute("aria-valuenow", displayedProgress);
    progressBar.setAttribute(
      "aria-valuetext",
      badgeComplete
        ? `${targetBadge} badge earned with ${todayCount} questions today`
        : `${displayedProgress} of ${tierQuestionCount} questions towards the ${targetBadge} badge; ${questionsRemaining} more to go`,
    );
    document.querySelector("#today-badge-fill").style.width = `${(displayedProgress / tierQuestionCount) * 100}%`;
    document.querySelector("#today-badge-count").textContent = badgeComplete
      ? `${todayCount} questions answered today`
      : `${displayedProgress} of ${tierQuestionCount} questions towards the ${targetBadge} badge`;
    renderWeekStrip();
    renderCalendar();
  }

  function renderHome() {
    const recent = document.querySelector("#home-recent");
    if (!data.savedSets.length) {
      recent.innerHTML = `<p class="empty-note">Your saved sets will show up here.</p>`;
    } else {
      recent.innerHTML = data.savedSets.slice(0, 3).map((set) => `
        <button class="recent-item" type="button" data-study-id="${escapeHtml(set.id)}" ${set.questions.length ? "" : "disabled"}>
          <span class="recent-icon" aria-hidden="true"></span><span><strong>${escapeHtml(set.topic)}</strong><small>${set.questions.length ? `${set.questions.length} questions` : "Ready to remake"}</small></span><span class="recent-arrow">→</span>
        </button>
      `).join("");
    }
  }

  function renderAll() {
    renderStats();
    renderSavedSets();
    renderHome();
    renderHistory(document.querySelector("#history-list"), data.history.slice(0, 8), "Finish a study set and it’ll appear here.");
    renderResources();
    renderShop();
  }

  function openSettings() {
    document.querySelector("#default-difficulty").value = data.settings.defaultDifficulty;
    document.querySelector("#theme-select").value = data.settings.theme;
    settingsDialog.showModal();
  }

  function showDarkThemePrompt() {
    settingsDialog.close();
    document.querySelector("#dark-theme-dialog").showModal();
  }

  function updateSettings() {
    const themeSelect = document.querySelector("#theme-select");
    if (themeSelect.value === "dark" && !data.darkThemeUnlocked) {
      themeSelect.value = data.settings.theme;
      showDarkThemePrompt();
      return;
    }

    data.settings.defaultDifficulty = document.querySelector("#default-difficulty").value;
    data.settings.theme = themeSelect.value;
    applyTheme(data.settings.theme);
    document.querySelector("#difficulty").value = data.settings.defaultDifficulty;
    try {
      persistData();
    } catch (error) {
      console.error("Could not save your settings.", error);
      showToast("Your settings could not be saved on this device.");
    }
  }

  function resetEntireApp() {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(BACKUP_KEY);
      localStorage.removeItem(LEGACY_SAVED_KEY);
      localStorage.removeItem(DECK_BACKFILL_KEY);
      const walletId = data.walletId;
      data = createEmptyData(walletId);
      persistData();
      activeSet = null;
      sessionState = null;
      currentQuestion = 0;
      answered = new Set();
      calendarMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      applyTheme("light");
      document.querySelector("#difficulty").value = data.settings.defaultDifficulty;
      document.querySelector("#theme-select").value = "light";
      sessionPanel.classList.add("hidden");
      settingsDialog.close();
      resetAppDialog.close();
      renderAll();
      showPage("home");
      showToast("The app has been reset.");
    } catch (error) {
      console.error("Could not reset the app.", error);
      showToast("The app could not be reset.");
    }
  }

  function dismissDialogOnBackdrop(event) {
    const dialog = event.currentTarget;
    if (event.target !== dialog) return;

    const bounds = dialog.getBoundingClientRect();
    const clickIsInsideDialog =
      event.clientX >= bounds.left &&
      event.clientX <= bounds.right &&
      event.clientY >= bounds.top &&
      event.clientY <= bounds.bottom;

    if (!clickIsInsideDialog) {
      if (dialog === devDialog) {
        minimizeDevDialog();
      } else {
        dialog.close();
      }
    }
  }

  document.querySelectorAll("dialog").forEach((dialog) => {
    dialog.addEventListener("click", dismissDialogOnBackdrop);
  });

  // Global keyboard shortcuts (Admin console + Quiz shortcuts)
  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.altKey && event.key.toLowerCase() === "d") {
      event.preventDefault();
      openDevDialog();
      return;
    }

    // Quiz keyboard shortcuts only when quiz page is active and no dialog is open
    const quizActive = document.querySelector("#quiz-page")?.classList.contains("active");
    if (!quizActive || !activeSet || !sessionState || sessionState.endedForHearts) return;
    if (document.querySelector("dialog[open]")) return;

    const activeTag = document.activeElement?.tagName;
    const isTyping = activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT";
    if (isTyping) return;

    const question = activeSet.questions[currentQuestion];
    if (!question) return;
    const key = event.key.toLowerCase();

    if (key === "h" && !answered.has(currentQuestion)) {
      const hintBtn = questionCard.querySelector("#use-hint");
      if (hintBtn && !hintBtn.disabled) {
        event.preventDefault();
        hintBtn.click();
      }
      return;
    }

    if (key === "enter") {
      if (activeTag === "BUTTON" || activeTag === "A") return;
      if (answered.has(currentQuestion)) {
        event.preventDefault();
        moveToNextQuestion();
      }
      return;
    }

    if (!answered.has(currentQuestion) && question.type === "Multiple choice") {
      const map = { "1": 0, "2": 1, "3": 2, "4": 3, "a": 0, "b": 1, "c": 2, "d": 3 };
      if (key in map) {
        const optionBtn = questionCard.querySelector(`.answer-option[data-option="${map[key]}"]`);
        if (optionBtn && !optionBtn.hidden && !optionBtn.disabled) {
          event.preventDefault();
          optionBtn.click();
        }
      }
      return;
    }

    if (question.type === "Flashcard") {
      if (event.code === "Space" || key === " ") {
        const flipBtn = questionCard.querySelector("#flashcard-toggle");
        if (flipBtn) {
          event.preventDefault();
          flipBtn.click();
        }
        return;
      }
      if (!answered.has(currentQuestion)) {
        const gradeActions = questionCard.querySelector("#flashcard-grade-actions");
        if (gradeActions && !gradeActions.classList.contains("hidden")) {
          if (key === "1" || event.key === "ArrowLeft") {
            const missedBtn = questionCard.querySelector("#flashcard-missed");
            if (missedBtn && !missedBtn.disabled) {
              event.preventDefault();
              missedBtn.click();
            }
            return;
          }
          if (key === "2" || event.key === "ArrowRight") {
            const gotItBtn = questionCard.querySelector("#flashcard-got-it");
            if (gotItBtn && !gotItBtn.disabled) {
              event.preventDefault();
              gotItBtn.click();
            }
            return;
          }
        }
      }
    }

    if (!answered.has(currentQuestion) && question.type === "True or false") {
      if (key === "t") {
        const trueBtn = questionCard.querySelector('.answer-option[data-option="0"]');
        if (trueBtn && !trueBtn.disabled) {
          event.preventDefault();
          trueBtn.click();
        }
      } else if (key === "f") {
        const falseBtn = questionCard.querySelector('.answer-option[data-option="1"]');
        if (falseBtn && !falseBtn.disabled) {
          event.preventDefault();
          falseBtn.click();
        }
      }
    }
  });

  if (devAuthForm) {
    devAuthForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const passcode = devPasscodeInput.value;
      if (!passcode) {
        devAuthError.textContent = "Enter your admin passcode.";
        devPasscodeInput.focus();
        return;
      }
      if (!ADMIN_AUTH_API_URL) {
        devAuthError.textContent = "Admin authentication URL is not configured.";
        return;
      }
      devAuthError.textContent = "";
      devUnlockBtn.disabled = true;
      devUnlockBtn.textContent = "Checking…";
      try {
        const res = await fetch(ADMIN_AUTH_API_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ passcode }),
        });
        const result = await res.json();
        if (res.ok && result && result.ok === true) {
          devUnlocked = true;
          devPasscodeInput.value = "";
          devAuthView.hidden = true;
          devCommandView.hidden = false;
          devOutput.textContent = formatDevStatus();
          devCommandInput.focus();
        } else {
          devAuthError.textContent = result?.error || "Incorrect passcode.";
          devPasscodeInput.select();
        }
      } catch (error) {
        console.error("Admin auth failed.", error);
        devAuthError.textContent = "Could not reach the admin auth endpoint.";
      } finally {
        devUnlockBtn.disabled = false;
        devUnlockBtn.textContent = "Unlock";
      }
    });
  }

  if (devCommandForm) {
    devCommandForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!devUnlocked) return;
      const result = runDevCommand(devCommandInput.value);
      devOutput.textContent = result;
      devCommandInput.value = "";
      devCommandInput.focus();
    });
  }

  if (devMinimizeBtn) devMinimizeBtn.addEventListener("click", minimizeDevDialog);
  if (devCloseBtn) {
    devCloseBtn.addEventListener("click", () => {
      devDialog.close();
      if (devDockTab) devDockTab.hidden = true;
    });
  }
  if (devDockTab) devDockTab.addEventListener("click", restoreDevDialog);
  if (devDialog) {
    devDialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      minimizeDevDialog();
    });
  }
  if (devLockBtn) devLockBtn.addEventListener("click", lockDevConsole);

  document.addEventListener("click", (event) => {
    const button = event.target instanceof Element ? event.target.closest("[data-page]") : null;
    if (button) showPage(button.dataset.page);
  });

  document.querySelector("#study-form").addEventListener("submit", createStudySet);
  document.querySelector("#next-question").addEventListener("click", moveToNextQuestion);
  document.querySelector("#skip-question")?.addEventListener("click", skipCurrentQuestion);

  // My sets search, filter, sort
  document.querySelector("#sets-search")?.addEventListener("input", (event) => {
    setFilterQuery = event.target.value;
    renderSavedSets();
  });
  document.querySelector("#sets-filter-difficulty")?.addEventListener("change", (event) => {
    setFilterDifficulty = event.target.value;
    renderSavedSets();
  });
  document.querySelector("#sets-sort")?.addEventListener("change", (event) => {
    setSortOrder = event.target.value;
    renderSavedSets();
  });
  const shuffleToggle = document.querySelector("#shuffle-toggle");
  if (shuffleToggle) {
    shuffleToggle.addEventListener("change", (event) => {
      data.settings.shuffleQuestions = event.target.checked;
      try {
        persistData();
      } catch (error) {
        console.error("Could not save shuffle setting.", error);
      }
      showToast(event.target.checked ? "Shuffle enabled for quizzes." : "Shuffle turned off.");
    });
  }

  // Edit set dialog events
  document.querySelector("#cancel-edit-set")?.addEventListener("click", () => {
    editingSetId = null;
    editSetDialog.close();
  });
  document.querySelector("#save-edit-set")?.addEventListener("click", saveEditedSet);
  document.querySelector("#edit-questions-list")?.addEventListener("click", (event) => {
    const deleteBtn = event.target.closest(".edit-delete-question");
    if (!deleteBtn) return;
    const list = document.querySelector("#edit-questions-list");
    if (list.querySelectorAll(".edit-question-item").length <= 1) {
      showToast("A set must keep at least one question.");
      return;
    }
    deleteBtn.closest(".edit-question-item")?.remove();
  });

  document.querySelector("#end-quiz-from-hearts").addEventListener("click", () => {
    outOfHeartsDialog.close();
    finishSession();
  });
  document.querySelector("#buy-hearts-from-dialog").addEventListener("click", () => {
    if (sessionState) sessionState.endedForHearts = false;
    document.querySelector("#next-question").disabled = false;
    outOfHeartsDialog.close();
    showPage("shop");
  });
  document.querySelector("#visit-resource-shop").addEventListener("click", () => {
    resourceShopDialog.close();
    showPage("shop");
  });
  document.querySelector("#decline-resource-shop").addEventListener("click", () => {
    resourceShopDialog.close();
  });
  document.querySelector("#confirm-hint-refill")?.addEventListener("click", () => {
    if (data.tokens < HINT_REFILL_COST) return;
    purchaseResource("hints", HINT_REFILL_QTY);
    hintRefillDialog?.close();
  });
  document.querySelector("#hint-refill-open-shop")?.addEventListener("click", () => {
    hintRefillDialog?.close();
    showPage("shop");
  });
  document.querySelector("#shop-page").addEventListener("click", (event) => {
    const button = event.target.closest("[data-buy]");
    if (!button) return;
    const resource = button.dataset.buy;
    const quantity = button.dataset.quantity === "refill"
      ? "refill"
      : Number(button.dataset.quantity);
    const cost = SHOP_PACKS[resource][quantity];
    const resourceName = {
      hints: "hints",
      hearts: "hearts",
      streakFreezes: quantity === 1 ? "streak freeze" : "streak freezes",
      streakRepairs: quantity === 1 ? "streak repair" : "streak repairs",
      darkTheme: "dark theme",
    }[resource];
    const purchaseName = resource === "darkTheme"
      ? "dark theme"
      : quantity === "refill"
        ? "full heart refill"
        : `${quantity} ${resourceName}`;
    const purchaseCopy = resource === "darkTheme"
      ? "This will use 25 tokens and unlock Dark theme in Settings."
      : quantity === "refill"
        ? `This will use ${cost} tokens and refill your hearts to ${MAX_HEARTS}.`
        : `This will use ${cost} tokens and add ${quantity} ${resourceName} to your balance.`;
    showActionConfirmation({
      title: `Buy ${purchaseName}?`,
      copy: purchaseCopy,
      confirmLabel: `Buy for ${cost} tokens`,
      action: () => purchaseResource(resource, quantity),
    });
  });
  document.querySelector("#back-to-quiz").addEventListener("click", () => {
    if (data.hearts > 0) {
      document.querySelector("#next-question").disabled = false;
    }
    showPage("quiz");
  });
  document.querySelector("#cancel-action-confirm").addEventListener("click", () => {
    pendingConfirmationAction = null;
    actionConfirmDialog.close();
  });
  document.querySelector("#confirm-action").addEventListener("click", () => {
    const action = pendingConfirmationAction;
    pendingConfirmationAction = null;
    actionConfirmDialog.close();
    if (action) action();
  });
  outOfHeartsDialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    outOfHeartsDialog.close();
    finishSession();
  });
  outOfHeartsDialog.addEventListener("close", () => {
    if (sessionState && sessionState.endedForHearts && !sessionState.completed) {
      finishSession();
    }
  });
  async function importSetsFromFile(file) {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const rawSets = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.savedSets)
          ? parsed.savedSets
          : null;
      if (!rawSets) {
        showToast("Invalid file format. Choose a Study Desk JSON export.");
        return;
      }
      const existingIds = new Set(data.savedSets.map((s) => s.id));
      let importedCount = 0;
      const toAdd = [];
      for (const item of rawSets) {
        if (!item || typeof item.topic !== "string" || !Array.isArray(item.questions)) continue;
        const safeId = item.id && !existingIds.has(item.id) ? item.id : createId();
        existingIds.add(safeId);
        toAdd.push({
          ...item,
          id: safeId,
          savedAt: item.savedAt || new Date().toISOString(),
        });
        importedCount += 1;
      }
      if (!importedCount) {
        showToast("No valid study sets found in that file.");
        return;
      }
      data.savedSets = [...toAdd, ...data.savedSets];
      persistData();
      renderAll();
      showToast(`Imported ${importedCount} ${importedCount === 1 ? "set" : "sets"}.`);
    } catch (error) {
      console.error("Import failed.", error);
      showToast("Could not read that JSON file.");
    }
  }

  document.querySelector("#read-aloud-toggle")?.addEventListener("click", toggleReadAloud);
  function exportSingleSetToJson(set) {
    if (!set) return;
    const payload = {
      app: "Study Desk",
      exportedAt: new Date().toISOString(),
      savedSets: [set],
    };
    const slug = String(set.topic || "study-set")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "study-set";
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${slug}-${getDateKey()}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast(`Exported “${set.topic}”.`);
  }
  document.querySelector("#import-sets-btn")?.addEventListener("click", () => {
    document.querySelector("#import-sets-input")?.click();
  });
  document.querySelector("#import-sets-input")?.addEventListener("change", (event) => {
    const file = event.target.files?.[0];
    importSetsFromFile(file);
    event.target.value = "";
  });

  const quizShareDialog = document.querySelector("#quiz-share-dialog");
  document.querySelector("#open-quiz-share")?.addEventListener("click", () => {
    if (!activeSet || !quizShareDialog) return;
    const titleEl = document.querySelector("#share-set-title");
    const metaEl = document.querySelector("#share-set-meta");
    if (titleEl) titleEl.textContent = activeSet.topic;
    if (metaEl) metaEl.textContent = `${activeSet.questions.length} ${activeSet.questions.length === 1 ? "question" : "questions"} · ${getDifficultyDescription(activeSet.difficulty)} difficulty`;
    quizShareDialog.showModal();
  });
  document.querySelector("#close-quiz-share")?.addEventListener("click", () => quizShareDialog?.close());
  document.querySelector("#open-settings-quiz")?.addEventListener("click", openSettings);
  document.querySelector("#share-export-json")?.addEventListener("click", () => {
    quizShareDialog?.close();
    if (activeSet) exportSingleSetToJson(activeSet);
  });
  document.querySelector("#share-import-json")?.addEventListener("click", () => {
    quizShareDialog?.close();
    document.querySelector("#import-sets-input")?.click();
  });
  document.querySelector("#share-edit-set")?.addEventListener("click", () => {
    quizShareDialog?.close();
    const saved = data.savedSets.find((s) => s.id === activeSet?.id);
    if (saved) openEditSetDialog(saved);
    else showToast("This set cannot be edited right now.");
  });
  document.querySelector("#print-button").addEventListener("click", () => {
    quizShareDialog?.close();
    if (activeSet) printSet(activeSet);
  });
  document.querySelector("#close-session").addEventListener("click", () => {
    showActionConfirmation({
      title: "Leave this quiz?",
      copy: "Your current quiz progress will be lost.",
      confirmLabel: "Leave quiz",
      danger: true,
      action: () => {
        stopSpeech();
        sessionPanel.classList.add("hidden");
        showPage("home");
      },
    });
  });
  document.querySelector("#result-remix").addEventListener("click", () => {
    if (activeSet) setFormFromSavedSet(activeSet);
  });
  document.querySelector("#set-list").addEventListener("click", (event) => {
    if (event.target.closest("#clear-set-filters")) {
      setFilterQuery = "";
      setFilterDifficulty = "";
      setSortOrder = "newest";
      const searchEl = document.querySelector("#sets-search");
      const diffEl = document.querySelector("#sets-filter-difficulty");
      const sortEl = document.querySelector("#sets-sort");
      if (searchEl) searchEl.value = "";
      if (diffEl) diffEl.value = "";
      if (sortEl) sortEl.value = "newest";
      renderSavedSets();
      return;
    }
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const set = data.savedSets.find((savedSet) => savedSet.id === button.dataset.id);
    if (!set) return;
    if (button.dataset.action === "study" && set.questions.length) startSession(set);
    if (button.dataset.action === "edit" && set.questions.length) openEditSetDialog(set);
    if (button.dataset.action === "export" && set.questions.length) exportSingleSetToJson(set);
    if (button.dataset.action === "print" && set.questions.length) printSet(set);
    if (button.dataset.action === "remix") setFormFromSavedSet(set);
    if (button.dataset.action === "delete") {
      showActionConfirmation({
        title: "Remove this set?",
        copy: `“${set.topic}” will be removed from My sets. This can’t be undone.`,
        confirmLabel: "Remove set",
        danger: true,
        action: () => {
          const previousSets = data.savedSets;
          data.savedSets = data.savedSets.filter((savedSet) => savedSet.id !== set.id);
          try {
            persistData();
            renderAll();
            showToast("Set removed from your library.");
          } catch (error) {
            data.savedSets = previousSets;
            console.error("Could not remove the saved set.", error);
            showToast("This set could not be removed.");
          }
        },
      });
    }
  });
  document.querySelector("#home-recent").addEventListener("click", (event) => {
    const button = event.target.closest("[data-study-id]");
    const set = data.savedSets.find((savedSet) => savedSet.id === button?.dataset.studyId);
    if (set && set.questions.length) startSession(set);
  });
  document.querySelector("#previous-month").addEventListener("click", () => {
    calendarMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1);
    renderCalendar();
  });
  document.querySelector("#next-month").addEventListener("click", () => {
    calendarMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1);
    renderCalendar();
  });
  document.querySelector("#open-settings").addEventListener("click", openSettings);
  document.querySelector("#open-settings-mobile").addEventListener("click", openSettings);
  document.querySelector("#open-update-log").addEventListener("click", () => updateLogDialog.showModal());
  document.querySelector("#open-update-log-mobile")?.addEventListener("click", () => updateLogDialog.showModal());
  document.querySelector("#default-difficulty").addEventListener("change", updateSettings);
  document.querySelector("#theme-select").addEventListener("change", updateSettings);
  document.querySelector("#visit-dark-theme-shop").addEventListener("click", () => {
    document.querySelector("#dark-theme-dialog").close();
    showPage("shop");
    window.setTimeout(() => {
      document.querySelector("#dark-theme-card").scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 0);
  });
  document.querySelector("#decline-dark-theme-shop").addEventListener("click", () => {
    document.querySelector("#dark-theme-dialog").close();
  });
  document.querySelector("#clear-data").addEventListener("click", () => {
    confirmDialog.showModal();
  });
  document.querySelector("#reset-app").addEventListener("click", () => {
    resetAppDialog.showModal();
  });
  document.querySelector("#cancel-reset-app").addEventListener("click", () => {
    resetAppDialog.close();
  });
  document.querySelector("#confirm-reset-app").addEventListener("click", resetEntireApp);
  document.querySelector("#close-print").addEventListener("click", () => document.querySelector("#print-dialog").close());
  document.querySelector("#cancel-print").addEventListener("click", () => document.querySelector("#print-dialog").close());
  document.querySelector("#start-print").addEventListener("click", () => window.print());
  document.querySelector("#cancel-clear").addEventListener("click", () => confirmDialog.close());
  document.querySelector("#confirm-clear").addEventListener("click", () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(BACKUP_KEY);
      localStorage.removeItem(LEGACY_SAVED_KEY);
      const walletId = data.walletId;
      data = createEmptyData(walletId);
      persistData();
      settingsDialog.close();
      confirmDialog.close();
      sessionPanel.classList.add("hidden");
      renderAll();
      showPage("home");
      showToast("Your study data has been cleared.");
    } catch (error) {
      console.error("Could not clear local study data.", error);
      showToast("Your study data could not be cleared.");
    }
  });
  window.addEventListener("hashchange", () => {
    const page = window.location.hash.slice(1);
    if (PAGE_TITLES[page]) showPage(page);
  });
  window.addEventListener("pageshow", updateHeartRegeneration);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) updateHeartRegeneration();
  });

  try {
    data = readStudyData();
    if (data.tokenAudit && data.tokens > data.tokenAudit.expectedTokens) {
      triggerAccountLock(
        `Suspicious token balance change detected (${data.tokenAudit.expectedTokens} → ${data.tokens}). Access is blocked pending review.`
      );
    } else {
      syncTokenAudit();
      persistData();
    }
  } catch (error) {
    console.error("Could not load saved study data.", error);
    data = createEmptyData();
    syncTokenAudit();
    window.setTimeout(() => showToast("Saved study data could not be read. Your new progress will be saved here."), 0);
  }

  document.querySelector("#difficulty").value = data.settings.defaultDifficulty;
  renderLegend();
  applyTheme(data.settings.theme);
  if (applyAutomaticStreakFreezes()) {
    try {
      persistData();
    } catch (error) {
      console.error("Could not save automatic streak freezes.", error);
      showToast("A streak freeze was applied, but it could not be saved.");
    }
  }
  renderAll();
  renderAccountLock();
  checkRemoteUnlock();
  backfillSavedDecks();
  const initialPage = window.location.hash.slice(1);
  showPage(PAGE_TITLES[initialPage] ? initialPage : "home");
  updateHeartRegeneration();
  window.setInterval(updateHeartRegeneration, 1000);

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch((err) => {
        console.error("Service worker registration failed:", err);
      });
    });
  }
})();