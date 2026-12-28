# Changelog

All notable changes to the PhoenixDX Strengths Hub are recorded here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- **Standalone demo** (`npm run demo:build`): the whole site in one HTML file, using the real screens and report reader with 40 made-up people. It needs no server, Firebase or sign-up.
- Home opens on a turning globe of everyone in the hub, joined where they share themes. Point to a bubble to see who it is, or click to open their profile.
- "Two teams, side by side" (and by role) in the hub: a 34-petal strengths bloom for each, their domain mix, what both bring and what each adds. Profiles show a personal bloom.

- Soft cells that drift, merge and split behind the sign-in page, home, the match and every page background. Profile bubbles breathe gently. Both stay still when a computer is set to reduce motion.
- Buttons lean up to 4 pixels towards the pointer.
- **Admins.** Everyone signs in the same way. Admins can add, edit and remove anyone's card, and make other people admins on the new Admin page. Everyone else can create and edit only their own card. The first admin is set with `ADMIN_EMAILS` in the Firebase console and can't be removed from inside the hub. Signing in first no longer makes anyone an admin.
- **Add reports from a folder** (Admin page): drop in a folder with anything in it. The browser picks out the CliftonStrengths PDFs, reads them, matches people already in the hub, and asks only for details it couldn't find. Files that aren't reports never leave the computer. A staff list saved as CSV fills in emails, roles, teams, chapters and managers.
- Cards can be saved with gaps. A card made with someone's email becomes theirs when they sign in; a card without one can be claimed if the confirmed address fits the name. Either way they're asked to fill in what's missing.
- **Earlier results are kept.** A new report moves the old one into the card's history, and "Then and now" compares the two. Only the card's owner and admins see it.
- Results more than four years old show a reminder to take the assessment again, on the person's own card and on the Admin page, with a ready-written email to send.
- Links to Gallup's assessment for anyone who hasn't taken it.
- Profile photos, cropped and shrunk in the browser and shown everywhere a person appears.
- **Org chart and chapters** in the hub, filled from a CSV export. Choose anyone to see the strengths of everyone who reports up to them.
- A question box in the hub for chapters, teams, managers and themes, such as "show me the dev chapters breakdown".

### Changed
- Headings, numbers and initials use Outfit; reading text uses Inter. Both ship with the site, so it looks the same on every computer.
- One even gap between all sections, cards and columns. Buttons, emails and dates line up across each row of cards.
- The menu bar is solid, and the page fades out before reaching it.
- The match animation pours the two bubbles into each other as liquid.
- The constellation is larger, shows light moving along the chosen person's branches, and keeps its details beside the graph. The people web spreads across the whole panel. Scrolling moves the page instead of zooming.
- Removing a profile asks for confirmation on the page.
- The demo people moved to `scripts/demo-people.mjs`, shared by the seed script and the standalone demo. The people themselves are unchanged.

### Fixed
- Links to a theme from inside the hub now open that theme.
- Several screens ran off the side on phones.

## [0.3.0] - 2026-12-17

### Changed
- **Hosting moved to Firebase**, which PhoenixDX already pays for: App Hosting runs the site, Firestore holds profiles and accounts, and Firebase Storage holds uploaded reports. The server gets its access automatically, so no keys or connection strings are stored anywhere.
- **Sign-in now uses Firebase Authentication.** New accounts must confirm their email through a link before they can sign in, so nobody can sign up as a colleague. Added "Forgotten your password?" with an emailed reset link. Only `ALLOWED_EMAIL_DOMAINS` addresses are accepted, checked again on the server.
- Sessions are Firebase session cookies (`__session`, httpOnly, 14 days), checked on every page and API call. Signing out ends the session everywhere.
- `npm run seed:demo` and `npm run reset:demo` now run against the local Firebase emulators only.

### Added
- `apphosting.yaml`, `firebase.json`, and `firestore.rules` / `storage.rules`, which deny all direct browser access.
- Local development on the Firebase emulators (`npm run emulators`).

### Fixed
- Uploaded reports were saved empty: the PDF reader took over the file's memory while reading it. The reader now works on a copy, and a test guards against it.

### Removed
- Render and Supabase setup (`render.yaml`, `supabase/`) and the `postgres`, `jose` and `bcryptjs` dependencies.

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
