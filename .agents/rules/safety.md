## Never
- Never let the AI set prices or totals. Prices come from the services collection; totals are calculated in code.
- Never use floats for money.
- Never commit secrets. Use .env (gitignored) and keep .env.example up to date.
- Never log API keys or full customer messages.
- Never call the real AI API from tests.
- Never delete, skip or weaken a failing test to make it pass. Fix the code, or stop and explain.
- Never finish a task without running lint, typecheck and tests in the folders you changed, and reporting the results.
