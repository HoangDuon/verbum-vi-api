#!/usr/bin/env bash
#
# Verbum Vietnam API — cURL examples
#
# Usage:
#   bash examples/curl/requests.sh
#
# Configuration (optional):
#   export API_BASE_URL="https://verbum-vi-api.vercel.app/api/v1"
#
# Notes:
#   - The API is public and keyless. No Authorization header is required.
#   - Rate limits: 30 req/min overall, 15 req/min for /random and /search.

set -euo pipefail

BASE_URL="${API_BASE_URL:-https://verbum-vi-api.vercel.app/api/v1}"

# GET a path and fail loudly on HTTP errors (-f), following redirects (-L).
# Prints the JSON response body to stdout.
api_get() {
  local path="$1"
  local url="${BASE_URL}${path}"

  echo "GET ${url}"

  # -s silent, -S show errors, -f fail on HTTP >= 400, -L follow redirects
  if ! response="$(curl -sSfL "${url}")"; then
    echo "  Error: request failed (non-2xx response or network error)." >&2
    return 1
  fi

  echo "${response}"
  echo
}

echo "=== Verbum Vietnam API — cURL examples ==="
echo "Base URL: ${BASE_URL}"
echo

# 1. List the New Testament books
api_get "/books?testament=NT"

# 2. Book metadata (USFM code)
api_get "/books/JHN"

# 3. One chapter
api_get "/books/PSA/chapters/23"

# 4. A single verse — John 3:16
api_get "/books/JHN/chapters/3/verses/16"

# 5. A verse range — John 3:16-18
api_get "/books/JHN/chapters/3/verses/16-18"

# 6. Accent-free search ("yeu thuong" matches "yêu thương")
api_get "/search?q=yeu%20thuong&page=1&limit=5"

# 7. A random verse
api_get "/random"

echo "=== Done ==="
