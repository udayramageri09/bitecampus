# CONTRIBUTING

This is a solo-owner pilot project (`CLAUDE.md`), but these conventions keep the history and reviews consistent.

## Branches
`feat/<short-description>` per milestone (e.g. `feat/m2-auth`). Never push directly to `main`; open a pull request.

## Commits
[Conventional Commits](https://www.conventionalcommits.org/): `type(scope): summary`, e.g. `feat(auth): add session cookies`. Common types: `feat`, `fix`, `chore`, `docs`, `refactor`, `test`. No `Co-Authored-By` or other AI-attribution trailers — see `CLAUDE.md` golden rule 3.

## Running things locally
```powershell
npm install
npm run dev          # web (5173) + api (3000)
npm run typecheck
npm run lint
npm test
npm run build
```
See `docs/guides/SETUP_WINDOWS.md` for first-time setup and `docs/guides/DAILY_WORKFLOW.md` for the day-to-day loop.

## Database changes
Additive migrations only — see `docs/DATABASE_DESIGN.md` §8 and the `/db-change` skill. Never run a destructive command (`migrate reset`, `db push --force-reset`, `DROP`) without explicit approval.

## Where the rules live
`CLAUDE.md` is the source of truth for how this repo is built (golden rules, engineering standards, the audit checklist). `docs/ARCHITECTURE.md` is the source of truth for module boundaries and layout.
