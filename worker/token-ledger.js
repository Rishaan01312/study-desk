const MAX_HEARTS = 5;
const STARTING_HINTS = 5;
const PACKS = {
  hints: { 1: 5, 5: 22, 10: 40 },
  hearts: { 1: 8, refill: 35 },
  streakFreezes: { 1: 35, 3: 99 },
  streakRepairs: { 1: 49, 3: 140 },
  darkTheme: { 1: 25 },
};

function initialWallet() {
  return {
    tokens: 0,
    hints: STARTING_HINTS,
    hearts: MAX_HEARTS,
    streakFreezes: 0,
    streakRepairs: 0,
    darkThemeUnlocked: false,
    locked: false,
    lockReason: "",
    libraryImported: false,
    sets: {},
    attempts: {},
    rewarded: {},
  };
}

export class TokenLedger {
  constructor(state) {
    this.state = state;
    this.queue = Promise.resolve();
  }

  async read() {
    return { ...initialWallet(), ...(await this.state.storage.get("wallet")) };
  }

  fetch(request) {
    const pending = this.queue.then(() => this.handle(request));
    this.queue = pending.then(() => undefined, () => undefined);
    return pending;
  }

  async handle(request) {
    const url = new URL(request.url);
    const wallet = await this.read();
    let body = {};
    if (request.method === "POST") {
      try { body = await request.json(); } catch { return Response.json({ error: "Invalid JSON." }, { status: 400 }); }
    }

    if (wallet.locked && url.pathname !== "/wallet") {
      return Response.json({ error: "This wallet is locked pending an appeal review.", locked: true, reason: wallet.lockReason }, { status: 423 });
    }

    if (url.pathname === "/wallet" && request.method === "POST") {
      return Response.json(this.publicWallet(wallet));
    }

    if ((url.pathname === "/register-set" || url.pathname === "/register-library") && request.method === "POST") {
      const isLibraryImport = url.pathname === "/register-library";
      const sets = isLibraryImport ? body.sets : [body];
      if (!Array.isArray(sets) || !sets.length || sets.length > 1000) {
        return Response.json({ error: "Invalid question set." }, { status: 400 });
      }
      const isFirstLibraryImport = isLibraryImport && wallet.libraryImported !== true;
      const registered = [];
      for (const set of sets) {
        if (typeof set.setId !== "string" || !set.setId || !Array.isArray(set.questions) || set.questions.length < 1 || set.questions.length > 100) {
          return Response.json({ error: "Invalid question set." }, { status: 400 });
        }
        const canonicalQuestions = set.questions.map((question) => ({
          type: question.type,
          prompt: question.prompt.trim(),
          answer: question.answer.trim(),
          options: question.options.map((option) => option.trim()),
          acceptedAnswers: question.acceptedAnswers.map((answer) => answer.trim()),
        }));
        const existing = wallet.sets[set.setId];
        if (!existing && isLibraryImport && !isFirstLibraryImport) {
          return Response.json({ error: "The saved library has already been imported." }, { status: 403 });
        }
        if (!existing && isLibraryImport && Object.keys(wallet.sets).length >= 1000) {
          return Response.json({ error: "The saved library is too large to import securely." }, { status: 400 });
        }
        if (!existing && !isLibraryImport && wallet.libraryImported === true && body.source !== "generated") {
          return Response.json({ error: "Only sets created by the secure generator can be added after library import." }, { status: 403 });
        }
        if (existing && JSON.stringify(existing) !== JSON.stringify(canonicalQuestions)) {
          wallet.locked = true;
          wallet.lockReason = "A saved question set no longer matches its secure copy. This confirms a change to the set, but does not determine why it changed.";
          await this.save(wallet);
          return Response.json({ error: wallet.lockReason, locked: true, reason: wallet.lockReason }, { status: 423 });
        }
        if (!existing) wallet.sets[set.setId] = canonicalQuestions;
        registered.push({ id: set.id || set.setId, setId: set.setId });
      }
      if (isFirstLibraryImport) wallet.libraryImported = true;
      await this.save(wallet);
      return Response.json({ sets: registered });
    }

    if (url.pathname === "/start" && request.method === "POST") {
      if (!wallet.sets[body.setId]) return Response.json({ error: "This set is not registered for this wallet." }, { status: 404 });
      if (Object.keys(wallet.attempts).length >= 200) {
        const oldestAttemptId = Object.keys(wallet.attempts)[0];
        delete wallet.attempts[oldestAttemptId];
      }
      const attemptId = crypto.randomUUID();
      wallet.attempts[attemptId] = { setId: body.setId, answered: {} };
      await this.save(wallet);
      return Response.json({ attemptId, questionCount: wallet.sets[body.setId].length });
    }

    if (url.pathname === "/question" && request.method === "POST") {
      const attempt = wallet.attempts[body.attemptId];
      if (!attempt || !Number.isInteger(body.index) || body.index < 0) return Response.json({ error: "Invalid quiz attempt." }, { status: 404 });
      const question = wallet.sets[attempt.setId]?.[body.index];
      if (!question) return Response.json({ error: "Question not found." }, { status: 404 });
      if (Object.hasOwn(attempt.answered, body.index)) return Response.json({ error: "This question has already been checked." }, { status: 409 });
      return Response.json({ question });
    }

    if (url.pathname === "/score" && request.method === "POST") {
      const attempt = wallet.attempts[body.attemptId];
      const questions = attempt && wallet.sets[attempt.setId];
      if (!attempt || !questions || !Number.isInteger(body.index) || body.index < 0 || body.index >= questions.length || typeof body.correct !== "boolean") {
        return Response.json({ error: "Invalid quiz answer." }, { status: 400 });
      }
      if (Object.hasOwn(attempt.answered, body.index)) return Response.json({ error: "This question has already been checked." }, { status: 409 });
      attempt.answered[body.index] = body.correct;
      let awarded = false;
      const rewardKey = `${attempt.setId}:${body.index}`;
      if (body.correct && !wallet.rewarded[rewardKey]) {
        wallet.rewarded[rewardKey] = true;
        wallet.tokens += 1;
        awarded = true;
      }
      await this.save(wallet);
      return Response.json({ ...this.publicWallet(wallet), correct: body.correct, awarded });
    }

    if (url.pathname === "/purchase" && request.method === "POST") {
      const cost = PACKS[body.resource]?.[body.quantity];
      if (!Number.isInteger(cost)) return Response.json({ error: "Invalid shop pack." }, { status: 400 });
      if (wallet.tokens < cost) return Response.json({ error: "You do not have enough tokens." }, { status: 409 });
      if (body.resource === "hearts" && body.quantity !== "refill" && wallet.hearts >= MAX_HEARTS) {
        return Response.json({ error: "Your hearts are already full." }, { status: 409 });
      }
      if (body.resource === "darkTheme" && wallet.darkThemeUnlocked) return Response.json({ error: "Dark theme is already unlocked." }, { status: 409 });
      wallet.tokens -= cost;
      if (body.resource === "hints") wallet.hints += body.quantity;
      if (body.resource === "hearts" && body.quantity === "refill") wallet.hearts = MAX_HEARTS;
      else if (body.resource === "hearts") wallet.hearts = Math.min(MAX_HEARTS, wallet.hearts + body.quantity);
      if (body.resource === "streakFreezes") wallet.streakFreezes += body.quantity;
      if (body.resource === "streakRepairs") wallet.streakRepairs += body.quantity;
      if (body.resource === "darkTheme") wallet.darkThemeUnlocked = true;
      await this.save(wallet);
      return Response.json(this.publicWallet(wallet));
    }

    return Response.json({ error: "Not found." }, { status: 404 });
  }

  publicWallet(wallet) {
    return {
      tokens: wallet.tokens,
      hints: wallet.hints,
      hearts: wallet.hearts,
      streakFreezes: wallet.streakFreezes,
      streakRepairs: wallet.streakRepairs,
      darkThemeUnlocked: wallet.darkThemeUnlocked,
      locked: wallet.locked === true,
      lockReason: wallet.lockReason || "",
    };
  }

  async save(wallet) {
    await this.state.storage.put("wallet", wallet);
  }
}
