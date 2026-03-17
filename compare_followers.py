#!/usr/bin/env python3
"""Compare Instagram following vs followers JSON exports."""

from __future__ import annotations

import argparse
import json
from pathlib import Path


def normalize_username(value: str) -> str:
    return value.strip().lstrip("@").lower()


def load_following_from_json(path: Path) -> set[str]:
    data = json.loads(path.read_text(encoding="utf-8"))
    usernames: set[str] = set()

    # Instagram format:
    # {"relationships_following": [{"title": "username", ...}, ...]}
    for item in data.get("relationships_following", []):
        title = item.get("title")
        if isinstance(title, str) and title.strip():
            usernames.add(normalize_username(title))

    return usernames


def load_followers_from_json(path: Path) -> set[str]:
    data = json.loads(path.read_text(encoding="utf-8"))
    usernames: set[str] = set()

    # Instagram format:
    # [{"string_list_data": [{"value": "username", ...}]}]
    for item in data:
        for entry in item.get("string_list_data", []):
            value = entry.get("value")
            if isinstance(value, str) and value.strip():
                usernames.add(normalize_username(value))

    return usernames


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Find accounts you follow that do not follow you back."
    )
    parser.add_argument(
        "--following",
        type=Path,
        default=Path("following.json"),
        help="Path to Instagram following export JSON (default: following.json).",
    )
    parser.add_argument(
        "--followers",
        type=Path,
        default=Path("followers_1.json"),
        help="Path to Instagram followers export JSON (default: followers_1.json).",
    )
    parser.add_argument(
        "--save",
        type=Path,
        default=None,
        help="Optional path to save results as a text file.",
    )

    args = parser.parse_args()

    if not args.following.exists():
        parser.error(f"Following file not found: {args.following}")
    if not args.followers.exists():
        parser.error(f"Followers file not found: {args.followers}")

    following = load_following_from_json(args.following)
    followers = load_followers_from_json(args.followers)

    not_following_back = sorted(following - followers)

    print(f"Following count: {len(following)}")
    print(f"Followers count: {len(followers)}")
    print(f"Doesn't follow back: {len(not_following_back)}")
    print("-" * 40)

    if not not_following_back:
        print("Everyone you follow follows you back.")
    else:
        for username in not_following_back:
            print(username)

    if args.save:
        args.save.write_text("\n".join(not_following_back) + "\n", encoding="utf-8")
        print("-" * 40)
        print(f"Saved list to: {args.save}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
