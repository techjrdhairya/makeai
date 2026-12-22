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
1. **Backend**: push to Git. Render > New > Blueprint (reads `render.yaml`). Env vars (`GEMINI_API_KEY` is no longer needed: each chatbot owner adds their own key; owners' keys are stored encrypted using your service account. Only if you set `KEY_SECRET` BEFORE the first key is saved, it is used instead, and it must never change afterwards):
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
The text box (up to 200,000 characters) is saved on the chatbot. Text read from files is NOT put in the box: the browser sends it (`POST /api/bots/:slug/files`, in slices) and the server saves it in ~3,000 character pieces under `bots/{slug}/chunks` (up to 5,000,000 characters per chatbot, 100 files). Each chat question gets all of it while the files total under 150,000 characters, otherwise the best-matching pieces plus the start of every file. Owners can list and remove files when editing (`GET/DELETE /api/bots/:slug/files`). The original files themselves are not stored.

## Published chatbot pages
`/<name>` is a standalone page: no MakeAI header or menu, its own tab title and icon (bot's first letter), light/dark switch, and a small "Made with MakeAI" credit.
Owners can add "How should it behave?" instructions (for example "You are a friendly tutor for Class 6").

## Searching big libraries (server/kb.js)
Up to 150,000 characters of uploaded text is given to the AI whole. Above that, each question gets the list of all files (grouped by folder, usually chapters)
plus the best-matching passages (BM25 ranking; the file name is searchable and "L-6" / "lesson 6" / "chapter 6" boosts that chapter), about 25,000 characters in total.
ZIP uploads keep the folder in each file name ("Chapter 6 - ... › ebook.pdf") and are read in natural order.
