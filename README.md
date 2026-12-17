# PhoenixDX Strengths Hub

An internal site where PhoenixDX colleagues add their Gallup CliftonStrengths results and see how our strengths connect: a directory, a metrics hub, a "find my closest match" feature and a constellation of the whole company.

The hub starts empty and fills in as people upload their reports. No theme is ranked above another: every view describes where themes sit, never which is better.

## What's inside

| Page | What it does |
| --- | --- |
| **Sign in** | Work email and password. Only addresses on `ALLOWED_EMAIL_DOMAINS` can create accounts. |
| **Home** | Headline numbers, the company's domain balance and the most common top-five themes. |
| **Directory** | Everyone's name, role, team, email, test date, top five and report. Search, filter and sort. |
| **Add / edit results** | Drop in the Gallup PDF and the ranked themes, name and date are read automatically. Top five can also be entered by hand. |
| **Profile** | Top five, domain mix, full ranking and who they share the most with. |
| **Hub** | One dropdown to switch views: whole company, compare by team or role, sort by domain, spotlight a theme, shared-theme groups, closest pairs. |
| **Match** | Finds the colleague whose top ten overlaps yours the most, with an animated reveal and their contact details. |
| **Constellation** | A radial "strengths tree" and a "people web" showing how everyone links through shared themes. |

## About CliftonStrengths

The assessment ranks 34 themes. Gallup groups them into four domains, which the hub uses for colour and for the domain views:

- **Executing**: Achiever, Arranger, Belief, Consistency, Deliberative, Discipline, Focus, Responsibility, Restorative
- **Influencing**: Activator, Command, Communication, Competition, Maximizer, Self-Assurance, Significance, Woo
- **Relationship Building**: Adaptability, Connectedness, Developer, Empathy, Harmony, Includer, Individualization, Positivity, Relator
- **Strategic Thinking**: Analytical, Context, Futuristic, Ideation, Input, Intellection, Learner, Strategic

Sources: [Gallup: CliftonStrengths domains](https://www.gallup.com/cliftonstrengths/en/253736/cliftonstrengths-domains.aspx), [Gallup: the 34 themes](https://www.gallup.com/cliftonstrengths/en/253715/cliftonstrengths-themes.aspx).

### How the metrics work

- **Top five / top ten counts**: how many people hold a theme in their top five (or ten).
- **Domain mix**: each person's top ten, weighted so rank 1 counts 10 and rank 10 counts 1, summed by domain and turned into shares. Groups use the average of their members.
- **Signature themes**: themes a team or role holds more often than the company overall.
- **Similarity / match score**: rank-weighted overlap of two people's top ten (0 to 100%). A theme both people rank highly counts more than one they both rank lower.

## Tech

Next.js 15 (App Router) · React 19 · SQLite via `better-sqlite3` · `jose` signed session cookies · `bcryptjs` · `unpdf` for PDF text · `motion` for animation · `d3-force` for the people web · `lucide-react` outline icons.

## Run it locally

```bash
npm install
cp .env.example .env.local      # then set SESSION_SECRET
npm run dev                     # http://localhost:3000
```

Create an account with a `@phoenix-dx.com` email. The first account becomes an admin.

To see the hub full of (fictional) people:

```bash
npm run seed:demo    # 40 made-up people + login demo@example.com / strengths-demo
npm run reset:demo   # removes only the demo people and demo login
```

Tests and checks:

```bash
npm test             # parser + metrics unit tests
SAMPLE_REPORT=/path/to/a/report.pdf npm test   # also checks a real report (kept outside the repo)
npm run typecheck
```

## Deploying

The app needs a Node 20+ host with a **persistent disk** for `DATA_DIR` (the SQLite database and uploaded PDFs), for example a small VM, Azure App Service with a mounted share, Fly.io or Railway with a volume. Serverless hosts without a disk won't keep data.

```bash
npm ci && npm run build
SESSION_SECRET=... ALLOWED_EMAIL_DOMAINS=phoenix-dx.com ADMIN_EMAILS=hr@phoenix-dx.com DATA_DIR=/var/lib/strengths npm start
```

Serve it over HTTPS (session cookies are `Secure` in production) and back up `DATA_DIR`.

## Privacy

Strengths reports are personal information. In this app:

- Every page, API route and report download requires sign-in; signing up is limited to company email domains.
- Uploaded PDFs are stored in `DATA_DIR/reports` with random file names and are never served publicly.
- People can edit or remove their own profile (which deletes their report); admins can do the same for anyone.
- `data/` and all `*.pdf` files are git-ignored. **Never commit real reports or the database.**

Natural next steps: single sign-on with Microsoft Entra ID (to replace passwords), a consent note on first upload, and an export for HR.

## Changelog

See [CHANGELOG.md](CHANGELOG.md). Add an entry under **Unreleased** with every change.

---

CliftonStrengths® and the 34 theme names are trademarks of Gallup, Inc. This internal tool is not affiliated with or endorsed by Gallup. Theme descriptions in the app are short summaries written for this hub.
