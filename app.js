const form = document.querySelector("#study-form");
const topicInput = document.querySelector("#topic-input");
const formError = document.querySelector("#form-error");
const sessionPanel = document.querySelector("#session-panel");
const questionCard = document.querySelector("#question-card");
const toast = document.querySelector("#toast");
const settingsDialog = document.querySelector("#settings-dialog");
const updateLogDialog = document.querySelector("#update-log-dialog");
const confirmDialog = document.querySelector("#confirm-dialog");
const outOfHeartsDialog = document.querySelector("#out-of-hearts-dialog");

const QUESTION_API_URL = window.STUDY_QUESTION_API || "";
const ANSWER_API_URL = window.STUDY_ANSWER_API ||
  QUESTION_API_URL.replace(/\/api\/questions\/?$/, "/api/check-answer");
const LOG_DECKS_API_URL = QUESTION_API_URL.replace(/\/api\/questions\/?$/, "/api/log-decks");
const STORAGE_KEY = "study-desk-data-v2";
const LEGACY_SAVED_KEY = "studyroom-saved-sets";
const DECK_BACKFILL_KEY = "study-desk-deck-backfill-v1";
const BADGE_THRESHOLDS = [4, 10, 30, 50, 70, 100];
const BADGE_NAMES = ["Aqua", "Gold", "Sapphire", "Amethyst", "Rose", "Emerald"];
const MAX_HEARTS = 5;
const STARTING_HINTS = 5;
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
const CHOICE_TYPES = ["Multiple choice", "True or false"];
const ALLOWED_TYPES = [...CHOICE_TYPES, "Short answer", "Fill in the blank", "Flashcard"];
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
let calendarMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

function createEmptyData() {
  return {
    savedSets: [],
    history: [],
    dailyQuestions: {},
    tokens: 0,
    hearts: MAX_HEARTS,
    hints: STARTING_HINTS,
    nextHeartAt: null,
    settings: { defaultYearLevel: "Year 9", defaultDifficulty: "Steady" },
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

  return {
    ...createEmptyData(),
    ...parsed,
    savedSets: Array.isArray(parsed.savedSets) ? parsed.savedSets : [],
    history: Array.isArray(parsed.history) ? parsed.history : [],
    tokens: Number.isSafeInteger(parsed.tokens) && parsed.tokens >= 0 ? parsed.tokens : 0,
    hearts: Number.isSafeInteger(parsed.hearts) ? Math.min(MAX_HEARTS, Math.max(0, parsed.hearts)) : MAX_HEARTS,
    hints: Number.isSafeInteger(parsed.hints) && parsed.hints >= 0 ? parsed.hints : STARTING_HINTS,
    nextHeartAt: Number.isFinite(parsed.nextHeartAt) ? parsed.nextHeartAt : null,
    dailyQuestions: parsed.dailyQuestions && typeof parsed.dailyQuestions === "object"
      ? parsed.dailyQuestions
      : {},
    settings: {
      ...createEmptyData().settings,
      ...(parsed.settings || {}),
    },
  };
}

function persistData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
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

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove("visible"), 3000);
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

function renderResources() {
  if (!data) return;
  const heartTimer = data.hearts < MAX_HEARTS && Number.isFinite(data.nextHeartAt)
    ? `Next heart in ${formatCountdown(data.nextHeartAt - Date.now())}`
    : "Full hearts";
  [
    ["#heart-count", data.hearts],
    ["#hint-count", data.hints],
    ["#token-count", data.tokens],
    ["#heart-timer", heartTimer],
  ].forEach(([selector, value]) => {
    const element = document.querySelector(selector);
    if (element) element.textContent = value;
  });
  if (data.hearts < MAX_HEARTS && Number.isFinite(data.nextHeartAt)) {
    document.querySelector("#out-of-hearts-copy").textContent =
      `Your quiz has ended. One heart regenerates every 25 minutes. Your next heart arrives in ${formatCountdown(data.nextHeartAt - Date.now())}. The shop is coming soon.`;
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
  if (data.hearts === MAX_HEARTS) data.nextHeartAt = Date.now() + HEART_REGEN_MS;
  data.hearts -= 1;
  persistHeartRegeneration();
  renderResources();
  return true;
}

function awardToken() {
  data.tokens += 1;
}

function showPage(page) {
  if (page === "quiz" && !activeSet) page = "home";
  const target = document.querySelector(`#${page}-page`);
  if (!target) return;
  document.querySelectorAll(".page").forEach((section) => section.classList.toggle("active", section === target));
  document.querySelectorAll("[data-page]").forEach((button) => {
    button.classList.toggle("active", button.dataset.page === page);
  });
  document.title = PAGE_TITLES[page] || PAGE_TITLES.home;
  if (window.location.hash !== `#${page}`) {
    window.history.replaceState(null, "", `#${page}`);
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function getStreaks() {
  const studyDays = Object.keys(data.dailyQuestions)
    .filter((key) => Number(data.dailyQuestions[key]) > 0)
    .sort();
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
  return validateQuestions(result.questions, requestData.types, requestData.count);
}

async function requestAnswerCheck(question, answer) {
  if (!ANSWER_API_URL) {
    throw new Error("Answer checking is not set up yet.");
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 30000);
  let response;
  try {
    response = await fetch(ANSWER_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, answer }),
      signal: controller.signal,
    });
  } catch (error) {
    if (error.name === "AbortError") {
      throw new Error("Answer checking took too long. Please try again.");
    }
    throw new Error("Could not reach the answer-checking service.");
  } finally {
    window.clearTimeout(timeoutId);
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("The answer-checking service returned an unreadable response.");
  }
  if (!result || typeof result !== "object" || Array.isArray(result)) {
    throw new Error("The answer-checking service returned an invalid response.");
  }
  if (!response.ok) {
    throw new Error(typeof result.error === "string" && result.error
      ? result.error
      : `Answer checking failed with status ${response.status}.`);
  }
  if (typeof result.correct !== "boolean") {
    throw new Error("The answer-checking service returned an invalid response.");
  }
  return result.correct;
}

async function backfillSavedDecks() {
  if (!LOG_DECKS_API_URL || localStorage.getItem(DECK_BACKFILL_KEY)) return;

  const decks = data.savedSets
    .filter((set) => set && Array.isArray(set.questions) && set.questions.length)
    .map((set) => ({
      id: set.id,
      createdAt: set.createdAt || set.savedAt || new Date().toISOString(),
      topic: set.topic,
      yearLevel: set.yearLevel,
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
  document.querySelector("#next-question").innerHTML =
    currentQuestion === total - 1 ? "Finish set <span>→</span>" : "Next question <span>→</span>";
}

function submitQuestionAnswer(question, correct) {
  if (answered.has(currentQuestion)) return;
  sessionState.scoredCount += 1;
  if (correct) {
    sessionState.correctCount += 1;
    awardToken();
  } else {
    sessionState.mistakes.push(question);
    spendHeart();
  }
  recordAnsweredQuestion(currentQuestion);

  const feedback = questionCard.querySelector("#answer-feedback");
  feedback.className = `answer-feedback ${correct ? "answer-correct" : "answer-incorrect"}`;
  feedback.innerHTML = `<strong>${correct ? "Correct! +1 token" : data.hearts ? "Not quite. One heart lost." : "Not quite. You ran out of hearts."}</strong><span>Answer: ${escapeHtml(question.answer)}</span>`;
  updateProgress();

  if (!correct && data.hearts === 0) {
    sessionState.endedForHearts = true;
    document.querySelector("#next-question").disabled = true;
    outOfHeartsDialog.showModal();
  }
}

function renderQuestion() {
  const question = activeSet.questions[currentQuestion];
  const questionIndex = currentQuestion + 1;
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
    <div class="question-meta"><span class="question-type-badge">${escapeHtml(question.type)}</span><span>Question ${questionIndex}</span></div>
    <p class="question-prompt">${escapeHtml(question.prompt)}</p>
    ${answerMarkup}
    <div class="question-help">
      <button class="hint-button" id="use-hint" type="button">💡 Use a hint</button>
      <p class="hint-feedback hidden" id="hint-feedback" role="status"></p>
    </div>
    <div class="answer-feedback hidden" id="answer-feedback" aria-live="polite"></div>
  `;

  questionCard.querySelectorAll(".answer-option").forEach((button) => {
    button.addEventListener("click", () => {
      if (answered.has(currentQuestion)) return;
      const selectedIndex = Number(button.dataset.option);
      const correct = selectedIndex === question.correctIndex;
      questionCard.querySelectorAll(".answer-option").forEach((option, index) => {
        option.disabled = true;
        if (index === question.correctIndex) option.classList.add("correct");
      });
      button.classList.add("selected");
      if (!correct) button.classList.add("incorrect");
      submitQuestionAnswer(question, correct);
    });
  });

  const checkButton = questionCard.querySelector("#check-answer");
  if (checkButton) {
    checkButton.addEventListener("click", async () => {
      if (answered.has(currentQuestion)) return;
      const answerInput = questionCard.querySelector("#written-answer");
      const response = answerInput.value.trim();
      if (!response) {
        showToast("Write an answer before checking it.");
        answerInput.focus();
        return;
      }
      answerInput.disabled = true;
      checkButton.disabled = true;
      let correct;
      try {
        correct = await requestAnswerCheck(question, response);
      } catch (error) {
        console.error("Could not check the written answer.", error);
        if (isWrittenAnswerCorrect(question, response)) {
          correct = true;
        } else {
          showToast("Could not check your answer. Please try again.");
          answerInput.disabled = false;
          checkButton.disabled = false;
          answerInput.focus();
          return;
        }
      }
      submitQuestionAnswer(question, correct);
    });
  }

  questionCard.querySelector("#use-hint").addEventListener("click", (event) => {
    if (answered.has(currentQuestion) || sessionState.hintedQuestions.has(currentQuestion)) return;
    if (data.hints <= 0) {
      showToast("You’re out of hints. The shop is coming soon.");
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
}

function startSession(set) {
  updateHeartRegeneration();
  if (data.hearts <= 0) {
    showToast("You’re out of hearts. The shop is coming soon.");
    return;
  }
  activeSet = structuredClone(set);
  activeSet.questions.forEach((question) => {
    if (!CHOICE_TYPES.includes(question.type)) return;
    const answerIndex = getChoiceAnswerIndex(question.options, question.answer);
    if (answerIndex !== -1) question.correctIndex = answerIndex;
  });
  currentQuestion = 0;
  answered = new Set();
  sessionState = { correctCount: 0, scoredCount: 0, mistakes: [], completed: false, hintedQuestions: new Set(), endedForHearts: false };
  document.querySelector("#session-title").textContent = `${activeSet.topic} practice`;
  const questionCount = activeSet.questions.length;
  document.querySelector("#session-subtitle").textContent =
    `${activeSet.yearLevel}, ${getDifficultyDescription(activeSet.difficulty).toLowerCase()} difficulty, ${questionCount} ${questionCount === 1 ? "question" : "questions"}`;
  sessionPanel.classList.remove("hidden");
  document.querySelector("#next-question").disabled = false;
  renderQuestion();
  showPage("quiz");
}

async function createStudySet(event) {
  event.preventDefault();
  updateHeartRegeneration();
  if (data.hearts <= 0) {
    formError.textContent = "You’re out of hearts. The shop is coming soon.";
    showToast("You’re out of hearts. The shop is coming soon.");
    return;
  }
  const topic = topicInput.value.trim();
  const types = [...form.querySelectorAll('input[name="questionType"]:checked')].map((input) => input.value);
  const count = Number(document.querySelector("#question-count").value);
  const yearLevel = document.querySelector("#year-level").value;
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
    const questions = await requestQuestions({ topic, yearLevel, difficulty, types, count });
    const set = { id: createId(), topic, yearLevel, difficulty, types, count, questions, createdAt: new Date().toISOString() };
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
    document.querySelector("#year-level").value = data.settings.defaultYearLevel;
    document.querySelector("#difficulty").value = data.settings.defaultDifficulty;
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
  sessionState.completed = true;
  const finishedAt = new Date().toISOString();
  data.history.unshift({
    id: createId(),
    setId: activeSet.id,
    topic: activeSet.topic,
    questionCount: answered.size,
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
  document.querySelector("#result-answered").textContent = answered.size;
  document.querySelector("#result-streak").textContent = `${getStreaks().current} ${getStreaks().current === 1 ? "day" : "days"}`;

  const mistakes = document.querySelector("#result-mistakes");
  if (!sessionState.mistakes.length) {
    mistakes.innerHTML = `<p class="empty-note">No misses this time — lovely work!</p>`;
  } else {
    mistakes.innerHTML = sessionState.mistakes.map((question) => `
      <article class="mistake-item"><p>${escapeHtml(question.prompt)}</p><small>Answer: ${escapeHtml(question.answer)}</small></article>
    `).join("");
  }
  renderAll();
  showPage("results");
}

function moveToNextQuestion() {
  if (!activeSet || sessionState.endedForHearts) return;
  if (!answered.has(currentQuestion)) {
    showToast("Answer this question before moving on.");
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
  const questions = set.questions.map((question, index) => `
    <article class="question">
      <h2>${index + 1}. ${escapeHtml(question.prompt)}</h2>
      ${question.options.length ? `<ol type="A">${question.options.map((option) => `<li>${escapeHtml(option)}</li>`).join("")}</ol>` : ""}
    </article>
  `).join("");
  const answerKey = set.questions.map((question, index) =>
    `<li><strong>${index + 1}.</strong> ${escapeHtml(question.answer)}</li>`
  ).join("");
  document.querySelector("#print-content").innerHTML = `
    <header class="print-heading"><h1>${escapeHtml(set.topic)}</h1><p>${escapeHtml(set.yearLevel)}, ${escapeHtml((set.difficulty || "Steady").toLowerCase())} difficulty, ${set.questions.length} questions</p></header>
    ${questions}
    <section class="answer-key"><h2>Answer key</h2><ol>${answerKey}</ol></section>
  `;
  document.querySelector("#print-dialog").showModal();
}

function setFormFromSavedSet(set) {
  if (!set) return;
  topicInput.value = set.topic;
  const yearSelect = document.querySelector("#year-level");
  const difficultySelect = document.querySelector("#difficulty");
  const countInput = document.querySelector("#question-count");
  const yearLevels = [...yearSelect.options].map((option) => option.value);
  const difficulties = [...difficultySelect.options].map((option) => option.value);
  yearSelect.value = yearLevels.includes(set.yearLevel)
    ? set.yearLevel
    : yearLevels.includes(data.settings.defaultYearLevel)
      ? data.settings.defaultYearLevel
      : yearLevels[0];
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

function renderSavedSets() {
  const setList = document.querySelector("#set-list");
  document.querySelector("#saved-count").textContent = data.savedSets.length;
  if (!data.savedSets.length) {
    setList.innerHTML = `<div class="empty-state"><h2>Your library is empty</h2><p>Save a study set to keep it here.</p><button class="primary-button" type="button" data-page="create">Create a set <span>→</span></button></div>`;
    return;
  }

  setList.innerHTML = data.savedSets.map((set) => `
    <article class="saved-set-card">
      <div class="set-art" aria-hidden="true"></div><div class="set-card-copy"><p class="eyebrow">${escapeHtml(set.yearLevel || "Study set")}, ${escapeHtml((set.difficulty || "Steady").toLowerCase())} difficulty</p><h2>${escapeHtml(set.topic)}</h2><p>${set.questions.length ? `${set.questions.length} questions, saved ${formatDate(new Date(set.savedAt || set.createdAt || Date.now()))}` : "Saved before full sets were available"}</p></div>
      <div class="set-card-actions">
        ${set.questions.length ? `<button class="primary-button compact-button" type="button" data-action="study" data-id="${escapeHtml(set.id)}">Study <span>→</span></button><button class="secondary-button compact-button" type="button" data-action="print" data-id="${escapeHtml(set.id)}">Print</button>` : ""}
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
    return `<div class="week-day ${isToday ? "is-today" : ""}"><span>${formatDate(date, { weekday: "short" })}</span><strong class="week-date">${date.getDate()}</strong>${renderBadgeIcon(level)}<small>${count ? `${count} ${count === 1 ? "Q" : "Qs"}` : ""}</small></div>`;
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
    const label = `${formatDate(date, { weekday: "long", day: "numeric", month: "long" })}: ${count} ${count === 1 ? "question" : "questions"} answered`;
    return `<div class="calendar-day ${inMonth ? "" : "outside-month"} ${key === today ? "is-today" : ""}" role="gridcell" aria-label="${label}" title="${label}">
      <span class="calendar-date">${date.getDate()}</span>${renderBadgeIcon(level)}${count ? `<small>${count} ${count === 1 ? "Q" : "Qs"}</small>` : '<span class="calendar-count-empty" aria-hidden="true"></span>'}
    </div>`;
  }).join("");
  document.querySelector("#calendar-days").innerHTML = days;
  document.querySelector("#next-month").disabled =
    year === new Date().getFullYear() && month === new Date().getMonth();
}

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
}

function openSettings() {
  document.querySelector("#default-year").value = data.settings.defaultYearLevel;
  document.querySelector("#default-difficulty").value = data.settings.defaultDifficulty;
  settingsDialog.showModal();
}

function updateSettings() {
  data.settings.defaultYearLevel = document.querySelector("#default-year").value;
  data.settings.defaultDifficulty = document.querySelector("#default-difficulty").value;
  document.querySelector("#year-level").value = data.settings.defaultYearLevel;
  document.querySelector("#difficulty").value = data.settings.defaultDifficulty;
  try {
    persistData();
  } catch (error) {
    console.error("Could not save your settings.", error);
    showToast("Your settings could not be saved on this device.");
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
  if (!clickIsInsideDialog) dialog.close();
}

document.querySelectorAll("dialog").forEach((dialog) => {
  dialog.addEventListener("click", dismissDialogOnBackdrop);
});

document.addEventListener("click", (event) => {
  const button = event.target instanceof Element ? event.target.closest("[data-page]") : null;
  if (button) showPage(button.dataset.page);
});

document.querySelector("#study-form").addEventListener("submit", createStudySet);
document.querySelector("#next-question").addEventListener("click", moveToNextQuestion);
document.querySelector("#end-quiz-from-hearts").addEventListener("click", () => {
  outOfHeartsDialog.close();
  finishSession();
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
document.querySelector("#print-button").addEventListener("click", () => {
  if (activeSet) printSet(activeSet);
});
document.querySelector("#close-session").addEventListener("click", () => {
  sessionPanel.classList.add("hidden");
  showPage("home");
});
document.querySelector("#result-remix").addEventListener("click", () => {
  if (activeSet) setFormFromSavedSet(activeSet);
});
document.querySelector("#set-list").addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const set = data.savedSets.find((savedSet) => savedSet.id === button.dataset.id);
  if (!set) return;
  if (button.dataset.action === "study" && set.questions.length) startSession(set);
  if (button.dataset.action === "print" && set.questions.length) printSet(set);
  if (button.dataset.action === "remix") setFormFromSavedSet(set);
  if (button.dataset.action === "delete") {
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
document.querySelector("#default-year").addEventListener("change", updateSettings);
document.querySelector("#default-difficulty").addEventListener("change", updateSettings);
document.querySelector("#clear-data").addEventListener("click", () => {
  confirmDialog.showModal();
});
document.querySelector("#close-print").addEventListener("click", () => document.querySelector("#print-dialog").close());
document.querySelector("#cancel-print").addEventListener("click", () => document.querySelector("#print-dialog").close());
document.querySelector("#start-print").addEventListener("click", () => window.print());
document.querySelector("#cancel-clear").addEventListener("click", () => confirmDialog.close());
document.querySelector("#confirm-clear").addEventListener("click", () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(LEGACY_SAVED_KEY);
    data = createEmptyData();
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
  persistData();
} catch (error) {
  console.error("Could not load saved study data.", error);
  data = createEmptyData();
  window.setTimeout(() => showToast("Saved study data could not be read. Your new progress will be saved here."), 0);
}

document.querySelector("#year-level").value = data.settings.defaultYearLevel;
document.querySelector("#difficulty").value = data.settings.defaultDifficulty;
renderLegend();
renderAll();
backfillSavedDecks();
const initialPage = window.location.hash.slice(1);
showPage(PAGE_TITLES[initialPage] ? initialPage : "home");
updateHeartRegeneration();
window.setInterval(updateHeartRegeneration, 1000);
