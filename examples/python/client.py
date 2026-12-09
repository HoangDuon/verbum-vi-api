#!/usr/bin/env python3
"""Verbum Vietnam API — Python example (requests)

Usage:
    pip install requests
    python examples/python/client.py

Configuration (optional):
    API_BASE_URL="https://verbum-vi-api.vercel.app/api/v1" \
        python examples/python/client.py

Notes:
    - Public, keyless API. No Authorization header is required.
    - Rate limits: 30 req/min overall, 15 req/min for /random and /search.
"""

import os
import sys

import requests

BASE_URL = os.environ.get(
    "API_BASE_URL", "https://verbum-vi-api.vercel.app/api/v1"
)

session = requests.Session()
session.headers.update({"Accept": "application/json"})


def api_get(path, params=None):
    """GET a path from the API and return parsed JSON.

    Raises requests.HTTPError (with the API's error message when available)
    on non-2xx responses, and requests.RequestException on network errors.
    """
    url = f"{BASE_URL}{path}"
    response = session.get(url, params=params, timeout=15)

    if not response.ok:
        message = response.text
        try:
            body = response.json()
            message = body.get("error", message)
        except ValueError:
            pass
        raise requests.HTTPError(
            f"GET {path} failed: {response.status_code} {message}",
            response=response,
        )

    return response.json()


def main():
    print(f"Base URL: {BASE_URL}\n")

    # 1. List the New Testament books
    books = api_get("/books", params={"testament": "NT"})
    print(f"New Testament books: {books['total']}")
    print(f"  First: {books['data'][0]['code']} — {books['data'][0]['name']}\n")

    # 2. Book metadata
    book = api_get("/books/JHN")["data"]
    print(f"Book: {book['name']} ({book['total_chapters']} chapters)\n")

    # 3. A single verse — John 3:16
    verse = api_get("/books/JHN/chapters/3/verses/16")["data"]
    v = verse["verses"][0]
    print(f"{verse['book_name']} {verse['chapter']}:{v['verse']}")
    print(f"  {v['text']}\n")

    # 4. A verse range — John 3:16-18
    verse_range = api_get("/books/JHN/chapters/3/verses/16-18")["data"]
    print(f"Range 3:16-18 returned {verse_range['total_verses']} verses\n")

    # 5. Accent-free search
    search = api_get("/search", params={"q": "yeu thuong", "page": 1, "limit": 3})
    print(f"Search 'yeu thuong': {search['total']} matches")
    for r in search["results"]:
        print(f"  {r['book_code']} {r['chapter']}:{r['verse']}")
    print()

    # 6. A random verse
    rv = api_get("/random")["data"]
    print(f"Random: {rv['book_name']} {rv['chapter']}:{rv['verse']}")
    print(f"  {rv['text']}")


if __name__ == "__main__":
    try:
        main()
    except requests.HTTPError as err:
        print(f"\nError: {err}", file=sys.stderr)
        sys.exit(1)
    except requests.RequestException as err:
        print(f"\nNetwork error: {err}", file=sys.stderr)
        sys.exit(1)
