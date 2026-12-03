# QuoteDesk

## Prerequisites
- Node.js 20+
- npm
- MongoDB Atlas connection string

## Setup (Windows PowerShell)

1. Configure server environment variables:
   ```powershell
   Copy-Item server\.env.example server\.env
   ```
   Fill in `MONGODB_URI` and `GEMINI_API_KEY` in `server\.env`.

2. Install dependencies in both projects:
   ```powershell
   cd server
   npm install
   cd ..\client
   npm install
   ```

## Running in Development (Windows PowerShell)

Run the server in one terminal:
```powershell
cd server
npm run dev
```

Run the client in a second terminal (proxies `/api` to `http://localhost:4000`):
```powershell
cd client
npm run dev
```

## Verification Commands

Run in `server\` and `client\`:
```powershell
npm run build
npm run lint
npm run typecheck
npm test
```

## API
- `GET /api/health` — Returns `{ status: "ok" }`
- `GET /api/services` — Returns all services sorted by `name`
- `POST /api/leads` — Validates `{ name, email, message }`, saves lead with status `new`, returns `201`
- `GET /api/leads?status=` — Lists leads newest first, optionally filtered by `status` (`new` | `quoted`)
- `GET /api/leads/:id` — Returns `{ lead, estimates }` (`400` on invalid id, `404` if not found)
- `POST /api/leads/:id/estimates` — Validates `{ lineItems, replyMessage, aiDraft? }`, calculates totals on the server, saves the estimate, and marks the lead `quoted` (`201`)
- `POST /api/leads/:id/ai-draft` — Uses the configured AI service (`AI_MODEL` or `fake`) to draft `{ draft, totals, model, promptVersion }` without saving

## How the AI works
- The customer's message is wrapped in `<customer_message>` delimiters and sent as untrusted data alongside the service catalog (names, IDs, and units—never prices).
- Gemini returns structured JSON validated with `zod` (`QuoteDraft`), with a 15-second timeout and 1 retry before returning `503 AI_UNAVAILABLE`.
- Unknown `serviceId`s are dropped, and `calculateTotals` computes all prices and totals on the server from the `services` collection.
- Set `AI_MODEL=fake` in `server/.env` to use `FakeAiService` during local development without calling Gemini.


