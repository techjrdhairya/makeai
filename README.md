# MakeAI

Make chatbots from your own content and publish them at `makeai.com/<name>`.

- `web/`    React + Tailwind v4 frontend using the Make Brand Kit → **Firebase Hosting**
- `server/` Express API (bots in Firestore, chat via Gemini API) → **Render**

## Local run
```
cd server && npm i && cp .env.example .env   # fill it in, then: node --env-file=.env server.js
cd web && npm i && cp .env.example .env && npm run dev
```

## Deploy
1. **Firebase**: create a project, enable Firestore (production mode, no client rules needed, only the server touches it).
   Project settings → Service accounts → Generate key → paste the JSON (one line) into `FIREBASE_SERVICE_ACCOUNT`.
2. **Render**: New → Blueprint → this repo (uses `render.yaml`). Set the 3 secret env vars. `ORIGIN` = your site URL(s).
3. **Frontend**: in `web/.env` set `VITE_API_URL=https://makeai-api.onrender.com`, then
   `cd web && npm run build && cd .. && npx firebase-tools deploy --only hosting`.
4. **Domain**: Firebase console → Hosting → Add custom domain → `makeai.com`.

`makeai.com/good` works because Firebase rewrites every path to `index.html`; the app reads the path as the chatbot name.
Reserved words (`api`, `login`, `dashboard`…) are blocked in `server/server.js` so they stay free for site pages.
