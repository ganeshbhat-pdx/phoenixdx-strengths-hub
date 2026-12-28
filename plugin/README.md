# Strengths Hub as a Claude plugin

The plugin version of the hub. There is no server or database: results stay in a Google Drive folder, and the pages read it live through each viewer's own Drive connector.

| Folder | What it is |
| --- | --- |
| `strengths-hub/` | The plugin itself. This is what gets uploaded to Claude. |
| `strengths-hub/skills/ask` | Answers questions about results in a chat. |
| `strengths-hub/skills/dashboards` | Publishes the hub, or a new dashboard, as a live page. |
| `strengths-hub/skills/add-reports` | Adds new PDF reports to the register. |
| `dashboard-src/` | Source of the page. It reuses the website's components, so both look the same. |

## How the data flows

1. The Drive folder holds the PDF reports and a sheet, `Strengths Register` (name, role, team, email, test date, themes in order).
2. A page searches the folder and reads the register through the viewer's connector, and checks again every five minutes while open. A PDF with no row in the register is read directly, and shows as "Role not set".
3. Cards store what to show, never the results. Each viewer's saved dashboard is private to them.

The page holds no results, so someone without access to the folder sees none.

## Working on it

```bash
npm run build:plugin   # writes strengths-hub/skills/dashboards/assets/hub.html
npm test
claude plugin validate plugin/strengths-hub
```

Run `build:plugin` after changing `dashboard-src/`, or any website component it uses, and commit the result.

**This repository is public.** Never commit real reports, names, email addresses, folder ids or a page made for the real folder.
