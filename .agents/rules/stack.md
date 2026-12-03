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
