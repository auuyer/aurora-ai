# Aurora AI — A Multi-Persona AI Tutor

A full-stack, Claude-style chat application powered by NVIDIA's hosted
inference API (build.nvidia.com). Built as a B.Tech CS final-year project.

**Live features:** streaming responses (word-by-word, like Claude/ChatGPT), full
Markdown + syntax-highlighted code rendering, persistent multi-conversation
history with a sidebar, and a soft, premium light/dark theme.

**USP — Multi-Persona Tutor:** instead of one generic chatbot, Aurora ships with
four distinct AI personas, each with its own system prompt, teaching style, and
accent color:

| Persona | Role | Behaviour |
|---|---|---|
| **Aurora** | General Assistant | Balanced, well-structured answers on anything |
| **Aurora Math** | Math Tutor | Never skips to the answer — always explains step-by-step, points out mistakes in your working |
| **Aurora Code** | Code Mentor | Reviews/debugs code, explains complexity & edge cases, clean idiomatic snippets |
| **Aurora Science** | Science Expert | Explains with an intuitive analogy first, then the precise technical detail |

Switching personas mid-project (top bar) changes how the *same* underlying
model responds — this is what you should demo and explain in your viva.

---

## 1. Architecture

```
┌─────────────────────┐        HTTPS (SSE stream)        ┌──────────────────────┐
│   React Frontend      │  ─────────────────────────────▶  │  Node/Express Backend │
│   (Vite, port 5173)   │  ◀─────────────────────────────  │  (Node/Express)       │
│                        │      streamed text chunks         │                        │
│ - Chat UI, Markdown    │                                    │ - Holds NVIDIA_API_KEY│
│ - localStorage history │                                    │ - Builds persona      │
│ - Theme + persona state│                                    │   system prompt        │
└─────────────────────┘                                    └──────────┬────────────┘
                                                                        │ HTTPS (SSE)
                                                                        ▼
                                                          ┌──────────────────────────┐
                                                          │  NVIDIA Integrate API      │
                                                          │  /v1/chat/completions       │
                                                          │  (OpenAI-compatible)         │
                                                          └──────────────────────────┘
```

**Why a backend at all?** The NVIDIA API key must never be shipped to the
browser — anyone could read it from dev tools and use up your quota. The
Express server keeps the key server-side and streams the model's response
back to the browser over Server-Sent Events (SSE), which is what gives Aurora
its smooth, word-by-word "typing" effect.

---

## 2. Project structure

```
aurora-ai/
├── netlify.toml            Netlify build config (used when you deploy)
├── netlify/functions/       Serverless version of the backend, for Netlify deploys
│   ├── chat.mjs              Streaming NVIDIA proxy at /api/chat
│   ├── health.mjs             Health check at /api/health
│   └── personas.mjs            Same 4 persona prompts, ESM version
├── backend/                 Express version, for local dev without Netlify CLI
│   ├── server.js         Express server, /api/chat streaming proxy
│   ├── personas.js        The 4 persona system prompts (the USP)
│   ├── package.json
│   └── .env.example        Copy to .env and add your NVIDIA key
└── frontend/
    ├── src/
    │   ├── App.jsx                Main state + streaming orchestration
    │   ├── index.css              Design tokens, light/dark theme, layout
    │   ├── components/
    │   │   ├── Sidebar.jsx        Conversation history
    │   │   ├── PersonaPicker.jsx  Persona switcher pills
    │   │   ├── ThemeToggle.jsx    Light/dark toggle
    │   │   ├── MessageBubble.jsx  Markdown + code-block rendering
    │   │   ├── EmptyState.jsx     Per-persona welcome + suggestions
    │   │   └── Composer.jsx       Auto-resizing input + send/stop button
    │   └── lib/
    │       ├── api.js             Fetch + ReadableStream client for SSE
    │       ├── storage.js         localStorage persistence
    │       └── personas.js        Frontend persona metadata (colors, icons)
    └── package.json
```

---

## 3. Setup (step by step)

### Prerequisites
- [Node.js](https://nodejs.org) v18 or later (check with `node -v`)
- A free NVIDIA API key from **https://build.nvidia.com**
  (sign in, open any model page such as `google/gemma-3n-e2b-it`, and click
  "Get API Key" — no credit card needed for the free tier)

### 3.1 Backend

```bash
cd backend
npm install
cp .env.example .env
```

Open `.env` and paste your key:

```
NVIDIA_API_KEY=your_actual_key_here
```

Start the server:

```bash
npm start
```

You should see:
```
✨ Aurora AI backend running at http://localhost:<PORT>
```

### 3.2 Frontend (in a second terminal)

```bash
cd frontend
npm install
npm run dev
```

Open the printed URL (usually **http://localhost:5173**) in your browser.

That's it — both servers need to keep running while you use the app.

---

## 4. Deploying to Netlify

This project is already set up to deploy as a single Netlify site: the React
app builds as static files, and `/api/chat` + `/api/health` are served by two
Netlify Functions in `netlify/functions/` (a serverless, no-server-to-manage
version of the same streaming proxy logic in `backend/server.js`). You do
**not** need the `backend/` Express server for deployment — it's only there
for local development if you'd rather not install the Netlify CLI.

### 4.1 Push the project to GitHub

Netlify deploys from a Git repo (GitHub/GitLab/Bitbucket). If you haven't
already:

```bash
cd aurora-ai
git init
git add .
git commit -m "Aurora AI"
```

Create a new empty repo on GitHub, then:

```bash
git remote add origin https://github.com/<your-username>/aurora-ai.git
git branch -M main
git push -u origin main
```

### 4.2 Create the Netlify site

1. Go to **https://app.netlify.com** → **Add new site → Import an existing project**.
2. Pick your GitHub repo.
3. Netlify will auto-detect the settings from `netlify.toml` at the repo root
   (build command `cd frontend && npm install && npm run build`, publish
   directory `frontend/dist`, functions directory `netlify/functions`) —
   you shouldn't need to change anything here.
4. Before clicking Deploy, go to **Site settings → Environment variables**
   (or do this right after the first deploy) and add:
   - `NVIDIA_API_KEY` = your key from https://build.nvidia.com
   - `NVIDIA_MODEL` = `google/gemma-3n-e2b-it` (optional — this is the default;
     swap in any model slug from build.nvidia.com/models)
5. Click **Deploy site**. After the build finishes, Netlify gives you a URL
   like `https://your-site-name.netlify.app` — open it, and Aurora is live.

If you added the environment variables *after* the first deploy, trigger a
new deploy (**Deploys → Trigger deploy → Deploy site**) so the functions
pick up the key.

### 4.3 Testing the Netlify setup locally (optional but recommended)

The Netlify CLI runs your static site *and* your functions together, exactly
as they'll behave in production:

```bash
npm install -g netlify-cli
cd aurora-ai
netlify login
netlify link          # connect this folder to the site you created above
netlify dev
```

This opens the app on a local URL (usually `http://localhost:8888`) with
`/api/chat` and `/api/health` served by the real functions in
`netlify/functions/`, pulling `NVIDIA_API_KEY` from the environment
variables you set on the Netlify site (via `netlify link`), so you don't
need a local `.env` for this path.

### 4.4 Common deploy issues

| Symptom | Likely cause |
|---|---|
| Blank page after deploy | Check the deploy log — usually a missing `npm install` step or wrong publish directory. Both are already set in `netlify.toml`. |
| Chat says "Server is missing NVIDIA_API_KEY" | Add the env var in Site settings, then trigger a new deploy — functions only read env vars at deploy time. |
| Response never streams / arrives all at once | Some corporate proxies/VPNs buffer SSE. Try a normal network connection, or a different browser. |
| 404 on `/api/chat` | Make sure `netlify/functions/chat.mjs` was actually committed and pushed — check the "Functions" tab on your Netlify site to confirm it deployed. |
| 401/403 from NVIDIA | Your key was revoked/expired, or wasn't copied correctly — grab a fresh one from build.nvidia.com and update the env var. |

---

## 5. How the streaming works (for your report)

1. The browser sends the full chat history + selected persona to
   `POST /api/chat` on the Express server.
2. The server builds an OpenAI-style `messages` array — a `system` message
   carrying the persona's instructions, followed by the conversation so far —
   and calls NVIDIA's `/v1/chat/completions` endpoint with `stream: true`
   using Node's built-in `fetch`.
3. NVIDIA streams the answer back as Server-Sent Events, one small text chunk
   (`choices[0].delta.content`) at a time. The server re-emits each chunk
   immediately as its own SSE event to the browser (it doesn't wait for the
   full answer).
4. The React app reads that stream with the Fetch API's `ReadableStream`
   reader and appends each chunk to the last message in real time —
   producing the familiar "typing" effect.
5. Once the whole conversation finishes, it's saved to `localStorage`, so
   refreshing the page keeps your chat history (per-browser, no database
   needed for this project's scope).

## 6. Ideas to extend it further (good "future work" section)

- Swap `localStorage` for a real database (MongoDB/Postgres) + user accounts
- Add file/image upload if you switch to a multimodal model on NVIDIA's catalog
- Add a 5th "custom persona" the user can define themselves
- Let the user pick a model from NVIDIA's catalog in the UI instead of a fixed `.env` value
- Add response regeneration and message editing

---

## 7. A note on API keys

Never commit `backend/.env` or paste API keys into chat, docs, or public
repos — treat every key as a password. If a key is ever pasted somewhere
public (including to an AI assistant), the safest move is to revoke it at
**build.nvidia.com** and generate a new one, rather than assume it's fine.

---

Built with React, Express, and NVIDIA's hosted inference API.
