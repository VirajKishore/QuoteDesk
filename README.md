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
