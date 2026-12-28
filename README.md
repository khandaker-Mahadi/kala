# Sara AI Backend

This folder is the Vercel project root. Vercel detects the Express application exported by `src/app.js`; `src/local-server.js` is for local development only.

## Required Vercel environment variables

- `DEEPSEEK_API_KEY`: newly generated OpenCode inference key.
- `DEFAULT_PROVIDER`: `deepseek`.
- `ALLOWED_ORIGINS`: exact GitHub Pages origin, such as `https://your-user.github.io` (no repository path or trailing slash).

Optional: `GEMINI_API_KEY`, `GEMINI_FAST_MODEL`, `GEMINI_THINKING_MODEL`, `RATE_LIMIT_WINDOW_MS`, and `RATE_LIMIT_MAX`.

Never commit `.env` or put provider keys in the frontend. See the root `README.md` for complete deployment instructions.

## Local development

```bash
npm install
cp .env.example .env
npm run dev
```

Health check: `http://localhost:3000/api/health`.
