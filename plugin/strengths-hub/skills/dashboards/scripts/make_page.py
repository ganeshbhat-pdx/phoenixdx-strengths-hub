#!/usr/bin/env python3
"""Writes a strengths dashboard page from assets/hub.html and prints the capabilities to declare."""
import argparse
import html
import json
import re
import sys
from pathlib import Path

KINDS = {"domains", "themes", "gaps", "people", "compare", "heatmap", "signature", "pairs"}
CONFIG = re.compile(r'(<script id="hub-config" type="application/json">).*?(</script>)', re.S)


def main() -> None:
    a = argparse.ArgumentParser(description=__doc__)
    a.add_argument("--out", required=True, type=Path)
    a.add_argument("--demo", action="store_true", help="made-up people, no Drive")
    a.add_argument("--folder-id")
    a.add_argument("--connector", help="the Drive connector's name exactly as Claude shows it")
    a.add_argument("--search-tool", default="search_files")
    a.add_argument("--read-tool", default="read_file_content")
    a.add_argument("--register", default="Strengths Register")
    a.add_argument("--refresh-minutes", type=int, default=5)
    a.add_argument("--cards", type=Path, help="JSON file with title, subtitle and cards")
    o = a.parse_args()

    if not o.demo:
        if not o.connector or not o.folder_id:
            sys.exit("Give --folder-id and --connector, or use --demo.")
        if not re.fullmatch(r"[\w-]{10,}", o.folder_id):
            sys.exit("--folder-id is the part of the folder's link after /folders/, with nothing else.")

    dashboard = None
    if o.cards:
        dashboard = json.loads(o.cards.read_text("utf-8"))
        cards = dashboard.get("cards")
        if not dashboard.get("title") or not isinstance(cards, list) or not cards:
            sys.exit("The cards file needs a title and at least one card.")
        for i, c in enumerate(cards, 1):
            if not c.get("title") or c.get("kind") not in KINDS:
                sys.exit(f"Card {i} needs a title and one of these kinds: {', '.join(sorted(KINDS))}.")

    config = {"mode": "demo" if o.demo else "live", "dashboard": dashboard}
    if not o.demo:
        config |= {
            "connector": o.connector,
            "tools": {"search": o.search_tool, "read": o.read_tool},
            "folderId": o.folder_id,
            "register": o.register,
            "refreshMinutes": o.refresh_minutes,
        }

    page = (Path(__file__).resolve().parent.parent / "assets" / "hub.html").read_text("utf-8")
    blob = json.dumps(config, ensure_ascii=False).replace("<", "\\u003c")
    page, n = CONFIG.subn(lambda m: m[1] + blob + m[2], page, count=1)
    if n != 1:
        sys.exit("hub.html has no settings block. Rebuild it.")
    if dashboard:
        page = re.sub(r"<title>.*?</title>", lambda _: f"<title>{html.escape(dashboard['title'])}</title>", page, count=1)
    o.out.parent.mkdir(parents=True, exist_ok=True)
    o.out.write_text(page, "utf-8")

    caps: dict = {}
    if not dashboard:
        caps |= {"sample": {}, "db": {}, "user": {}}
    if not o.demo:
        caps["mcp"] = {"servers": [{"server": o.connector, "tools": [o.search_tool, o.read_tool]}]}
    print(f"Wrote {o.out}")
    print("Capabilities to declare: " + json.dumps(caps, ensure_ascii=False))


if __name__ == "__main__":
    main()
