const topicInput = document.querySelector("#topic-input");
const form = document.querySelector("#study-form");
const formError = document.querySelector("#form-error");
const sessionPanel = document.querySelector("#session-panel");
const questionCard = document.querySelector("#question-card");
const toast = document.querySelector("#toast");

const questionTemplates = [
  {
    type: "Multiple choice",
    prompt: "Which is the best way to explain an important idea about {topic}?",
    options: [
      "Describe the idea in your own words and give a relevant example.",
      "Repeat a sentence without checking what it means.",
      "Leave out the details that support your explanation.",
      "Change the subject before reaching a conclusion.",
    ],
    answer: "Putting an idea in your own words and using a relevant example helps show what you understand about {topic}.",
  },
  {
    type: "Short answer",
    prompt: "In your own words, explain one important idea you have learned about {topic}.",
    answer: "Try naming the idea, explaining what it means, and giving a simple example. There is more than one good way to answer this.",
  },
  {
    type: "True or false",
    prompt: "When learning about {topic}, using an example can help you explain an idea more clearly.",
    options: ["True", "False"],
    answer: "True. A relevant example makes an idea easier to understand and remember.",
  },
  {
    type: "Multiple choice",
    prompt: "You are revising {topic}. Which is the best next step if an idea feels confusing?",
    options: [
      "Break it into smaller parts and work through an example.",
      "Skip every related idea and hope it makes sense later.",
      "Memorise the words without checking what they mean.",
      "Assume it cannot be learned in a different way.",
    ],
    answer: "Breaking an idea into smaller parts and trying an example can make it more manageable.",
  },
  {
    type: "Short answer",
    prompt: "How might {topic} connect to something you have already studied?",
    answer: "Look for a shared idea, a cause-and-effect link, or a way one topic helps explain the other.",
  },
  {
    type: "Multiple choice",
    prompt: "Which question is most helpful for checking your understanding of {topic}?",
    options: [
      "Can I explain the key idea and support it with an example?",
      "Can I remember the title without thinking about the details?",
      "Can I finish without checking whether my answer makes sense?",
      "Can I avoid connecting this topic to anything I know?",
    ],
    answer: "Being able to explain a key idea and support it with an example is a strong check of understanding.",
  },
  {
    type: "True or false",
    prompt: "Comparing two examples of {topic} can help you notice what they have in common and what is different.",
    options: ["True", "False"],
    answer: "True. Comparing examples helps you spot patterns, differences, and details that matter.",
  },
  {
    type: "Short answer",
    prompt: "What is one question about {topic} that you would like to be able to answer confidently?",
    answer: "Choose a specific question. Turning a broad topic into something you can explain is a useful next step.",
  },
  {
    type: "Multiple choice",
    prompt: "What is a good way to remember an important part of {topic}?",
    options: [
      "Explain it from memory, then check what you missed.",
      "Read the same line again without pausing to think.",
      "Try to learn every detail all at once.",
      "Avoid practice until you feel completely ready.",
    ],
    answer: "Active recall, or trying to explain an idea from memory and then checking it, is a useful way to strengthen learning.",
  },
  {
    type: "Short answer",
    prompt: "Imagine teaching {topic} to a friend. What is the first thing you would tell them?",
    answer: "Start with the central idea in a sentence, then add a helpful example or detail.",
  },
  {
    type: "True or false",
    prompt: "Making a small mistake while practising {topic} can show you what to review next.",
    options: ["True", "False"],
    answer: "True. A mistake is useful feedback that can help guide your next bit of practice.",
  },
  {
    type: "Short answer",
    prompt: "Which part of {topic} feels clearest to you, and which part would you like to practise more?",
    answer: "Be honest and specific. Knowing what feels clear and what needs practice helps you plan your next study session.",
  },
];

const topicQuestionBanks = [
  {
    match: /algebra|equation|solving for x/i,
    questions: [
      {
        type: "Multiple choice",
        prompt: "Solve 3x + 5 = 20. What is x?",
        options: ["3", "5", "8", "15"],
        correctIndex: 1,
        answer: "Subtract 5 from both sides to get 3x = 15, then divide by 3. So x = 5.",
      },
      {
        type: "Short answer",
        prompt: "Solve 4x = 28. Show the step you use to find x.",
        answer: "Divide both sides by 4: x = 7.",
      },
      {
        type: "True or false",
        prompt: "The expression 2(x + 3) is equivalent to 2x + 6.",
        options: ["True", "False"],
        correctIndex: 0,
        answer: "True. Distribute 2 to both terms inside the brackets: 2 × x + 2 × 3 = 2x + 6.",
      },
      {
        type: "Multiple choice",
        prompt: "Simplify 5a - 2a + 4.",
        options: ["3a + 4", "7a + 4", "3a", "7a - 4"],
        correctIndex: 0,
        answer: "Combine the like terms 5a and -2a to get 3a. The constant 4 stays, so the result is 3a + 4.",
      },
      {
        type: "Short answer",
        prompt: "Solve x + 9 = 16. How can you check your answer?",
        answer: "Subtract 9 from both sides to get x = 7. Check by substituting: 7 + 9 = 16.",
      },
      {
        type: "True or false",
        prompt: "If 3x = 12, then x = 4.",
        options: ["True", "False"],
        correctIndex: 0,
        answer: "True. Dividing both sides of 3x = 12 by 3 gives x = 4.",
      },
    ],
  },
  {
    match: /cell biology|cells?|mitochondria/i,
    questions: [
      {
        type: "Multiple choice",
        prompt: "Which cell structure contains most of a cell's genetic information?",
        options: ["Nucleus", "Cell membrane", "Cytoplasm", "Cell wall"],
        correctIndex: 0,
        answer: "The nucleus contains most of the cell's DNA and helps direct cell activities.",
      },
      {
        type: "Short answer",
        prompt: "What is one important job of the cell membrane?",
        answer: "It controls what enters and leaves the cell.",
      },
      {
        type: "True or false",
        prompt: "Mitochondria are involved in releasing usable energy for the cell.",
        options: ["True", "False"],
        correctIndex: 0,
        answer: "True. Mitochondria are a main site of cellular respiration, which releases usable energy.",
      },
      {
        type: "Multiple choice",
        prompt: "Which structure is found in plant cells and helps them keep a firm shape?",
        options: ["Cell wall", "Nucleus", "Mitochondrion", "Cell membrane"],
        correctIndex: 0,
        answer: "The cell wall supports and strengthens plant cells.",
      },
      {
        type: "Short answer",
        prompt: "Name one structure found in plant cells that animal cells do not have, and describe its job.",
        answer: "For example, chloroplasts absorb light for photosynthesis, and a cell wall supports the cell.",
      },
      {
        type: "True or false",
        prompt: "The cytoplasm is the jelly-like material where many cell processes happen.",
        options: ["True", "False"],
        correctIndex: 0,
        answer: "True. The cytoplasm fills much of the cell and is where many chemical reactions take place.",
      },
    ],
  },
  {
    match: /world war ii|world war 2|second world war|wwii/i,
    questions: [
      {
        type: "Multiple choice",
        prompt: "In which year did World War II end?",
        options: ["1942", "1943", "1945", "1948"],
        correctIndex: 2,
        answer: "World War II ended in 1945.",
      },
      {
        type: "Short answer",
        prompt: "What was D-Day, and why was it significant?",
        answer: "D-Day was 6 June 1944, when Allied forces landed in Normandy, opening a major western front in Europe.",
      },
      {
        type: "True or false",
        prompt: "World War II ended in Europe before it ended in the Pacific.",
        options: ["True", "False"],
        correctIndex: 0,
        answer: "True. Germany surrendered in May 1945; Japan surrendered in August 1945, with the formal surrender in September.",
      },
      {
        type: "Multiple choice",
        prompt: "Which event is commonly used to mark the beginning of World War II in Europe?",
        options: [
          "Germany's invasion of Poland in 1939",
          "The D-Day landings in 1944",
          "The end of the war in 1945",
          "The Berlin Airlift in 1948",
        ],
        correctIndex: 0,
        answer: "Germany invaded Poland on 1 September 1939. Britain and France declared war shortly afterwards.",
      },
      {
        type: "Short answer",
        prompt: "Choose one group of people affected by World War II. How did the war change their lives?",
        answer: "Answers will vary. Include a specific group and a supported example of how their lives changed.",
      },
      {
        type: "True or false",
        prompt: "The Allied forces included countries such as Britain, the Soviet Union, and the United States.",
        options: ["True", "False"],
        correctIndex: 0,
        answer: "True. These countries were among the major Allied powers during the war.",
      },
    ],
  },
  {
    match: /water cycle/i,
    questions: [
      {
        type: "Multiple choice",
        prompt: "What is the process called when liquid water changes into water vapour?",
        options: ["Evaporation", "Condensation", "Precipitation", "Collection"],
        correctIndex: 0,
        answer: "Evaporation happens when liquid water gains energy and becomes water vapour.",
      },
      {
        type: "Short answer",
        prompt: "How does water in the atmosphere return to Earth's surface?",
        answer: "It falls as precipitation, such as rain, snow, or hail.",
      },
      {
        type: "True or false",
        prompt: "Condensation forms clouds as water vapour cools into tiny liquid droplets or ice crystals.",
        options: ["True", "False"],
        correctIndex: 0,
        answer: "True. Cooling water vapour condenses into droplets or ice crystals that can form clouds.",
      },
      {
        type: "Multiple choice",
        prompt: "What is the main energy source that drives evaporation in the water cycle?",
        options: ["The Sun", "The Moon", "Earth's magnetic field", "Ocean tides alone"],
        correctIndex: 0,
        answer: "Energy from the Sun warms surface water and drives evaporation.",
      },
      {
        type: "Short answer",
        prompt: "Describe how water can travel from the ocean to a cloud and back to land.",
        answer: "Sunlight evaporates ocean water; it cools and condenses into clouds, then falls as precipitation.",
      },
      {
        type: "True or false",
        prompt: "Water can move through the water cycle without disappearing from Earth.",
        options: ["True", "False"],
        correctIndex: 0,
        answer: "True. Water changes state and location as it cycles through Earth's systems.",
      },
    ],
  },
  {
    match: /fractions?|decimals?/i,
    questions: [
      {
        type: "Multiple choice",
        prompt: "What is 3/4 written as a decimal?",
        options: ["0.25", "0.5", "0.75", "1.25"],
        correctIndex: 2,
        answer: "3 ÷ 4 = 0.75.",
      },
      {
        type: "Short answer",
        prompt: "Simplify the fraction 6/8.",
        answer: "Divide the numerator and denominator by 2: 6/8 = 3/4.",
      },
      {
        type: "True or false",
        prompt: "0.6 is equivalent to 3/5.",
        options: ["True", "False"],
        correctIndex: 0,
        answer: "True. 3 divided by 5 is 0.6.",
      },
      {
        type: "Multiple choice",
        prompt: "What is 1/2 + 1/4?",
        options: ["2/6", "2/4", "3/4", "1/8"],
        correctIndex: 2,
        answer: "Convert 1/2 to 2/4, then add: 2/4 + 1/4 = 3/4.",
      },
      {
        type: "Short answer",
        prompt: "Write 0.35 as a fraction in its simplest form.",
        answer: "0.35 = 35/100. Divide both by 5 to get 7/20.",
      },
      {
        type: "True or false",
        prompt: "The fraction 2/3 is greater than 1/2.",
        options: ["True", "False"],
        correctIndex: 0,
        answer: "True. For example, 2/3 is about 0.67 and 1/2 is 0.5.",
      },
    ],
  },
];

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
  }[difficulty];
}

function makeQuestions(topic, types, count) {
  const topicBank = topicQuestionBanks.find((bank) => bank.match.test(topic));
  const available = [
    ...(topicBank ? topicBank.questions.filter((question) => types.includes(question.type)) : []),
    ...questionTemplates.filter((question) => types.includes(question.type)),
  ];
  const questions = [];
  for (let index = 0; index < count; index += 1) {
    const template = available[index % available.length];
    questions.push({
      ...template,
      prompt: template.prompt.replaceAll("{topic}", escapeHtml(topic)),
      answer: template.answer.replaceAll("{topic}", escapeHtml(topic)),
      options: template.options ? [...template.options] : null,
    });
  }
  return questions;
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
          <span>${option}</span>
        </button>
      `).join("")}
    </div>`;
  }

  questionCard.innerHTML = `
    <div class="question-meta">
      <span class="question-type-badge">${question.type}</span>
      <span>Question ${questionIndex}</span>
    </div>
    <p class="question-prompt">${question.prompt}</p>
    ${answerMarkup}
    <div class="answer-reveal hidden" id="answer-reveal"><strong>Answer</strong>${question.answer}</div>
  `;
  questionCard.querySelectorAll(".answer-option").forEach((button) => {
    button.addEventListener("click", () => {
      questionCard.querySelectorAll(".answer-option").forEach((option) =>
        option.classList.remove("selected", "correct", "incorrect")
      );
      button.classList.add("selected");
      const correctIndex = question.correctIndex ?? 0;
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
      revealButton.textContent = "Hint revealed ✓";
    });
  }
  updateProgress();
}

function revealAnswer() {
  questionCard.querySelector("#answer-reveal").classList.remove("hidden");
}

function createStudySet(event) {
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
  activeSet = { topic, yearLevel, difficulty, types, count, questions: makeQuestions(topic, types, count) };
  currentQuestion = 0;
  answered = new Set();
  document.querySelector("#session-title").textContent = `${topic} practice`;
  document.querySelector("#session-subtitle").textContent =
    `${yearLevel} · ${getDifficultyDescription(difficulty)} difficulty`;
  document.querySelector("#save-button").classList.remove("saved");
  document.querySelector("#save-button span").textContent = "Save set";
  renderQuestion();
  sessionPanel.classList.remove("hidden");
  sessionPanel.scrollIntoView({ behavior: "smooth", block: "start" });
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
  questionCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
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
  document.querySelector("#create-session").scrollIntoView({ behavior: "smooth", block: "start" });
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
