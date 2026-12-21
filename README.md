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

## Pages
`/` home · `/create` · `/templates` · `/features` · `/help` (has a connection check) · `/about` · `/privacy` · `/terms` · `/signin` · `/dashboard` · `/<name>` chatbot · `/<name>?embed=1` embeddable chat.
If chats fail, open `https://YOUR-API.onrender.com/api/diag` in a browser: it shows whether the database and Gemini key are set.

## Learning from files
Files are kept in Firestore (no Storage bucket or Blaze plan needed). `POST /api/bots/:slug/files` (owner only) takes the upload (max 250 MB, 50 files per chatbot), streams it into Firestore in 800 KB parts under `bots/{slug}/files/{id}/parts`, answers 202, then reads it in the background: text files streamed, Word with mammoth, PDFs from their text layer (unpdf) and by Gemini when scanned, images by Gemini (over 15 MB via the Gemini Files API). The text is saved in ~3,000 character pieces under `bots/{slug}/chunks` (up to 8M characters per chatbot, `MAX_CHARS_PER_BOT`); each chat question pulls the best-matching pieces into the prompt. `GET /api/bots/:slug/files` lists status, `DELETE /api/bots/:slug/files/:id` removes the file, its parts and its text. Deleting a chatbot deletes all of it. Firestore free quota is 1 GiB stored, so originals count against it.
Files are not stored. Only the text you keep in the chatbot's content box is saved. (Backblaze B2 is only needed if you later want to keep the original files.)
