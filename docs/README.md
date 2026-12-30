# Study Desk

**An AI-powered study set generator, quiz app, and progress tracker.**

Built with vanilla HTML, CSS, and JavaScript, backed by a **Cloudflare Worker** powered by **Workers AI**—with **NZ English** spelling and terminology throughout.

---

## Features

### Study Sets & AI Question Generation
- **Custom topics:** Choose any topic across three difficulty levels (*Gentle*, *Steady*, *Stretch*).
- **5–100 questions per set:** Automatically batched in parallel for fast, reliable generation of large sets.
- **6 question styles:**
  - **Multiple choice**
  - **Short answer**
  - **True or false**
  - **Fill in the blank**
  - **Flashcards** — Interactive 3D-flip cards (self-graded; excluded from token awards)
  - **Maths practice** — Automatically detected by AI, with interactive blank boxes and stacked column arithmetic for `+` and `-`
- **Instant explanations:** Concise 1-sentence explanations shown in answer feedback and mistake reviews.
- **Semantic AI marking:** Evaluates written answers for meaning—accepting equivalent wording, synonyms, and alternate phrasings.
- **NZ English validation:** Automatically enforces New Zealand spelling and phrasing across questions, hints, options, and explanations.

### Quizzes & Productivity
- **Keyboard shortcuts:** Navigate hands-free with `1`–`4` or `A`–`D` (multiple choice), `T`/`F` (true or false), `Space` to flip and `1`/`←` or `2`/`→` (flashcards), `H` (hint), and `Enter` (continue).
- **Read aloud:** Toggle browser speech synthesis (`en-NZ`) in the quiz header to hear prompts, column maths equations, and options.
- **Skip, Flag & Retry controls:** Skip tough questions without losing a heart, flag them for post-quiz review, and immediately retry missed or flagged questions from the Results page.
- **Shuffle mode:** Toggle **Shuffle** in the My Sets toolbar to randomise question order and multiple-choice options when starting a quiz (saved across sessions).
- **Printable study sets:** Clean print preview paired with a separate answer key page.
- **My Sets library:** Search, filter by difficulty, sort, view per-set mastery stats (best score and last practised date), remix sets, export individual sets / import JSON, and edit or delete questions in place.

### Progress, Resources & Shop
- **Daily streaks & activity calendar:** Track consistency and unlock gemstone badges at daily milestones (`4`, `10`, `30`, `50`, `70`, `100` questions/day).
- **Hearts, Hints & Tokens:**
  - Start with **5 hearts** (regenerates 1 heart every 25 minutes, catching up automatically while closed) and **5 hints**.
  - Earn **`+1 token`** for every correct non-flashcard answer.
- **Token Shop:** Spend tokens on extra hints, heart refills, streak freezes (auto-applied on missed days), clickable streak repairs on the calendar, and **Dark theme**.
- **Client-side integrity checks:** Monitors for suspicious token balance changes and pauses access pending review.

---
## Licence & Usage

**All Rights Reserved.** See the [LICENSE](../LICENSE.md) file for the full terms.

- **Allowed:** Using the official hosted app for personal, educational study, sharing links to it, and recommending it to others.
- **Not allowed:** Copying, cloning, forking, modifying, remixing, re-hosting, or redistributing any source code, design, prompts, or assets (manually or with AI/automated tools), scraping or calling the backend API directly, or tampering with tokens, storage, or security controls.

> *Built with AI assistance*