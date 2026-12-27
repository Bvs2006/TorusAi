<div align="center">

# Torus AI

### Build anything. Ship everything.

**AI-powered project planning & n8n-style Visual Stack Builder for vibe coders and hackathon teams.**  
Describe your idea → get a search-grounded tech stack → visually swap tools with live compatibility checks → export `.cursorrules` / `.env.example` / prompts → sync straight to your AI IDE via **MCP**.

**Infrastructure cost: `$0/month`** on free tiers.

[![Demo Video](https://img.shields.io/badge/▶_Watch_Demo_Video-YouTube-FF0000?style=for-the-badge&logo=youtube&logoColor=white)](https://youtu.be/FxOF33uozAo)
[![Next.js 14](https://img.shields.io/badge/Next.js-14-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![ReactFlow](https://img.shields.io/badge/ReactFlow-Visual_Canvas-0f766e?style=for-the-badge)](https://reactflow.dev/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth_%26_Firestore-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![MCP](https://img.shields.io/badge/MCP-JSON--RPC_2.0-6366F1?style=for-the-badge)](mcp/README.md)

</div>

---

## Demo Video

[![Watch the Torus AI Demo on YouTube](https://img.youtube.com/vi/FxOF33uozAo/hqdefault.jpg)](https://youtu.be/FxOF33uozAo)

▶️ **[Watch on YouTube: https://youtu.be/FxOF33uozAo](https://youtu.be/FxOF33uozAo)**

---

## Screenshots

### Visual Stack Builder (n8n-Style Interactive Canvas)
Drag tools from the searchable library, swap providers in place, check live compatibility & free-tier costs, trace MVP features, and export `.cursorrules` / `.env.example` / `ARCHITECTURE.md`.

![Torus AI Visual Stack Builder](docs/screenshots/visual-stack-builder.jpg)

| Landing Page | Dashboard & Daily Streak |
| :---: | :---: |
| ![Torus AI Landing Page](docs/screenshots/landing-page.jpg) | ![Torus AI Dashboard](docs/screenshots/dashboard.jpg) |

---

## Why Torus AI?

AI IDEs like **Cursor**, **Windsurf**, **Bolt.new**, and **Lovable** are great at writing individual functions — but developers still lose hours *before* line one:

- Deciding on a compatible, free-tier tech stack
- Avoiding hidden traps (e.g., Auth.js with mobile apps, Firebase Auth with external SQL, standalone servers on Vercel)
- Keeping `.env` keys, build phases, and IDE prompts in sync when tools change
- Turning an idea into a clear visual architecture everyone on the team understands

**Torus AI** gives you a single visual control panel that connects planning, stack customization, IDE context exports, and live MCP sync.

---

## Key Features

### Interactive n8n-Style Visual Stack Builder (`/planner/architecture`)
- **Drag-and-Drop Canvas (`ReactFlow`):** Visualize your app across 12 layers — Frontend, Auth, Backend, Database, AI, Storage, CDN, Email, Payments, Monitoring, Analytics, and Deployment.
- **In-Place Tool Swapping:** Click any node to swap tools (e.g., `Firestore` → `Neon Postgres` or `Supabase`) without losing connections.
- **1-Click Stack Presets:** Switch between *Zero-Cost MVP*, *Supabase All-in-One*, *Firebase Realtime*, and *AI + Python API*.
- **Live Compatibility Engine:** Pure client-side rules instantly flag conflicts on nodes/edges with **one-click Quick Fixes**, monthly cost estimation, and free-tier limits.
- **Feature-to-Node Tracing:** Deduplicates generated features into **Must-Have MVP** vs **Later**; click any feature pill to light up the exact nodes powering it.
- **Undo / Redo & Auto-Layout:** Experiment freely and persist custom graph layouts straight to Firestore.

### Impact Preview & Plan Rebuild (`/api/ai/rebuild-plan`)
- Preview exact **tool swaps**, **monthly cost delta**, **added/removed `.env` variables**, and **impacted build phases** before committing changes.
- Rebuilding regenerates all 7 phases in Firestore, clears outdated prompts, and syncs downstream views automatically via `stack_dirty` flags.

### 1-Click IDE Context Exports
Export directly from the Visual Stack Builder:
- **`.cursorrules`** — Approved stack, coding rules, required env vars, and compatibility notes
- **`.env.example`** — Exact environment variables for every selected node
- **`ARCHITECTURE.md`** — Full markdown specification & feature matrix
- **Per-Node Build Prompts** — Tailored setup prompts from any node's inspector panel

### Execution Cockpit, Solo Guide & Team Guide
- **Open Cockpit (`/workspace`):** 7-phase roadmap navigator, active stack pills, IDE-specific prompt generator (`Cursor`, `Windsurf`, `Bolt.new`, `Lovable`, `Replit`), and a **Robot Debug Assistant** for stack traces.
- **Solo Guide (`/planner/architecture/guide`):** Step-by-step build phases synced live to your selected stack tools.
- **Team Guide (`/planner/architecture/team-guide`):** Role-wise breakdowns and roadmaps for hackathon and student teams.
- **AI Tools Hub (`/tools`) & Gamified Streaks (`/badges`):** Curated developer tools directory plus habit-tracking streaks and milestone badges.

### Model Context Protocol (MCP) Server (`/api/mcp`)
Connect **Cursor**, **VS Code Copilot**, **Windsurf**, or **Claude Desktop** directly to Torus AI over Streamable HTTP (JSON-RPC 2.0) or local stdio (`npm run mcp`).

| MCP Tool | What it does |
| :--- | :--- |
| `torus_build_idea` | Generates features, stack, visual graph, compatibility report, 7 phases, `.cursorrules`, `.env.example`, and deployment guide from a raw idea. |
| `torus_get_project_stack` | Fetches a saved project's live stack, visual `architecture_graph`, compatibility warnings, `.env.example`, `.cursorrules`, and `ai_tools_by_layer` by `projectId`. |

---

## How It Works

```mermaid
flowchart LR
    A["User Idea<br/>(platform, level, budget)"] --> B["5 Parallel SearXNG<br/>Web Searches"]
    B --> C["Groq LLM + Key Rotation<br/>(Gemini / OpenRouter fallback)"]
    C --> D["MVP Features + Stack +<br/>7-Phase Plan"]
    D --> E["Visual Stack Builder<br/>(ReactFlow + Compat Engine)"]
    E -->|"Swap tool (e.g. Supabase → Neon)"| F["Impact Preview &<br/>Rebuild Plan API"]
    F --> D
    E --> G["Exports & IDE Loop<br/>(.cursorrules, .env, Cockpit, MCP)"]
```

---

## AI Architecture & Reliability

| Component | Details |
| :--- | :--- |
| **Search Grounding** | 5 parallel **SearXNG** queries across frontend, backend, database, auth, and AI layers |
| **Primary Inference** | **Groq SDK** — `openai/gpt-oss-20b` (with automatic key rotation across up to 4 `GROQ_API_KEY`s) and `openai/gpt-oss-120b` in the AI router |
| **Automatic Failover** | **Google Gemini** (`gemini-2.0-flash` / `gemini-1.5-flash`) on rate limits (`429`), invalid keys (`401`), or retired models (`404`), plus **OpenRouter** (`meta-llama/llama-3-8b-instruct:free`) |
| **Resilient Fallbacks** | JSON fence stripping + deterministic fallback data for `/api/ai/recommend-tools` and `/api/ai/rebuild-plan`, persisted to Firestore (`ai_tools_by_layer`) |
| **Client Rule Engine** | Zero-latency stack compatibility checks, cost estimation, and `.cursorrules` / `.env.example` / `ARCHITECTURE.md` generation |

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 14 (App Router), React 18, TypeScript |
| **Styling & Visuals** | Tailwind CSS, Lucide React, ReactFlow, Recharts |
| **Database & Auth** | Firebase Authentication & Cloud Firestore (`firebase`, `firebase-admin`) |
| **AI & Search** | Groq SDK, Google Gemini API, OpenRouter, SearXNG |
| **Protocol / Export** | Model Context Protocol (MCP / JSON-RPC 2.0), jsPDF, html2canvas, Resend |
| **Deployment** | Vercel (app + `/api/mcp`) + optional Railway/Docker (SearXNG) |

---

## Quick Start

### 1. Clone & install
```bash
git clone https://github.com/Bvs2006/TorusAi.git
cd TorusAi
npm install
```

### 2. Configure environment variables
```bash
cp .env.example .env.local
```

Fill in the keys in `.env.local`:

| Variable | Required | Where to get it |
| :--- | :---: | :--- |
| `NEXT_PUBLIC_FIREBASE_*` | Yes | Firebase Console → Project settings → Web app |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | Yes | Firebase Console → Service accounts (single-line JSON) |
| `GROQ_API_KEY` *(+ optional `_2`..`_4`)* | Yes | [console.groq.com](https://console.groq.com) (free tier + key rotation) |
| `GEMINI_API_KEY` | Recommended | [aistudio.google.com](https://aistudio.google.com) (automatic fallback) |
| `SEARXNG_BASE_URL` | Optional | Local Docker URL (`http://localhost:8080`) or deployed SearXNG |
| `NEXT_PUBLIC_APP_URL` | Yes | `http://localhost:3000` (or production URL) |
| `RESEND_API_KEY` | Optional | [resend.com](https://resend.com) |

Enable **Authentication** and **Firestore Database** in your Firebase Console.

### 3. Start SearXNG (optional, for live web search grounding)
```bash
docker run -d --name searxng -p 8080:8080 searxng/searxng
```

### 4. Run the app
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)**.

---

## Connect Torus MCP to Your IDE

| Mode | When to use | Setup |
| :--- | :--- | :--- |
| **Remote HTTP** | Production (recommended) | `"url": "https://your-app.vercel.app/api/mcp"` |
| **Local stdio** | Local dev | `npm run mcp` with `TORUS_BASE_URL=http://localhost:3000` |

Visit `/mcp` in the running app for a one-click install link and generated config. Full setup guide: [mcp/README.md](mcp/README.md).

Example `.cursor/mcp.json`:
```json
{
  "mcpServers": {
    "torus-ai-builder": {
      "url": "https://your-app.vercel.app/api/mcp"
    }
  }
}
```

Then ask your AI IDE:
- *"Use Torus to plan my idea: a developer telemetry dashboard with error alerts."*
- *"Call `torus_get_project_stack` for project `<id>` and follow its `.cursorrules`."*

---

## Project Structure

```text
TorusAi/
├── app/
│   ├── page.tsx                                # Landing page
│   ├── (auth)/                                 # Login & signup
│   ├── (app)/
│   │   ├── dashboard/page.tsx                  # Projects, metrics & streak
│   │   ├── planner/
│   │   │   ├── page.tsx                        # Step 1: Idea input
│   │   │   ├── features/page.tsx               # Step 2: Features
│   │   │   ├── architecture/
│   │   │   │   ├── page.tsx                    # Step 3: Visual Stack Builder
│   │   │   │   ├── guide/page.tsx              # Solo Developer Guide
│   │   │   │   └── team-guide/page.tsx         # Team Guide & role roadmaps
│   │   │   ├── blueprint/page.tsx              # Blueprint summary
│   │   │   └── deploy/page.tsx                 # Deployment guide
│   │   ├── badges/page.tsx                     # Achievement badges
│   │   └── error-fix/page.tsx                  # Error Fix Assistant
│   ├── workspace/page.tsx                      # Open Cockpit (7-phase execution)
│   ├── tools/page.tsx                          # AI Developer Tools Hub
│   ├── mcp/page.tsx                            # MCP setup & IDE configs
│   └── api/
│       ├── ai/                                 # plan, features, prompt, fix, rebuild-plan, recommend-tools, team-*
│       ├── auth/session/route.ts               # Firebase session cookies
│       ├── mcp/route.ts                        # Streamable HTTP MCP endpoint
│       └── streaks/                            # Streak tracking APIs
├── components/
│   ├── ArchitectureCanvas.tsx                  # ReactFlow canvas + minimap/controls
│   ├── ArchitectureNode.tsx                    # Custom stack node card
│   ├── ToolPalette.tsx                         # Searchable drag-and-drop tool library
│   ├── NodeInspector.tsx                       # Tool swapper, compat, env & prompt drawer
│   └── ImpactPreviewModal.tsx                  # Stack diff preview before plan rebuild
├── lib/
│   ├── tools-data.ts                           # Expanded stack catalog & presets
│   ├── stack-compatibility.ts                  # Compat rules, cost, deduplication & exports
│   ├── architecture-graph.ts                   # Stack ↔ ReactFlow graph serializer
│   ├── groq.ts                                 # Groq key rotation + Gemini 2.0 Flash fallback
│   ├── ai-router.ts                            # Multi-provider AI router (Groq/Gemini/OpenRouter)
│   └── searxng.ts                              # Parallel web search helper
├── mcp/                                        # Local stdio MCP server & docs
├── types/index.ts                              # Shared TypeScript interfaces
└── utils/firebase/                             # Firebase client & admin setup
```

---

## Deploy to Production

1. **Push to GitHub** (already configured at `https://github.com/Bvs2006/TorusAi.git`).
2. **Deploy SearXNG (optional)** on Railway/Docker using `searxng/searxng` with `SEARXNG_SECRET_KEY`.
3. **Deploy to Vercel** with `npx vercel --prod` and add all environment variables from `.env.example` (including single-line `FIREBASE_SERVICE_ACCOUNT_JSON` and your production `NEXT_PUBLIC_APP_URL`).
4. **Update Firebase Authorized Domains** to include your Vercel domain.

`/api/mcp` deploys automatically alongside the Next.js app — no separate MCP hosting required.

---

## Team

Built by **Team Torus** — feedback, issues, and PRs are welcome!

## License

MIT — build with it, fork it, ship it.
