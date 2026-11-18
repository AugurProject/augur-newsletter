# Augur newsletter

README.md is the canonical reference; read it before changing anything.

- Verify with `bun test`, `bun run typecheck`, `bun run lint` and `bun run build`.
- Tests and local runs never reach the network or a real mail service: keep `MAIL_TRANSPORT=log` and `ASTRO_TELEMETRY_DISABLED=1`.
- Schema changes go through `src/db/schema.ts` and `bun run db:generate`; commit the generated migration.
- UI follows the design canvas and the Augur design system; use the `.aug-*` classes and `src/styles/app.css` before writing new styles.
