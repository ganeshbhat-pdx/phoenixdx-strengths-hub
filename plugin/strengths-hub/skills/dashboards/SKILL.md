---
name: dashboards
description: Publishes the PhoenixDX Strengths Hub, or a new dashboard of CliftonStrengths charts, as a page that reads the Strengths folder in Google Drive live. Use to set up the hub, show the demo, or turn a strengths question into a dashboard to keep or share.
---

# Build a live strengths dashboard

Every page comes from one ready-made file, `assets/hub.html`. Don't write a new page or copy results into one: `scripts/make_page.py` sets what the page shows, and the page works out the numbers from Drive each time it opens.

## 1. Choose the page

- **The whole hub** (home, ask, directory, comparisons, match, constellation): no cards file.
- **One dashboard**: write the cards file below.
- **The demo**: made-up people, no Drive. Use `--demo`.

## 2. Find the folder (not for the demo)

With the person's Google Drive connector, find the folder `PhoenixDX Strengths` and check that it holds a spreadsheet called `Strengths Register`. Note the folder's id, the connector's name exactly as Claude shows it, and the exact names of its tools that search files and read a file's content.

The page was written for Google's own tools: `search_files` takes `query` (with `'<folder id>' in ancestors`) and returns `files`, and `read_file_content` takes `fileId` and returns `fileContent`. If this connector's tools take or return something else, stop and tell the person that the page needs adapting to that connector.

If there is no folder yet, explain the layout and offer to create it. Create nothing in Drive without a yes:

- a folder `PhoenixDX Strengths`, shared only with the people who should see results
- inside it, a Google Sheet `Strengths Register` with the columns Name, Role, Team, Email, Test date, Theme 1 to Theme 34
- everyone's PDF reports, in the folder or any folder inside it

## 3. Write the cards (one dashboard only)

```json
{
  "title": "Leadership at a glance",
  "subtitle": "How our leaders like to work, and whose perspective to invite in",
  "cards": [
    { "title": "Leadership domain mix", "kind": "domains", "filter": { "teams": ["Leadership"] } },
    { "title": "Themes rare in Leadership", "kind": "gaps", "filter": { "teams": ["Leadership"] } }
  ]
}
```

| `kind` | Shows |
| --- | --- |
| `domains` | domain mix of the group |
| `themes` | most common themes |
| `gaps` | themes few or none of the group hold |
| `people` | matching people; add `sortDomain` to order them by a domain |
| `compare` | domain mix side by side, `by` team or role |
| `heatmap` | every theme by team or role |
| `signature` | themes each team or role holds more than the company |
| `pairs` | people with the most overlap |

Optional on any card: `filter` with `teams`, `roles`, `people`, `themes` (any of them) or `leadDomain`; `depth` 5 or 10; `by` `team` or `role`; `limit`. Domain ids: `executing`, `influencing`, `relationship`, `strategic`. Use the exact team, role and people names in the register. Put no numbers in titles, because they would go out of date. Two to six cards is plenty.

## 4. Make and publish it

Run from this skill's folder:

```bash
python3 scripts/make_page.py --out /tmp/strengths/index.html --folder-id ID --connector "NAME" [--search-tool TOOL] [--read-tool TOOL] [--cards cards.json]
python3 scripts/make_page.py --out /tmp/strengths/index.html --demo
```

Publish that file as an artifact without reading it into the conversation. The script prints the capabilities to declare; declare exactly those. If this session can't publish artifacts, say so.

## 5. Tell the person

- It starts private. They share it from the page's Share button, with named people rather than everyone.
- Each viewer needs the same Drive connector connected and access to the folder. The first time, Claude asks them to allow the page to use it. Without access they see the page and no results.
- Someone with the page can't change anything in Drive from it.

Strengths describe how someone likes to work. Don't build pages that score or rank people, or that support hiring, pay, performance or redundancy decisions. Never publish results to a public link.
