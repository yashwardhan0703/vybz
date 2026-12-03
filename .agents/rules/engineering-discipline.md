# Engineering & Verification Discipline Rules

1. **Read Before Editing:**
   - Never edit any file without reading its relevant lines first in the current session.

2. **Strict Task Scope:**
   - Only modify files directly required for the requested task. Never make unrequested edits to unrelated files.

3. **Run Checks After Every Change:**
   - Always run the relevant build, lint, or verification tests (`npm run build`, `npm run lint`, `curl`, `apksigner`, etc.) after making code changes.

4. **Proof Before Completion:**
   - Never report a task as complete until the final verification run passes and its exact observed output confirms the fix works without regressions.
