# Changelog

All notable changes to the PhoenixDX Strengths Hub are recorded here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- Claude plugin version of the hub (`plugin/`): ask questions in a chat, publish the hub or a new dashboard as a live page, and add new reports. Results stay in a Google Drive folder that each viewer reads through their own Drive connector.
- "Ask" and "My dashboard" pages in the plugin's hub, and a demo mode with a simulated Drive folder and the same made-up people as `npm run seed:demo`.
- `npm run build:plugin` builds the plugin's page from the website's own components.

## [Unreleased]

## [0.2.0] - 2026-12-17

### Added
- Free hosting setup: a Render Blueprint (`render.yaml`) and step-by-step Render + Supabase instructions in the README.
- Uploaded reports are stored in a private Supabase Storage bucket (PDF only, 15 MB limit), created automatically on the first upload. Local development still keeps reports on disk when Supabase isn't configured.
- `supabase/` folder recording the schema (`migrations/`) and the reports bucket (`config.toml`) for the strengths-hub project.

### Changed
- The database moved from a local SQLite file to Postgres (Supabase), so data survives redeploys on hosts without a disk. Tables are created on first use, with Row Level Security switched on so Supabase's public API can't read them.
- `npm run seed:demo` and `npm run reset:demo` now work against `DATABASE_URL`.

### Removed
- The `better-sqlite3` dependency.

## [0.1.0] - 2026-12-17

### Added
- **Sign in and accounts.** Email and password sign-in restricted to company email domains (`ALLOWED_EMAIL_DOMAINS`). The first account and any `ADMIN_EMAILS` become admins who can manage every profile. Every page, report and API sits behind sign-in.
- **Report upload and parser.** Upload a Gallup CliftonStrengths 34, Top 10 or Top 5 PDF; the server reads the ranked themes, the name and the assessment date. Manual top-five entry when a PDF can't be read.
- **Employee directory.** Name, role, team, company email, test date, top five themes and the original report. Search, filter by team or theme, and sort.
- **Profiles.** Top five with descriptions, domain mix ring, full 34-theme ranking and the colleagues each person shares the most with.
- **Hub** with a view dropdown: whole company, compare by team, compare by role, sort by domain (including Influencing for leadership), spotlight one theme, groups who share a theme, and closest pairs. Includes a team-by-theme map, signature themes per team and distinctive themes.
- **Find my closest match.** Rank-weighted comparison of top-ten themes with an animated bubble reveal, the match's role, team and email, shared themes and a one-click "say hello" email.
- **Constellation.** A radial strengths tree (company → domains → 34 themes → people, with a branch to each person's top five) and a people web linking colleagues who share two or more top-five themes. Hover, tap, search, zoom and pan.
- **Design.** PhoenixDX brand colours and marks, frosted glass surfaces, slow liquid colour fields, Motion animations, a distinct colour for each of the 34 themes grouped by domain hue, large type and generous targets. Respects reduced-motion settings.
- **Demo data.** `npm run seed:demo` adds 40 fictional people (all `@example.com`) and a demo login; `npm run reset:demo` removes them.
- Unit tests for the parser and the metrics (`npm test`).
