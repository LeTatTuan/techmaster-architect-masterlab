<!-- BEGIN:read-md-first-rules -->

# Read AGENTS.md First — Every Conversation

At the very start of EVERY conversation, before doing anything else, you MUST:

1. Read this file (`AGENTS.md`) located at the project root.
2. Read `README.md` at the project root.
3. Only then respond to the user's request.

This rule applies unconditionally — no exceptions.

<!-- END:read-md-first-rules -->

<!-- BEGIN:masterlab-stack-rules -->

# Project Stack & Technical Guardrails

This project is **TechMaster Architect MasterLab** (`React 19`, `TypeScript`, `Vite 8`, `Tailwind CSS v4`).

- **No `<foreignObject>` in SVG:** All architecture & slide diagrams MUST be pure SVG so `src/utils/diagramExport.ts` exports clean SVG / 2x PNG without tainted canvas errors.
- **Keep Skeleton & Content Separated:** Build structural layout, tokens, and component frames cleanly before populating domain content.
- **Required Verification Commands:** After approved code changes, always verify `npm run lint` (`tsc --noEmit`) and `npm run build` (`vite build`) pass with 0 errors.

<!-- END:masterlab-stack-rules -->

<!-- BEGIN:always-plan-before-coding -->

# Always Plan Before Coding

Before writing or modifying ANY code in this project, you MUST:

1. Write a clear implementation plan explaining what you intend to do and why.
2. Ask the user for explicit approval before proceeding.
3. Do NOT write a single line of code until the user confirms.

This rule applies to ALL tasks — new features, refactoring, bug fixes, cleanup, and deletions.

<!-- END:always-plan-before-coding -->
