# Efua: Solana Launchpad Survival Observatory, Writer Embeds & Broadcast Studio

**Efua** (Esan: *Light / Clarity*) is a standalone Track 2 (**Analytics, Data & Media**) application built for the **CoinGecko x Superteam "Long Tail" Hackathon** on Solana.

It turns live **CoinGecko Pro API** on-chain and market data into an editorial Warm Sunset Solana data-journalism observatory: measuring real launchpad liquidity survival across 6 Solana venues, tracking 24h sector rotation and sentiment, generating 1-line auto-updating `<iframe>` embeds for writers and Substack newsletters, and producing frame-synced 60-second broadcast videos with **Gemini 3.8 Flash neural voiceover** (or clean Silent Visual mode) in both browser `.webm` and local 1080p FFmpeg `.mp4` formats.

- **Live Production App:** https://efua-solana-observatory.onrender.com
- **Live Standalone Embeds:**
  - https://efua-solana-observatory.onrender.com/embed/survival
  - https://efua-solana-observatory.onrender.com/embed/rotation
  - https://efua-solana-observatory.onrender.com/embed/token/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263
- **Open Empirical Benchmarks JSON API:** https://efua-solana-observatory.onrender.com/api/public/benchmarks
- **Repository:** https://github.com/DonCarlosz/efua

*(Hosted on Render Free tier: if idle for 15+ minutes, the initial load takes ~30 seconds to wake up, then responds quickly.)*

---

## Core Capabilities

- **Live Solana Launchpad Survival & Liquidity Mortality Observatory:** Queries 6 major Solana launchpads live via CoinGecko On-Chain Megafilter (`Pump.fun`, `PumpSwap`, `Raydium LaunchLab`, `Meteora DBC`, `Boop.fun`, `Daos.fun`) to compute fresh-pool `>= $10K` debut rates, 7-day liquidity survival (`>= $10K`), deep 7-day survival (`>= $50K`), 30-day survivors, and median reserves, with interactive click-to-drilldown venue lists and full API provenance trace.
- **Open Empirical Benchmarks API (`GET /api/public/benchmarks`):** Publishes live empirical Solana mortality metrics and recommended minimum liquidity floors so external builders and sibling ecosystem apps can calibrate risk rules from live data.
- **Solana Narrative & Sector Rotation Radar + Cited X / Substack Threads:** Tracks live global market cap, SOL dominance, CoinGecko Fear & Greed Index, 24h performance across 8 crypto sectors (`Memes`, `AI & Agents`, `DePIN`, `Tokenized Stocks`, `RWA`, `Stablecoins`, `DeFi`, `RWA Protocols`), trending Solana pools, top 24h movers, and CoinGecko AI Coin Insights, plus a 1-click Gemini 3.5 Flash generator drafting a strictly cited 5-post research thread with inline `[CG-x]` tags.
- **Live Writer Embed Studio (`/embed/survival`, `/embed/rotation`, `/embed/token/:mint`):** Generates frameless, auto-refreshing widgets (`Content-Security-Policy: frame-ancestors *`) and 1-line copy-paste `<iframe>` HTML snippets with built-in `Data by CoinGecko API` attribution and RWA-aware safety intelligence (supports `xStocks` `NVDAx`, `BONK`, `JUP`, `WIF`, or any Solana SPL mint).
- **Dual-Mode 60s Automated Broadcast Video Studio (Frame-Synced Neural Voice):**
  - **Mode 1 (Live In-Browser Studio):** GSAP-eased HTML5 Canvas animation in `16:9` (X/YouTube) and `9:16` (Reels/Shorts) formats with scrolling CoinGecko ticker tape, live studio market telemetry strip, **Gemini 3.8 Flash neural studio voices** (`Charon`, `Kore`, `Fenrir`) or **No Voice (Silent Visual)** mode, frame-locked scene timing (`exact WAV duration + 0.55s` pause), and instant `.webm` video + audio muxed downloads via Web Audio `MediaStreamDestination` + `MediaRecorder` (zero robotic browser speech synthesis).
  - **Mode 2 (Local 1080p MP4 CLI via FFmpeg):** `npm run render:broadcast` fetches live CoinGecko data, synthesizes frame-synced Gemini 3.8 Flash neural narration, and compiles a broadcast-ready `1920x1080` H.264 + AAC `.mp4` locally into `output/`.
- **Silent Background Auto-Refresh:** Survival Observatory (`55s`), Sector Rotation Radar (`30s`), Broadcast Studio live market ticker (`30s`), and third-party `/embed/*` widgets (`30s` to `55s`) update smoothly with CSS bar transitions and automatic tab-visibility pause.

---

## Screenshots

*(Screenshots will be added here prior to final submission.)*

- `docs/01-survival-observatory.png` (Live 6-launchpad Solana Survival & Liquidity Mortality Observatory)
- `docs/02-sector-rotation-threads.png` (Solana Sector Rotation Radar, Fear & Greed gauge, and cited X Research Thread)
- `docs/03-writer-embed-studio.png` (Writer Embed Studio showing live RWA Token Intelligence Card and 1-line iframe snippet)
- `docs/04-broadcast-video-studio.png` (Dual-Mode 60s Broadcast Video Studio with frame-synced Gemini 3.8 neural voiceover)

---

## How CoinGecko API Is Used

All CoinGecko Pro API requests run strictly **server-side** inside `server/qelvo/` with full `ProvenanceCollector` tracing and live-aligned TTL caching (`10s` to `45s`). Zero API keys ever enter the browser bundle.

- `GET /onchain/pools/megafilter`: Multi-venue Solana launchpad cohort queries filtered by `dexes` (`pump-fun`, `pumpswap`, `raydium-launchlab`, `meteora-dbc`, `boop-fun`, `daos-fun`), `pool_created_hour_min` (`168` / `720`), and `reserve_in_usd_min`.
- `GET /global`: Live global crypto market cap, 24h change, BTC/SOL dominance, and CoinGecko Fear & Greed Index.
- `GET /coins/categories`: Live 24h market cap change and volume across 8 Solana-relevant narrative sectors.
- `GET /coins/top_gainers_losers`: Top 24h market gainers and losers.
- `GET /onchain/networks/solana/trending_pools`: Live trending Solana liquidity pools.
- `GET /insights` (with `/news` fallback): Live CoinGecko AI Coin Insights catalyst headlines.
- `GET /onchain/networks/solana/tokens/{address}/info`, `/top_holders`, `/pools`, `/trades`, plus `/rwas/issuers/list` & `/rwas/issuers/{id}`: Powers live RWA-aware embeddable Solana Token Intelligence Cards.

Data by [CoinGecko API](https://www.coingecko.com/en/api). On-chain data by [CoinGecko API / GeckoTerminal](https://www.geckoterminal.com). Survival grades, risk scores, and empirical liquidity floors are computed by Efua from live CoinGecko API market data and are not official CoinGecko fields or financial advice.

---

## How Solana Is Used

- **Real-Time Multi-Launchpad On-Chain Cohort Telemetry:** Measures real Solana SPL pools across 6 Solana launchpad protocols (`Pump.fun`, `PumpSwap`, `Raydium LaunchLab`, `Meteora DBC`, `Boop.fun`, `Daos.fun`) by mint address, pool age, USD liquidity reserves, and 24h swap volume.
- **RWA-Aware Solana SPL Token Embed Cards:** Resolves any Solana SPL mint address (including verified Solana tokenized stocks like `xStocks` `NVDAx`) into live auto-updating embeddable safety & liquidity cards.
- **Cross-App Evidence Brief Handoffs:** Accepts encoded Solana verification briefs (`?brief=...`) or token mints (`?embedMint=...`) from sibling tools to turn any live Solana event into a broadcast video or writer embed.

---

## Security & Production Hardening

- **Base58 Validation & Safe Brief Decoding:** Token embed routes validate Solana Base58 mints (`400` on invalid input), and `POST /api/brief/decode` enforces a `4096`-byte ceiling, strict field whitelist, and `<`/`>` stripping to block prototype pollution and XSS.
- **Scoped Iframe Framing Policy:** Main app routes enforce `X-Frame-Options: SAMEORIGIN` and `Content-Security-Policy: frame-ancestors 'self'`, while `/embed/*`, `/api/embed/*`, and `/api/public/*` explicitly serve `Content-Security-Policy: frame-ancestors *` so writers can embed widgets cleanly on Substack, Medium, Ghost, or Notion.
- **Rate Limiting & Payload Caps:** Per-IP sliding-window rate limits (`120/min` general API, `15/min` on Gemini script/thread/voice synthesis, `trust proxy` enabled for Render), `256kb` JSON payload cap, capped TTS scene count (`<= 8`) and narration length (`<= 350` chars/scene), and clean JSON error handlers with zero stack traces.

---

## Local Setup (Zero-Friction Run)

### Prerequisites
- **Node.js 20+**
- **CoinGecko Pro / Analyst API Key** (`COINGECKO_API_KEY`)
- **Gemini API Key** (`GEMINI_API_KEY`) for Gemini 3.5 Flash scripts/threads and Gemini 3.8 Flash neural broadcast voiceover (Silent Visual mode and deterministic scripts work even without a Gemini key)
- Optional (only for Mode 2 local `.mp4` rendering): **FFmpeg** installed on `PATH`

### 1. Clone & Install
```bash
git clone https://github.com/DonCarlosz/efua.git
cd efua
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
```
Edit `.env` (never commit `.env`):
```env
PORT=4003
COINGECKO_API_KEY=CG-YOUR-PRO-KEY
GEMINI_API_KEY=YOUR-GEMINI-KEY
GEMINI_MODEL=gemini-3.5-flash
GEMINI_FALLBACK_MODEL=gemini-3.5-flash-lite
GEMINI_TTS_MODEL=gemini-3.8-flash-lite-tts
```

### 3. Run in Development or Production Mode
Development (Express API on `http://localhost:4003`, Vite UI on `http://localhost:5173`):
```bash
npm run dev
```

Production (single server serving both built React UI and API on `http://localhost:4003`):
```bash
npm run build
npm run audit:secrets
npm start
```

### 4. Local 1080p MP4 Broadcast CLI (Mode 2)
```bash
npm run render:broadcast
npm run render:broadcast -- --aspect=9:16
npm run render:broadcast -- --voice=none
```

---

## Deploying Your Own Copy on Render

Efua deploys as a **single-service full-stack Node app** on Render so `/embed/*` routes and `/api/embed/*` run on the same HTTPS origin with zero CORS friction.

1. Fork or connect `DonCarlosz/efua` in the [Render Dashboard](https://dashboard.render.com) via **New + -> Web Service** (or **Blueprint** using [render.yaml](./render.yaml)).
2. Configure:
   - **Runtime:** `Node` (Node 20+ via `package.json` `engines`)
   - **Build Command:** `npm install --include=dev && npm run build`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
   - **Instance Type:** `Free`
3. Set Environment Variables in Render:
   - `NODE_ENV` = `production`
   - `PORT` = `10000`
   - `COINGECKO_API_KEY` = your CoinGecko Pro key
   - `GEMINI_API_KEY` = your Gemini API key
   - `GEMINI_MODEL` = `gemini-3.5-flash`
   - `GEMINI_FALLBACK_MODEL` = `gemini-3.5-flash-lite`
   - `GEMINI_TTS_MODEL` = `gemini-3.8-flash-lite-tts`
   - Optional ecosystem links (read live at runtime via `/api/config`, no Vite rebuild needed): `TALVO_PUBLIC_URL`, `NCHEDO_PUBLIC_URL`
4. Keep **Auto-Deploy** enabled on `main`.

---

## Troubleshooting & Deployment Gotchas (Already Fixed in This Repo)

- **`sh: 1: vite: not found` on Render:** Setting `NODE_ENV=production` causes plain `npm install` to skip `devDependencies`. All Vite/Tailwind/Rollup build dependencies are now in `dependencies` (and `render.yaml` specifies `npm install --include=dev && npm run build`) so builds succeed cleanly.
- **Windows Smart App Control blocking Rollup native binary:** `package.json` overrides `rollup` to `@rollup/wasm-node` for clean cross-platform builds. On Windows PowerShell, use `npm.cmd` if `npm` is blocked by ExecutionPolicy.
- **FFmpeg `%` / Fontconfig errors in Mode 2 MP4 CLI:** `scripts/render-broadcast.mjs` automatically resolves Windows/Linux system fonts and passes scene text via `textfile=` with `expansion=none` so percentage signs (`%`) in survival statistics never break FFmpeg `drawtext`.
- **Voice sync & browser exports:** Browser `.webm` exports mux Gemini 3.8 Flash neural WAV clips directly into the downloaded file via Web Audio `MediaStreamDestination`, locking each scene's duration to exact spoken audio length (`+ 0.55s` pause). No browser `speechSynthesis` is used.

---

## Open Ecosystem Interoperability (Optional)

Efua is 100% standalone. Powered by [qelvo-core](https://github.com/DonCarlosz/qelvo-core) (vendored in `server/qelvo/`), and optionally links to [Talvo](https://github.com/DonCarlosz/talvo) and [Nchedo](https://github.com/DonCarlosz/nchedo).

## License

MIT
