---
description: Review the current changes
---

Review the uncommitted changes and report without changing any files:
1. Library calls that may not exist in our installed versions (check package.json).
2. Money handled as a float, or any price or total coming from the client or the AI.
3. Missing validation or error handling.
4. Tests that only repeat the implementation instead of checking behavior.
5. Changes outside what the task asked for.
6. Secrets or sensitive data in code or logs.
End with a short list of issues, most serious first, with file and line.
