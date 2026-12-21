# MakeAI
Make chatbots from your own content and publish them at `makeai.com/<name>`. Part of the Make family.

    Browser -> Firebase Hosting (static site, web/)
            -> Render free web service (Express API, server/)
            -> Firestore (bots) + Firebase Auth (Google sign-in) + Gemini API (answers)

## Run locally
    npm run install:all
    cd server && cp .env.example .env   # fill in, then: node --env-file=.env server.js
    cd web && echo VITE_API_BASE_URL=http://localhost:8787 > .env.local && npm run dev

## Deploy (same steps as MakeTransfer)
1. **Backend**: push to Git. Render > New > Blueprint (reads `render.yaml`). Env vars: `GEMINI_API_KEY`,
   `FIREBASE_SERVICE_ACCOUNT` (key JSON of the SAME Firebase project as `web/src/firebase-config.json`), `ORIGIN`
   (site URLs, comma separated, e.g. `https://makeai.web.app,https://makeai.com`).
   If your Render URL is not `https://makeai-api.onrender.com`, edit `web/.env.production`.
2. **Auth**: Firebase console > Authentication > Sign-in method > enable Google; Settings > Authorized domains > add
   your `*.web.app` domain and `makeai.com`.
3. **Site**: Firebase project `makebytechd`, hosting site `makeai` (https://makeai.web.app). `npm run deploy:web` builds `web/` and deploys to it.
   First time only: `firebase hosting:sites:create makeai --project makebytechd` (skip if it exists).
   Auth > Authorized domains must include `makeai.web.app` (and `makeai.firebaseapp.com` if you use it).
4. **Domain**: Firebase console > Hosting > Add custom domain > makeai.com.

## Notes
- `web/src/firebase-config.json` is MakeTransfer's public web config (project `makebytechd`). Replace it if MakeAI uses another project.
- Render free services sleep after ~15 min idle. The server pings itself and the site pings it while a tab is open.
  The free plan has ~750 instance hours per month shared by ALL your free Render services.
- Slugs like `dashboard`, `api`, `edit`, `signin` are reserved (see `server/server.js`).
- Next: file upload (PDF/TXT) stored in Backblaze B2, so chatbots can learn from documents.

## Pages
`/` home · `/create` · `/templates` · `/features` · `/help` (has a connection check) · `/about` · `/privacy` · `/terms` · `/signin` · `/dashboard` · `/<name>` chatbot · `/<name>?embed=1` embeddable chat.
If chats fail, open `https://YOUR-API.onrender.com/api/diag` in a browser: it shows whether the database and Gemini key are set.

## Learning from files
`POST /api/extract` reads uploads: text files in the browser, Word with mammoth, PDFs and images with Gemini (also reads scans). Files up to 250 MB (and ZIPs up to 250 MB, streamed in the browser). PDFs, Word and text are read in the browser; only scanned PDFs and photos (max 14 MB, Gemini limit) use this endpoint.
Files are not stored. Only the text you keep in the chatbot's content box is saved. (Backblaze B2 is only needed if you later want to keep the original files.)

## Published chatbot pages
`/<name>` is a standalone page: no MakeAI header or menu, its own tab title and icon (bot's first letter), light/dark switch, and a small "Made with MakeAI" credit.
Owners can add "How should it behave?" instructions (for example "You are a friendly tutor for Class 6").
