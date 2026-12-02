# Booking Mini App

React 18 + TypeScript client for the Telegram booking flow. The API lives in the separate `booking-bot` backend repository; this project only consumes its HTTP contract.

## Local development

Requirements: Node.js 20+ and npm.

```bash
cd booking-miniapp
npm install
cp .env.example .env
```

For local screens without a running backend, set `VITE_USE_MOCK=true` in `.env` and open `http://localhost:5173/?startapp=demo`. The mock uses sample clinic data and an in-memory booking list. To use the API, set `VITE_USE_MOCK=false` and `VITE_API_URL` to the backend origin (for example `http://localhost:8000`). The backend must allow the frontend origin in its `FRONTEND_ORIGIN` CORS setting.

The mock profile has the `owner` role, so `/admin` and the firm panel can be previewed without backend access. Set `VITE_BOT_USERNAME` to the bot username (without `@`) for the **Tarifni oshirish** deep link.

Run the development server:

```bash
npm run dev
```

The local browser does not provide Telegram `initData` or contact prompts. The mock mode simulates the customer profile and contact step. To test the real Telegram handshake and `requestContact`, open the hosted HTTPS Mini App from Telegram.

## Build

```bash
npm run build
npm run preview
```

Vite writes static files to `dist/`. Deploy that directory to any static host. Configure these build-time environment variables in the hosting dashboard:

- `VITE_API_URL`: HTTPS origin of the FastAPI backend, without a trailing slash.
- `VITE_USE_MOCK`: `false` for production.
- `VITE_BOT_USERNAME`: bot username without `@`, used for the plan upgrade deep link.

### Vercel

Import the `booking-miniapp` repository, keep the detected Vite build command (`npm run build`) and output directory (`dist`), and add the two variables above to the production environment. Deploy and use the resulting HTTPS URL as the Mini App URL.

### Netlify

Create a site from the repository with build command `npm run build` and publish directory `dist`. Set the same environment variables in **Site configuration → Environment variables**, then deploy. `public/_redirects` configures the SPA fallback.

### Cloudflare Pages

Create a Pages project connected to the repository, use build command `npm run build`, and set the build output directory to `dist`. Add the production variables under **Settings → Environment variables** and deploy. Cloudflare Pages also reads `public/_redirects` from the built output.

### Own web server

Run `npm ci && npm run build` in CI or on the build host, then serve the contents of `dist/` over HTTPS. Configure the web server to return `index.html` for unknown paths so React Router routes work after refresh. Rebuild when `VITE_API_URL` or `VITE_USE_MOCK` changes; Vite embeds these values into the static bundle.

## Telegram setup

1. Deploy the frontend to a public HTTPS URL. Telegram Mini Apps require a secure origin.
2. In `@BotFather`, select the bot and configure its Main Mini App URL (Bot Settings → Configure Mini App / Main App). The URL must point to this frontend, not the API.
3. Keep the bot/backend configured separately. The frontend sends the raw `Telegram.WebApp.initData` as `Authorization: tma <initData>` and reads the tenant slug from Telegram `start_param` into `X-Business-Slug`.
4. Open the firm’s Mini App deep link in Telegram and confirm that its `start_param` is the firm slug. Do not put bot tokens or `initData` into frontend environment variables or browser storage.
5. If the customer has no phone on `/api/me`, the Mini App calls Telegram `requestContact()`. Telegram sends the shared contact to the bot; the frontend polls `/api/me` until the backend has stored it, then allows booking confirmation.

## API paths used

- `GET /api/business`, `/api/services`, `/api/staff?service_id=...`
- `GET /api/available-dates`, `/api/slots`
- `POST /api/bookings`, `GET /api/bookings/my`, `POST /api/bookings/{id}/cancel`
- `GET /api/me`, `PATCH /api/me`

All API errors use `{ "error": { "code": "...", "message": "..." } }`. Times are rendered from the API’s ISO 8601 wall-clock fields and offset; the device timezone is not used to reinterpret booking times.

## Firm panel

The panel appears for accounts whose `GET /api/me` response has role `owner` or `admin`. Open **Panel** in the customer header or go to `/admin`. The bottom tabs provide Today, Reports, Customers, and Settings; Settings links to Services, Staff, Schedule, and Plan. Admin endpoints use the same Telegram `initData` and business slug headers as the customer API. A `403 forbidden` returns the user to customer mode, and `limit_reached` links to the plan screen. Plan upgrades open the Telegram bot using `VITE_BOT_USERNAME`; invoice checkout stays in the bot.
