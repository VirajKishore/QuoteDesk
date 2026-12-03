# QuoteDesk

A small web app for one small business. Customers send a request through a form, the owner sees requests in an inbox, an AI drafts a quote and a reply, and the owner approves it as an estimate.

## Stack
- client/: React, Vite, TypeScript (strict), Material UI, React Router
- server/: Node.js 20+, Express, TypeScript (strict), Mongoose, zod, pino-http
- Database: MongoDB Atlas
- AI: Gemini through @google/genai. Model from AI_MODEL (default gemini-4-hydrogen). AI_MODEL=fake uses a fake service.
- Tests: Vitest, Supertest, mongodb-memory-server, React Testing Library

## Layout
- client/ and server/ are separate npm projects. Run commands inside each folder.
- server/src has routes/, models/, services/, middleware/ and schemas/.
- The developer uses Windows PowerShell. Give commands that work there.

## Conventions
- Validate every request body, query and URL param with zod.
- All errors go through one error middleware and return { error: { code, message } }.
- Money is stored and calculated in integer cents.
- Keep it simple: no extra libraries or features beyond what the task asks for.
- Every new endpoint or function gets tests in the same task.

## Never
- Never let the AI set prices or totals. Prices come from the services collection; totals are calculated in code.
- Never use floats for money.
- Never commit secrets. Use .env (gitignored) and keep .env.example up to date.
- Never log API keys or full customer messages.
- Never call the real AI API from tests.
- Never delete, skip or weaken a failing test to make it pass. Fix the code, or stop and explain.
- Never finish a task without running lint, typecheck and tests in the folders you changed, and reporting the results.
