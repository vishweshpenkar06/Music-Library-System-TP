# Frontend — React + TypeScript + Tailwind 4 + shadcn structure

The UI is a React app in `frontend/`. It builds into Spring Boot's static
folder (`src/main/resources/static/`), so one `mvn spring-boot:run` serves
both the API and the UI. The music player is the shadcn-style component at
`frontend/src/components/ui/music-player-widget.tsx`, wired to the real
library via `GET /api/songs` (audio streams through the same-origin
`GET /api/audio` proxy so the widget's Web Audio analyser can read it).

## Run

```bash
# Backend + built UI (production-style)
mvn spring-boot:run            # http://localhost:8080

# Frontend dev server with live reload (proxies /api to the backend)
cd frontend && npm install     # first run only
npm run dev                    # http://localhost:5173
npm run build                  # tsc + vite build -> ../src/main/resources/static
```

If port 8080 is taken on your machine, run the backend on another port and
point the dev proxy at it (`vite.config.ts` → `server.proxy`).

## How this project was set up (from scratch)

This repo originally had no Node/React at all. The equivalent manual setup:

```bash
# 1. Scaffold Vite + React + TypeScript
npm create vite@latest frontend -- --template react-ts
cd frontend

# 2. Tailwind CSS v4 (via the Vite plugin — no tailwind.config needed)
npm install -D tailwindcss @tailwindcss/vite tw-animate-css
#   vite.config.ts: plugins: [react(), tailwindcss()]
#   src/index.css:  @import "tailwindcss";  @import "tw-animate-css";

# 3. shadcn/ui structure (CLI path)
npx shadcn@latest init        # style: New York, base color: Neutral,
                              # CSS variables: yes, icon library: lucide
#   -> creates components.json, src/lib/utils.ts (cn), src/components/ui/
npx shadcn@latest add button  # example: add any ui components on demand

# 4. Extra deps used by the shell
npm install lucide-react clsx tailwind-merge
npm install -D @types/node    # node:path types for vite.config.ts
```

Notes:

- **Tailwind v4** is CSS-first: configuration lives in `src/index.css`
  (`@import "tailwindcss"`), there is no `tailwind.config.js`.
- **shadcn `components.json`** aliases (`@/components/ui`, `@/lib/utils`)
  are mirrored in `tsconfig.json` (`paths`) and `vite.config.ts`
  (`resolve.alias`) — keep all three in sync if you rename folders.
- **Default component path is `/src/components/ui`.** shadcn components are
  copied into your repo (not installed from npm), so they must live in a
  predictable folder that `components.json` points to (`ui` alias). The
  music player widget was placed there for the same reason — anything in
  `components/ui` is a reusable, dependency-light building block.
- `vite.config.ts` sets `build.outDir` to
  `../src/main/resources/static`, so `npm run build` ships the React app
  inside the Spring Boot jar.
