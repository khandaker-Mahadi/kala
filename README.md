# Sara AI — GitHub Pages + Vercel

This project is separated into two deployable parts:

```text
Sara-AI/
├── frontend/                 # Static mobile-first Sara AI app (GitHub Pages)
│   ├── index.html
│   ├── api-config.js         # Paste your Vercel URL here after deployment
│   └── .nojekyll
├── backend/                  # Express API (Vercel)
│   ├── src/
│   │   ├── app.js            # Exported Express app (Vercel entry)
│   │   ├── local-server.js   # Local development server
│   │   ├── ai.js             # DeepSeek/OpenCode + Gemini providers
│   │   └── routes.js         # /api/health, /api/models, /api/chat
│   ├── package.json
│   └── .env.example
└── .github/workflows/
    └── deploy-pages.yml      # Publishes only the frontend folder
```

## Before deployment — API key safety

The ZIP you supplied contained a credential in its example environment file. It has been removed from this project. **Revoke that old key and create a new one before deploying.** Do not reuse the exposed key. Never put provider keys in `frontend/`, `api-config.js`, GitHub Pages, or an APK.

## 1. Push the project to GitHub

1. Extract this folder and create a new GitHub repository.
2. Upload the contents of `Sara-AI/` to the repository root (do not upload the outer ZIP folder as another nested folder).
3. Use `main` as the default branch, or update the workflow branch name in `.github/workflows/deploy-pages.yml` to match your branch.

## 2. Deploy the frontend on GitHub Pages

1. Open the repository's **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.
3. Open the **Actions** tab and allow the `Deploy Sara AI to GitHub Pages` workflow to finish.
4. GitHub will show the published website URL, usually in this form:

   `https://YOUR-GITHUB-USERNAME.github.io/YOUR-REPOSITORY/`

The workflow publishes only `frontend/`; the backend source and environment examples are not copied into the website.

## 3. Deploy the backend on Vercel

1. In Vercel, choose **Add New → Project** and import the same GitHub repository.
2. In the project setup, set **Root Directory** to `backend`.
3. Keep the detected Express framework settings. No frontend build command or output directory is needed.
4. Deploy once. Vercel detects the exported Express app in `backend/src/app.js`.
5. In **Project → Settings → Environment Variables**, add:

   | Variable | Value |
   |---|---|
   | `DEEPSEEK_API_KEY` | Your new OpenCode API key |
   | `DEFAULT_PROVIDER` | `deepseek` |
   | `ALLOWED_ORIGINS` | `https://YOUR-GITHUB-USERNAME.github.io` |

   `ALLOWED_ORIGINS` must be the website's **origin only**: protocol + hostname, with no repository path and no trailing slash. If you use a custom domain, add that origin too, comma-separated.

6. Save the variables and redeploy the Vercel project.

Optional Gemini setup: add `GEMINI_API_KEY` and set `DEFAULT_PROVIDER=gemini`. You can keep DeepSeek as the default and leave Gemini unset.

## 4. Connect the frontend to Vercel

1. Open `frontend/api-config.js`.
2. Replace `https://YOUR-VERCEL-PROJECT.vercel.app` with the actual Vercel deployment URL. Keep the quotes and do not add `/api` to the end.
3. Commit and push the change to GitHub. The Pages workflow will publish the updated frontend.

Example:

```js
window.SARA_CONFIG = Object.freeze({
  apiBaseUrl: "https://sara-ai-api.vercel.app",
});
```

## 5. Verify the deployment

Open these URLs in your browser (replace the domain):

- `https://YOUR-VERCEL-PROJECT.vercel.app/` — backend service response
- `https://YOUR-VERCEL-PROJECT.vercel.app/api/health` — API status and provider configuration
- `https://YOUR-VERCEL-PROJECT.vercel.app/api/models` — available model presets

On `/api/health`, check that `providers.deepseek` is `true`. Then open your GitHub Pages website and send Sara a test message. The Fast and Think options call the real backend; they are no longer demo-only local replies. Regenerate also sends a new request to the API.

## 6. Make the APK

After the GitHub Pages website is live and connected to the Vercel URL, copy the complete GitHub Pages website URL into your URL-to-APK builder. Choose an Android WebView/website app with internet access enabled. Keep the Vercel API URL configured in `frontend/api-config.js`; do not enter provider API keys into the APK builder.

## Local backend testing

Requires Node.js 22.x.

```bash
cd backend
npm install
cp .env.example .env
```

Put your new key into `backend/.env`, then run:

```bash
npm run dev
```

The backend listens at `http://localhost:3000` by default. Test:

```bash
curl http://localhost:3000/api/health
curl http://localhost:3000/api/models
```

To test the frontend locally, serve the `frontend/` folder with any static web server and set `ALLOWED_ORIGINS` to that local origin in `backend/.env`.

## Configuration notes

- `DEEPSEEK_BASE_URL` and `DEEPSEEK_ENDPOINT_PATH` default to OpenCode's OpenAI-compatible chat-completions endpoint.
- Fast and Think map to the configured DeepSeek model IDs. Confirm your OpenCode account/key can call those models from an external app; an OpenCode free-only model may reject external API calls.
- The DeepSeek provider does not perform live web search in this minimal backend. Gemini can use Google Search grounding when Gemini is selected and configured.
- Real image generation, speech transcription, and synced chat storage are not implemented in this minimal version. The existing image/voice controls should not be treated as those features being fully backed by the API.
- API rate limiting is in-process. For a high-traffic public product, move rate-limit storage to a shared Redis-compatible store and add authentication/abuse controls.

## Troubleshooting

**Browser says it cannot reach the backend:** check `frontend/api-config.js`, confirm the Vercel deployment is ready, and verify `ALLOWED_ORIGINS` exactly matches the GitHub Pages origin.

**`/api/health` says DeepSeek is not configured:** add `DEEPSEEK_API_KEY` in Vercel Environment Variables, then redeploy.

**Chat gives a provider authentication/model error:** make sure the key is newly created, enabled for external inference use, and has access to the model IDs in Vercel's `DEEPSEEK_FAST_MODEL` and `DEEPSEEK_THINKING_MODEL` settings.

**GitHub Pages does not update:** check the latest workflow run under the repository's Actions tab and make sure Pages source is set to GitHub Actions.
