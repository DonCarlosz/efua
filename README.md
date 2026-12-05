# Efua — Solana Launchpad Survival Observatory, Writer Embeds & Broadcast Studio

**Efua** (Esan: *Light / Clarity*) is a standalone Track 2 (Analytics, Data & Media) application for the CoinGecko x Superteam "Long Tail" Hackathon on Solana.

It turns live CoinGecko Pro on-chain and market data into an editorial Solana data-journalism observatory: measuring real launchpad liquidity survival across 6 Solana venues, tracking 24h sector rotation and sentiment, generating 1-line live `<iframe>` embeds for writers and Substack newsletters, and producing automated 60-second broadcast videos in both browser and local 1080p FFmpeg modes.

---

## Core Capabilities

- **Live Solana Launchpad Survival & Liquidity Mortality Observatory:** Queries 6 major Solana launchpads live via CoinGecko On-Chain Megafilter (`Pump.fun`, `PumpSwap`, `Raydium LaunchLab`, `Meteora DBC`, `Boop.fun`, `Daos.fun`) to measure fresh-pool `>= $10K` debut rates, 7-day liquidity survival (`>= $10K`), deep 7-day survival (`>= $50K`), 30-day survivors, and median reserves.
- **Open Empirical Benchmarks API (`GET /api/public/benchmarks`):** Publishes live empirical Solana mortality metrics and recommended minimum liquidity floors so external tools and sibling ecosystem apps can calibrate risk rules from live market data.
- **Solana Narrative & Sector Rotation Radar + Cited X / Substack Threads:** Tracks live global market cap, SOL dominance, CoinGecko Fear & Greed Index, 24h performance across 8 crypto sectors (`Memes`, `AI & Agents`, `DePIN`, `Tokenized Stocks`, `RWA`, `Stablecoins`, `DeFi`, `RWA Protocols`), trending Solana pools, and CoinGecko AI Coin Insights — plus a 1-click Gemini 3.5 Flash generator that drafts a strictly cited 5-post research thread with inline `[CG-x]` tags.
- **Live Writer Embed Studio (`/embed/survival`, `/embed/rotation`, `/embed/token/:mint`):** Generates frameless, live-updating widgets and 1-line copy-paste `<iframe>` HTML snippets with built-in `Data by CoinGecko API` attribution and RWA-aware safety intelligence (supports `xStocks` NVDAx, `BONK`, `JUP`, `WIF`, or any Solana SPL mint).
- **Dual-Mode Automated Broadcast Video Studio:**
  - **Mode 1 (Live In-Browser Studio):** Smooth GSAP-eased HTML5 Canvas animation with `16:9` (X/YouTube) and `9:16` (Reels/Shorts) formats, scrolling CoinGecko ticker tape, optional `$0` browser speech preview, and instant `.webm` video recording & download directly on Vercel/Render.
  - **Mode 2 (Local 1080p MP4 CLI via FFmpeg):** `npm run render:broadcast` fetches live CoinGecko data and compiles a broadcast-ready 1080p H.264 `.mp4` locally using FFmpeg (defaults to `$0` ambient audio; ElevenLabs TTS is strictly opt-in via `--voice=elevenlabs`).

---

## How CoinGecko API is Used

All CoinGecko Pro API calls run strictly server-side inside `server/qelvo/` with full `ProvenanceCollector` call tracing (never exposing `COINGECKO_API_KEY` to client bundles):

- `GET /onchain/pools/megafilter` — Multi-venue Solana launchpad cohort queries filtered by `dexes` (`pump-fun`, `pumpswap`, `raydium-launchlab`, `meteora-dbc`, `boop-fun`, `daos-fun`), `pool_created_hour_min` (`168` / `720`), and `reserve_in_usd_min`.
- `GET /global` — Live global crypto market cap, 24h change, BTC/SOL dominance, and CoinGecko Fear & Greed Index.
- `GET /coins/categories` — Live 24h market cap change and volume across Solana-relevant narrative sectors.
- `GET /coins/top_gainers_losers` — Top 24h gainers and losers.
- `GET /onchain/networks/solana/trending_pools` — Live trending Solana liquidity pools.
- `GET /insights` (with `/news` fallback) — Live CoinGecko AI Coin Insights catalyst headlines.
- `GET /onchain/networks/solana/tokens/{address}/info`, `/top_holders`, `/pools`, `/trades`, plus `/rwas/issuers/list` & `/rwas/issuers/{id}` — Powers live RWA-aware embeddable Solana Token Intelligence Cards.

Data by CoinGecko API (https://www.coingecko.com/en/api). On-chain data by CoinGecko API / GeckoTerminal (https://www.geckoterminal.com). Survival grades, risk scores, and empirical floors are computed by Efua from live CoinGecko API market data and are not official CoinGecko fields or financial advice.

---

## How Solana is Used

- **Real-Time Multi-Launchpad On-Chain Cohort Telemetry:** Tracks real Solana SPL pools across 6 Solana launchpad protocols (`Pump.fun`, `PumpSwap`, `Raydium LaunchLab`, `Meteora DBC`, `Boop.fun`, `Daos.fun`) by mint address, pool age, USD liquidity reserves, and 24h swap activity.
- **RWA-Aware Solana SPL Token Embed Cards:** Resolves any Solana SPL mint address (including verified Solana tokenized stocks such as `xStocks` NVDAx) into live embeddable safety & liquidity cards.
- **Cross-App Evidence Brief Handoffs:** Accepts encoded Solana verification briefs (`?brief=...`) or token mints (`?embedMint=...`) to turn any live Solana risk event into an instant broadcast video or writer embed.

---

## Quick Start (Standalone Local Run)

Efua is 100% standalone. Powered by our open-source [qelvo-core](https://github.com/DonCarlosz/qelvo-core) analytics engine, vendored cleanly in `server/qelvo/` for zero-friction local runs. Optionally interoperates with sibling tools [Talvo](https://github.com/DonCarlosz/talvo) and [Nchedo](https://github.com/DonCarlosz/nchedo).

1. Clone this repository and install dependencies:
   ```bash
   git clone https://github.com/DonCarlosz/efua.git
   cd efua
   npm install
   ```
2. Copy `.env.example` to `.env` and add your keys:
   ```bash
   cp .env.example .env
   ```
   - `COINGECKO_API_KEY` (required — CoinGecko Pro / Analyst API key)
   - `GEMINI_API_KEY` (optional — polishes broadcast narration & cited X threads via Gemini 3.5 Flash; deterministic grounding works automatically if omitted)
3. Start development mode (Express API on `http://localhost:4003` + Vite UI on `http://localhost:5173`):
   ```bash
   npm run dev
   ```
4. Build and run as a single production web service:
   ```bash
   npm run build
   npm start
   ```
5. Render a local 1080p MP4 broadcast via FFmpeg (`$0` default audio):
   ```bash
   npm run render:broadcast
   npm run render:broadcast -- --aspect=9:16
   ```
6. Run the secret hygiene audit:
   ```bash
   npm run audit:secrets
   ```

---

## Deployment (Render + Vercel)

- **Render (Single Web Service — API + Built Frontend):** Connect this repo using `render.yaml` and configure `COINGECKO_API_KEY` and `GEMINI_API_KEY`.
- **Vercel (Frontend pointing to Render API):** Deploy with `vercel.json` and set `VITE_API_BASE_URL` to your live Render service URL.

---

## Screenshots

- `[Placeholder: Efua Live Solana Launchpad Survival & Liquidity Mortality Observatory across 6 venues]`
- `[Placeholder: Efua Solana Sector Rotation Radar, Fear & Greed gauge, and 1-click cited X Research Thread]`
- `[Placeholder: Efua Writer Embed Studio showing live RWA Token Intelligence Card + copy-paste iframe snippet]`
- `[Placeholder: Efua Dual-Mode 60s Automated Broadcast Video Studio rendering live 16:9 and 9:16 CoinGecko broadcasts]`
