const topicInput = document.querySelector("#topic-input");
const form = document.querySelector("#study-form");
const formError = document.querySelector("#form-error");
const sessionPanel = document.querySelector("#session-panel");
const questionCard = document.querySelector("#question-card");
const toast = document.querySelector("#toast");

const QUESTION_API_URL = window.STUDY_QUESTION_API || "";

let currentQuestion = 0;
let answered = new Set();
let activeSet = null;
let toastTimeout;

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function getSavedSets() {
  try {
    const saved = JSON.parse(localStorage.getItem("studyroom-saved-sets") || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    console.warn("Could not read saved study sets.", error);
    return [];
  }
}

function updateSavedCount() {
  document.querySelector("#saved-count").textContent = getSavedSets().length;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove("visible"), 2600);
}

function getDifficultyDescription(difficulty) {
  return {
    Gentle: "Easier",
    Steady: "Standard",
    Stretch: "Challenge",
  } [difficulty];
}

function validateQuestions(questions, selectedTypes, count) {
  const allowedTypes = ["Multiple choice", "Short answer", "True or false"];
  if (!Array.isArray(questions) || questions.length !== count) {
    throw new Error("The question service returned the wrong number of questions. Please try again.");
  }

  const validatedQuestions = questions.map((question) => {
    if (
      !question ||
      !allowedTypes.includes(question.type) ||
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
    } else if (!Array.isArray(question.options) || question.options.length !== 0) {
      throw new Error("The question service returned an invalid short answer question. Please try again.");
    }

    return {
      type: question.type,
      prompt: question.prompt.trim(),
      options: question.options.map((option) => option.trim()),
      correctIndex: question.correctIndex,
      answer: question.answer.trim(),
    };
  });

  if (!selectedTypes.every((type) => validatedQuestions.some((question) => question.type === type))) {
    throw new Error("The question service did not include every question type you selected. Please try again.");
  }

  return validatedQuestions;
}

async function requestQuestions(requestData) {
  if (!QUESTION_API_URL) {
    throw new Error("Question generation is not connected yet. Follow the setup steps in README.md.");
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
    throw new Error(typeof result.error === "string" && result.error
      ? result.error
      : `Question generation failed with status ${response.status}.`);
  }

  return validateQuestions(result.questions, requestData.types, requestData.count);
}

function updateProgress() {
  const total = activeSet.questions.length;
  const completed = answered.size;
  const percent = Math.round((completed / total) * 100);
  document.querySelector("#progress-text").textContent =
    completed === total ? "Set complete" : `Question ${currentQuestion + 1} of ${total}`;
  document.querySelector("#progress-percent").textContent = `${percent}% complete`;
  document.querySelector("#progress-fill").style.width = `${percent}%`;
  const nextButton = document.querySelector("#next-question");
  nextButton.textContent = currentQuestion === total - 1 ? "Finish set" : "Next question";
}

function renderQuestion() {
  const question = activeSet.questions[currentQuestion];
  const questionIndex = currentQuestion + 1;
  let answerMarkup = "";

  if (question.type === "Short answer") {
    answerMarkup = `
      <div class="short-answer-wrap">
        <textarea aria-label="Your answer" placeholder="Jot down what you think..."></textarea>
        <button class="reveal-button" type="button">Show answer</button>
      </div>
    `;
  } else {
    answerMarkup = `<div class="answer-options" role="group" aria-label="Answer options">
      ${question.options.map((option, index) => `
        <button class="answer-option" type="button" data-option="${index}">
          <span class="option-letter">${question.type === "True or false" ? "" : String.fromCharCode(65 + index)}</span>
          <span>${escapeHtml(option)}</span>
        </button>
      `).join("")}
    </div>`;
  }

  questionCard.innerHTML = `
    <div class="question-meta">
      <span class="question-type-badge">${escapeHtml(question.type)}</span>
      <span>Question ${questionIndex}</span>
    </div>
    <p class="question-prompt">${escapeHtml(question.prompt)}</p>
    ${answerMarkup}
    <div class="answer-reveal hidden" id="answer-reveal"><strong>Answer</strong>${escapeHtml(question.answer)}</div>
  `;
  questionCard.querySelectorAll(".answer-option").forEach((button) => {
    button.addEventListener("click", () => {
      questionCard.querySelectorAll(".answer-option").forEach((option) =>
        option.classList.remove("selected", "correct", "incorrect")
      );
      button.classList.add("selected");
      const correctIndex = question.correctIndex;
      const selectedIndex = Number(button.dataset.option);
      questionCard.querySelectorAll(".answer-option")[correctIndex].classList.add("correct");
      if (selectedIndex !== correctIndex) button.classList.add("incorrect");
      answered.add(currentQuestion);
      revealAnswer();
      updateProgress();
    });
  });
  const revealButton = questionCard.querySelector(".reveal-button");
  if (revealButton) {
    revealButton.addEventListener("click", () => {
      answered.add(currentQuestion);
      revealAnswer();
      updateProgress();
      revealButton.textContent = "Answer shown";
    });
  }
  updateProgress();
}

function revealAnswer() {
  questionCard.querySelector("#answer-reveal").classList.remove("hidden");
}

async function createStudySet(event) {
  event.preventDefault();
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
    formError.textContent = "Choose at least one kind of practice.";
    return;
  }

  formError.textContent = "";
  const submitButton = form.querySelector('button[type="submit"]');
  const submitLabel = submitButton.querySelector("span");
  submitButton.disabled = true;
  submitLabel.textContent = "Generating questions...";

  try {
    const questions = await requestQuestions({
      topic,
      yearLevel,
      difficulty,
      types,
      count,
    });
    activeSet = { topic, yearLevel, difficulty, types, count, questions };
    currentQuestion = 0;
    answered = new Set();
    document.querySelector("#session-title").textContent = `${topic} practice`;
    document.querySelector("#session-subtitle").textContent =
      `${yearLevel} · ${getDifficultyDescription(difficulty)} difficulty`;
    document.querySelector("#save-button").classList.remove("saved");
    document.querySelector("#save-button span").textContent = "Save set";
    renderQuestion();
    sessionPanel.classList.remove("hidden");
    sessionPanel.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  } catch (error) {
    console.error("Question generation failed.", error);
    formError.textContent = error.message || "Could not generate questions. Please try again.";
  } finally {
    submitButton.disabled = false;
    submitLabel.textContent = "Make questions";
  }
}

function moveToNextQuestion() {
  if (!activeSet) return;
  if (!answered.has(currentQuestion)) {
    showToast("Answer or reveal this question before moving on.");
    return;
  }
  if (currentQuestion === activeSet.questions.length - 1) {
    showToast("You’ve reached the end of this set.");
    return;
  }
  currentQuestion += 1;
  renderQuestion();
  questionCard.scrollIntoView({
    behavior: "smooth",
    block: "nearest"
  });
}

function saveCurrentSet() {
  if (!activeSet) return;
  const saveButton = document.querySelector("#save-button");
  const savedSets = getSavedSets();
  const alreadySaved = savedSets.some((set) =>
    set.topic === activeSet.topic &&
    set.yearLevel === activeSet.yearLevel &&
    set.difficulty === activeSet.difficulty &&
    set.count === activeSet.count
  );
  if (alreadySaved) {
    showToast("This set is already saved.");
    return;
  }
  savedSets.unshift({
    topic: activeSet.topic,
    yearLevel: activeSet.yearLevel,
    difficulty: activeSet.difficulty,
    types: activeSet.types,
    count: activeSet.count,
  });
  try {
    localStorage.setItem("studyroom-saved-sets", JSON.stringify(savedSets));
  } catch (error) {
    console.error("Could not save this study set.", error);
    showToast("This set could not be saved in this browser.");
    return;
  }
  saveButton.classList.add("saved");
  saveButton.querySelector("span").textContent = "Saved";
  updateSavedCount();
  showToast("Study set saved.");
}

function selectTopic(topic) {
  topicInput.value = topic;
  topicInput.focus();
}

document.querySelectorAll("[data-topic]").forEach((button) => {
  button.addEventListener("click", () => selectTopic(button.dataset.topic));
});
form.addEventListener("submit", createStudySet);
document.querySelector("#next-question").addEventListener("click", moveToNextQuestion);
document.querySelector("#save-button").addEventListener("click", saveCurrentSet);
document.querySelector("#close-session").addEventListener("click", () => {
  sessionPanel.classList.add("hidden");
  document.querySelector("#create-session").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
});
document.querySelector("#saved-nav").addEventListener("click", () => {
  const savedSets = getSavedSets();
  if (!savedSets.length) {
    showToast("Your saved sets will be waiting here.");
    return;
  }
  const topicList = savedSets.map((set) => `• ${set.topic}: ${set.yearLevel}, ${set.count} questions`).join("\n");
  window.alert(`Saved for later\n\n${topicList}\n\nChoose a topic suggestion or enter one above to make a new set.`);
});
updateSavedCount();
