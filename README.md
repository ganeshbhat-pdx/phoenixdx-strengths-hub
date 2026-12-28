# PhoenixDX Strengths Hub

An internal site where PhoenixDX colleagues add their Gallup CliftonStrengths results and see how our strengths connect: a directory, a metrics hub, a "find my closest match" feature and a constellation of the whole company.

The hub starts empty and fills in as people upload their reports. No theme is ranked above another: every view describes where themes sit, never which is better.

## What's inside

| Page | What it does |
| --- | --- |
| **Sign in** | Work email and password through Firebase Authentication. Only `ALLOWED_EMAIL_DOMAINS` addresses get in, and each address must be confirmed through an emailed link. Forgotten passwords are reset by email. |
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

Next.js 15 (App Router) · React 19 · Firebase App Hosting · Firestore · Firebase Storage · Firebase Authentication · `unpdf` for PDF text · `motion` for animation · `d3-force` for the people web · `lucide-react` outline icons.

## Hosting on Firebase

The hub runs on **Firebase App Hosting** (the website), with **Firestore** (profiles and accounts), **Firebase Storage** (uploaded reports) and **Firebase Authentication** (sign-in). On App Hosting the server gets its Firebase access automatically, so there are no keys or passwords to store. App Hosting needs the project on the **Blaze** (pay-as-you-go) plan; at this size it normally stays within the free allowance.

One-time setup in the [Firebase console](https://console.firebase.google.com):

1. **Authentication → Get started → Sign-in method → Email/Password → Enable** (leave "Email link" off) → Save.
2. **Firestore Database → Create database →** location `australia-southeast1` (Sydney) **→ Start in production mode**.
3. **Storage → Get started → Start in production mode →** same location.
   Production mode blocks all browser access, which is what we want: only the hub's server reads and writes. The same rules are kept in [`firestore.rules`](firestore.rules) and [`storage.rules`](storage.rules).
4. **App Hosting → Get started →** region `asia-southeast1` (Singapore, the closest to Australia) **→** connect GitHub and pick this repo, branch `main`, root directory `/` **→** backend name `strengths-hub` **→** create or pick a web app when asked **→ Finish and deploy**.
5. When the first rollout is done, copy the `….hosted.app` address. Add it under **Authentication → Settings → Authorized domains**.
6. In App Hosting, open the backend's environment settings and add `ADMIN_EMAILS` with the first admin's work email, then roll out again. Set it there and never in this repo, which is public. Nobody is an admin until this is done.
7. Open the address and create your account. The first admin can make others admins on the **Admin** page, and they can do the same.

Every push to `main` redeploys automatically. `ALLOWED_EMAIL_DOMAINS` lives in [`apphosting.yaml`](apphosting.yaml); `ADMIN_EMAILS` is set only in the console.

## Run it locally

You need Node 22+, Java 21+ and the Firebase CLI (`npm i -g firebase-tools`). Development runs against the Firebase **emulators**, so nothing touches the real project.

```bash
npm install
npm run emulators                     # terminal 1: local Auth, Firestore and Storage
cp .env.example .env.local            # terminal 2 (the defaults point at the emulators)
npm run dev                           # http://localhost:3000
npm run seed:demo                     # optional: 40 made-up people (emulators only)
```

Sign-up confirmation emails aren't sent by the emulator; the link is printed in the emulator's terminal instead.

Tests and checks:

```bash
npm test             # parser + metrics unit tests
SAMPLE_REPORT=/path/to/a/report.pdf npm test   # also checks a real report (kept outside the repo)
npm run typecheck
```

## Privacy

Strengths reports are personal information. In this app:

- Every page, API route and report download requires a verified sign-in from a company email domain.
- Uploaded PDFs are stored in Firebase Storage with random file names. Security rules block all direct browser access; the server hands a report only to signed-in colleagues.
- People can create, edit and remove only their own card. Admins can do the same for anyone, and choose other admins.
- Earlier results are visible only to the person and admins. Removing a card deletes its reports, history and photo.
- When an admin adds a folder, files are checked in the browser. Only the reports being saved are uploaded.
- `.env*` and all `*.pdf` files are git-ignored. **Never commit real reports or keys.**

Natural next steps: company single sign-on (Microsoft or Google), a consent note on first upload, and an export for HR.

## Changelog

See [CHANGELOG.md](CHANGELOG.md). Add an entry under **Unreleased** with every change.

---

CliftonStrengths® and the 34 theme names are trademarks of Gallup, Inc. This internal tool is not affiliated with or endorsed by Gallup. Theme descriptions in the app are short summaries written for this hub.

## Standalone demo

`npm run demo:build` writes `demo/dist/index.html`: the whole site in one file, filled with made-up people. Open it in any browser. It uses the real screens and report reader; only sign-in and saving are replaced (see `demo/`), and nothing leaves the browser.
