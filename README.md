# Study Desk

Study Desk makes practice questions from the topic, year level, difficulty, question types, and question count selected in the form.

Question generation runs through Cloudflare Workers AI. No Google AI Studio account or AI API key is needed. The Workers Free plan includes 10,000 Neurons each day. When that allowance is used up, requests stop until it resets. A Workers Paid plan charges for usage above the free allowance.

The selected topic and study settings are sent to Cloudflare to generate a set. Do not enter personal information as a topic.

## Set up question generation

1. Create a free account at [Cloudflare](https://dash.cloudflare.com/sign-up) and verify your email address. Cloudflare requires a verified email before you can deploy Workers.
2. Install the [Node.js LTS version](https://nodejs.org/en/download), then open PowerShell in this project folder and install Wrangler:

   ```powershell
   npm install --global wrangler
   ```

   If you installed Node with `fnm` and PowerShell says `npm` is not recognized, activate Node in that same PowerShell window first:

   ```powershell
   fnm env --use-on-cd --shell powershell | Out-String | Invoke-Expression
   fnm use 26
   node -v
   npm -v
   ```

   Then run the Wrangler install command again. Continue using this PowerShell window for the next steps.

3. Sign Wrangler in to the Cloudflare account you created in step 1:

   ```powershell
   wrangler login
   ```

   Press Enter. A browser page should open. Sign in to Cloudflare if asked, select your account if you have more than one, and approve Wrangler's request to access the account. When the browser says it is done, return to PowerShell and wait for the successful login message. If a browser page does not open automatically, copy the login URL shown in PowerShell into your browser and finish the same approval steps. Keep using this PowerShell window.

4. Deploy the question service:

   ```powershell
   wrangler deploy
   ```

5. In `config.js`, set the endpoint to the Worker URL from the deploy output:

   ```js
   window.STUDY_QUESTION_API = "https://study-desk-question-api.study-desk-quiz.workers.dev/api/questions";
   ```

   This URL is public and is not a secret. You do not need to redeploy the Worker after changing `config.js`.

6. Save the project files to GitHub. In PowerShell, from the project folder, run:

   ```powershell
   git add .gitignore README.md app.js config.js index.html styles.css worker/index.js wrangler.toml
   git commit -m "Connect study questions to Workers AI"
   git push origin main
   ```

7. Turn on GitHub Pages:
   - Open the `study-desk` repository on GitHub.
   - Select **Settings**, then **Pages**.
   - Under **Build and deployment**, choose **Deploy from a branch**.
   - Choose branch **main** and folder **/(root)**, then select **Save**.

8. Wait for GitHub Pages to finish publishing. Your site address should be `https://rishaan01312.github.io/study-desk/`. The Worker already allows the `https://rishaan01312.github.io` origin. If your GitHub Pages address uses a different account name or custom domain, update `ALLOWED_ORIGINS` in `wrangler.toml` and run `wrangler deploy` again.

The Worker applies an approximate limit of 10 requests per minute per IP address in each Cloudflare location. Cloudflare's daily free AI allowance is shared across your Cloudflare account.
