<div align="center">

<img src="https://verbum-vi-api.vercel.app/Logo-new.png" alt="Verbum Vietnam API" width="96" />

# Verbum Vietnam API

**A read-only REST API for the Vietnamese Catholic Bible — 73 books, 1,176 chapters, 32,877 verses.**

Query any book, chapter or verse, run accent-free full-text search, and pull a random verse — all over a single, cacheable HTTP endpoint.

[![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)](#)
[![Status](https://img.shields.io/badge/status-live-brightgreen.svg)](https://catholic-bible-vi-server.vercel.app)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](./LICENSE)
[![OpenAPI](https://img.shields.io/badge/OpenAPI-3.0-6BA539.svg)](./docs/openapi.yaml)
[![Books](https://img.shields.io/badge/books-73-blue.svg)](#)
[![Verses](https://img.shields.io/badge/verses-32%2C877-blue.svg)](#)

[**Quickstart**](#quickstart) · [**API Reference**](#api-reference) · [**OpenAPI Spec**](./docs/openapi.yaml) · [**Postman**](./postman/collection.json) · [**Examples**](./examples)

</div>

---

## Overview

Verbum Vietnam API exposes the complete Vietnamese Catholic Bible (Bản dịch của Nhóm Phiên Dịch Các Giờ Kinh Phụng Vụ) as clean, predictable JSON. It is designed to be zero-friction: no sign-up, no API key, no SDK. Send a `GET` request to the public Base URL and you get verses back.

**Key features**

- **Public & keyless** — no authentication, no API key, no onboarding. Start calling it from the first request.
- **Complete Catholic canon** — all 73 books (46 Old Testament + 27 New Testament), identified by standard [USFM codes](#book-codes-usfm) or by numeric index (1–73).
- **Accent-free search** — `/search` normalizes Vietnamese diacritics, so `yeu thuong` matches `yêu thương`.
- **Read-only, deterministic & cacheable** — every response is safe to cache; most content is served with a 24-hour CDN cache, so responses are fast and cheap to consume.
- **Tiny payloads, huge dataset** — opt in to large responses with `?full=1`, otherwise the API returns only what you ask for.
- **Open standard docs** — an [OpenAPI 3.0 spec](./docs/openapi.yaml) you can import straight into Swagger UI, Postman, Insomnia or code generators.

---

## Quickstart

Test it in one command — no account, no key, nothing to install but `curl`:

```bash
curl -s "https://verbum-vi-api.vercel.app/api/v1/books/JHN/chapters/3/verses/16"
```

**Response**

```json
{
  "data": {
    "book_index": 50,
    "book_code": "JHN",
    "book_name": "Tin Mừng theo Thánh Gio-an",
    "chapter": "3",
    "total_verses": 1,
    "verses": [
      {
        "verse": "16",
        "verse_number": 16,
        "heading": null,
        "text": "“Thiên Chúa yêu thế gian đến nỗi đã ban Con Một, để ai tin vào Con của Người thì khỏi phải chết, nhưng được sống muôn đời."
      }
    ]
  }
}
```

That's the whole onboarding. For anything else, see the [API Reference](#api-reference).

---

## Base URL & Environments

| Environment | Base URL | Notes |
| ----------- | -------- | ----- |
| **Production** | `https://verbum-vi-api.vercel.app/api/v1` | Live, publicly available. Use this for everything. |
| **Sandbox** | _Not available_ | There is no separate sandbox. The production environment is read-only and safe to hammer within the [rate limits](#authentication--rate-limiting). |

Always version your integration against the `/api/v1` prefix. Non-versioned paths are not supported.

---

## Authentication & Rate Limiting

### Authentication

**None required.** Verbum Vietnam API is a public, read-only API. There is no API key, no bearer token and no OAuth flow. You do **not** need an `Authorization` header.

```bash
# This is a complete, valid request — no headers needed.
curl "https://verbum-vi-api.vercel.app/api/v1/random"
```

> The Postman collection and `.env.example` ship with an optional `api_key` / `API_KEY` placeholder. It is **reserved for future authenticated tiers** and can be left empty today. Do not expect it to change the response.

Because there is no key, there is no key to leak. The only security-relevant guidance is: **do not embed scraping loops** — respect the rate limits below, and cache responses on your side (the API already instructs CDNs to do this via `Cache-Control`).

### Rate limiting

Limits are per client IP, over a rolling 60-second window:

| Scope | Limit | Applies to |
| ----- | :---: | ---------- |
| Global | **30 requests / minute** | Every endpoint under `/api/v1` |
| Heavy | **15 requests / minute** | `/random` and `/search` |

Standard `RateLimit-*` headers are returned on every response. When you exceed a limit you get `429 Too Many Requests`:

```json
{ "error": "Too many requests. Please try again after 1 minute." }
```

**Recommended pattern:** fetch content once and cache it. Bible text never changes, so the same verse will always return the same bytes.

---

## Caching

Every endpoint sets `Cache-Control` so that CDNs and clients can cache aggressively:

| Endpoint | `Cache-Control` |
| -------- | --------------- |
| All endpoints except `/random` | `public, s-maxage=86400, stale-while-revalidate=604800` |
| `/random` | `public, s-maxage=60, stale-while-revalidate=600` |

The cache key is the **full request URL** (path + query string). `?full=1` and `?full=0` are different cache entries, and so are `?a=1&b=2` and `?b=2&a=1`.

---

## API Reference

All endpoints are `GET`, return `application/json`, and are served under `https://verbum-vi-api.vercel.app/api/v1`.

| Method | Endpoint | Description |
| :----: | -------- | ----------- |
| `GET` | [`/books`](#1-list-books) | List all books, optionally filtered by testament. |
| `GET` | [`/books/:bookId`](#2-get-a-book) | Book metadata (or full content with `?full=1`). |
| `GET` | [`/books/:bookId/chapters/:chapter`](#3-get-a-chapter) | All verses of one chapter. |
| `GET` | [`/books/:bookId/chapters/:chapter/verses/:verse`](#4-get-a-verse) | A single verse or a range (e.g. `16-18`). |
| `GET` | [`/search`](#5-search) | Accent-free full-text search across all verses. |
| `GET` | [`/random`](#6-random-verse) | A single random verse. |

### 1. List books

`GET /books`

Returns the summary metadata of every book. Filter with `?testament=OT` (Old Testament) or `?testament=NT` (New Testament).

**Query parameters**

| Name | Type | Required | Description |
| ---- | ---- | :------: | ----------- |
| `testament` | string | No | `OT` or `NT`. Case-insensitive. Omit for all 73 books. |

**Example**

```bash
curl -s "https://verbum-vi-api.vercel.app/api/v1/books?testament=NT"
```

**Response** (`200 OK`) — `total` reflects the filter:

```json
{
  "total": 27,
  "data": [
    {
      "index": 47,
      "code": "MAT",
      "testament": "NT",
      "name": "Tin Mừng theo Thánh Mát-thêu",
      "total_chapters": 28,
      "total_verses": 1071
    }
  ]
}
```

### 2. Get a book

`GET /books/:bookId`

Returns metadata for one book. Add `?full=1` to embed every chapter and verse (large response).

**Path parameters**

| Name | Type | Description |
| ---- | ---- | ----------- |
| `bookId` | string | A USFM code (`JHN`) or the numeric index (`50`). Case-insensitive. |

**Query parameters**

| Name | Type | Required | Description |
| ---- | ---- | :------: | ----------- |
| `full` | `1` | No | Include the full `chapters` array. Omit for metadata only. |

**Example — metadata (default)**

```bash
curl -s "https://verbum-vi-api.vercel.app/api/v1/books/JHN"
```

```json
{
  "data": {
    "index": 50,
    "code": "JHN",
    "testament": "NT",
    "name": "Tin Mừng theo Thánh Gio-an",
    "total_chapters": 21,
    "total_verses": 878
  }
}
```

**Example — full content**

```bash
curl -s "https://verbum-vi-api.vercel.app/api/v1/books/JHN?full=1"
```

```json
{
  "data": {
    "index": 50,
    "code": "JHN",
    "testament": "NT",
    "name": "Tin Mừng theo Thánh Gio-an",
    "total_chapters": 21,
    "total_verses": 878,
    "chapters": [
      { "chapter": "1", "total_verses": 51, "verses": [ /* ... */ ] }
    ]
  }
}
```

> `?full=1` on a large book can return several megabytes. Prefer [chapter](#3-get-a-chapter) and [verse](#4-get-a-verse) endpoints unless you genuinely need the whole book.

### 3. Get a chapter

`GET /books/:bookId/chapters/:chapter`

Returns every verse of a single chapter.

**Path parameters**

| Name | Type | Description |
| ---- | ---- | ----------- |
| `bookId` | string | USFM code or numeric index. |
| `chapter` | string | Chapter number. Some books contain named/non-numeric chapters (e.g. `introduction`); this value is passed through as-is. |

**Example**

```bash
curl -s "https://verbum-vi-api.vercel.app/api/v1/books/PSA/chapters/23"
```

**Response** (`200 OK`)

```json
{
  "data": {
    "book_index": 23,
    "book_code": "PSA",
    "book_name": "Sách Thánh Vịnh",
    "chapter": "23",
    "total_verses": 6,
    "verses": [
      { "verse": "1", "verse_number": 1, "heading": "ĐỨC CHÚA là mục tử", "text": "..." }
    ]
  }
}
```

### 4. Get a verse

`GET /books/:bookId/chapters/:chapter/verses/:verse`

Returns one verse or a contiguous range. The `verse` parameter accepts a single number (`16`) or a range (`16-18`). The response shape is identical to [Get a chapter](#3-get-a-chapter), with `verses` filtered and `total_verses` re-counted.

**Example — single verse**

```bash
curl -s "https://verbum-vi-api.vercel.app/api/v1/books/JHN/chapters/3/verses/16"
```

**Example — range**

```bash
curl -s "https://verbum-vi-api.vercel.app/api/v1/books/JHN/chapters/3/verses/16-18"
```

**Response** (`200 OK`) — shown for `JHN 3:16`:

```json
{
  "data": {
    "book_index": 50,
    "book_code": "JHN",
    "book_name": "Tin Mừng theo Thánh Gio-an",
    "chapter": "3",
    "total_verses": 1,
    "verses": [
      {
        "verse": "16",
        "verse_number": 16,
        "heading": null,
        "text": "“Thiên Chúa yêu thế gian đến nỗi đã ban Con Một, để ai tin vào Con của Người thì khỏi phải chết, nhưng được sống muôn đời."
      }
    ]
  }
}
```

### 5. Search

`GET /search`

Full-text search across every verse. Matching is **accent-insensitive**, so `yeu thuong` also matches `yêu thương`.

**Query parameters**

| Name | Type | Required | Description |
| ---- | ---- | :------: | ----------- |
| `q` | string | Yes | Search term. Empty or omitted returns a result set without filtering. |
| `page` | integer | No | Page number, 1-based. Default `1`. |
| `limit` | integer | No | Results per page, clamped to `1–100`. Default `20`. |

**Example**

```bash
curl -s "https://verbum-vi-api.vercel.app/api/v1/search?q=yeu%20thuong&page=1&limit=2"
```

**Response** (`200 OK`) — `total` is the total number of matching verses across all pages:

```json
{
  "query": "yeu thuong",
  "total": 94,
  "page": 1,
  "limit": 2,
  "results": [
    {
      "book_index": 1,
      "book_code": "GEN",
      "book_name": "Sách Sáng Thế",
      "chapter": "24",
      "verse": "67",
      "heading": null,
      "text": "Cậu I-xa-ác đưa cô Rê-bê-ca vào lều của bà Xa-ra mẹ cậu; cậu lấy cô làm vợ, cậu yêu thương cô và khuây khỏa được nỗi buồn mất mẹ."
    }
  ]
}
```

### 6. Random verse

`GET /random`

Returns one random verse from anywhere in the Bible. Handy for "verse of the day" widgets.

**Example**

```bash
curl -s "https://verbum-vi-api.vercel.app/api/v1/random"
```

**Response** (`200 OK`)

```json
{
  "data": {
    "book_index": 37,
    "book_code": "AMO",
    "book_name": "Sách Ngôn Sứ A-mốt",
    "chapter": "8",
    "verse": "3",
    "heading": null,
    "text": "Trong ngày đó, –sấm ngôn của ĐỨC CHÚA là Chúa Thượng–,\ntrong thánh điện sẽ vang lên những khúc ca ai oán,\nxác chết nằm la liệt khắp nơi, rồi bị quẳng đi trong thinh lặng.”"
  }
}
```

---

## Response format

- **Success** responses wrap the payload in a `data` key (except `/books` and `/search`, which return their own top-level object).
- **Verse objects** share a consistent shape:

| Field | Type | Description |
| ----- | ---- | ----------- |
| `verse` | string | Verse label as printed (usually the number as a string). |
| `verse_number` | integer | Numeric verse index within the chapter. |
| `heading` | string \| null | Section heading preceding the verse, if any. |
| `text` | string | The verse text (may contain `\n` for poetic lines). |

- **Book metadata objects** contain `index`, `code`, `testament`, `name`, `total_chapters`, `total_verses`.

---

## Error Handling

Errors are returned as JSON with a single `error` string and an appropriate HTTP status code.

```json
{ "error": "Book not found" }
```

| Status | Meaning | Typical cause |
| :----: | ------- | ------------- |
| `400` | Bad Request | Malformed inputs (e.g. a non-numeric `limit`/`page`, or `start > end` in a verse range). |
| `401` | Unauthorized | Not used — the API is public. Reserved for future authenticated tiers. |
| `403` | Forbidden | Not used — no authorization layer today. |
| `404` | Not Found | Unknown book/chapter/verse, e.g. `{"error":"Book not found"}`, `{"error":"Chapter not found"}`, `{"error":"Verse not found"}`. |
| `429` | Too Many Requests | Rate limit exceeded. Back off and retry after the `RateLimit-Reset` window. |
| `500` | Internal Server Error | Unexpected server fault. Safe to retry with exponential backoff. |

**Example error handling (JavaScript)**

```js
const res = await fetch(`${BASE_URL}/books/XYZ`);
if (!res.ok) {
  const { error } = await res.json();
  throw new Error(`API ${res.status}: ${error}`);
}
```

Always branch on the HTTP status code first, then read the `error` message for logging.

---

## Book codes (USFM)

Use either the code or the numeric `index` as `:bookId`. Old Testament books are `index` 1–46, New Testament 47–73.

<details>
<summary><strong>Old Testament (46 books)</strong></summary>

| # | Code | Name | # | Code | Name |
| :-: | :--: | ---- | :-: | :--: | ---- |
| 1 | `GEN` | Sách Sáng Thế | 24 | `PRO` | Sách Châm Ngôn |
| 2 | `EXO` | Sách Xuất Hành | 25 | `ECC` | Sách Giảng Viên |
| 3 | `LEV` | Sách Lê-vi | 26 | `SNG` | Sách Diễm Ca |
| 4 | `NUM` | Sách Dân Số | 27 | `WIS` | Sách Khôn Ngoan |
| 5 | `DEU` | Sách Đệ Nhị Luật | 28 | `SIR` | Sách Huấn Ca |
| 6 | `JOS` | Sách Giô-suê | 29 | `ISA` | Sách Ngôn Sứ I-sai-a |
| 7 | `JDG` | Sách Thủ Lãnh | 30 | `JER` | Sách Ngôn Sứ Giê-rê-mi-a |
| 8 | `RUT` | Sách Rút | 31 | `LAM` | Sách Ai Ca |
| 9 | `1SA` | Sách Sa-mu-en 1 | 32 | `BAR` | Sách Ba-rúc |
| 10 | `2SA` | Sách Sa-mu-en 2 | 33 | `EZK` | Sách Ngôn Sứ Ê-dê-ki-en |
| 11 | `1KI` | Sách Các Vua 1 | 34 | `DAN` | Sách Ngôn Sứ Đa-ni-en |
| 12 | `2KI` | Sách Các Vua 2 | 35 | `HOS` | Sách Ngôn Sứ Hô-sê |
| 13 | `1CH` | Sách Sử Biên 1 | 36 | `JOL` | Sách Ngôn Sứ Giô-en |
| 14 | `2CH` | Sách Sử Biên 2 | 37 | `AMO` | Sách Ngôn Sứ A-mốt |
| 15 | `EZR` | Sách Ét-ra | 38 | `OBA` | Sách Ngôn Sứ Ô-va-đi-a |
| 16 | `NEH` | Sách Nơ-khe-mi-a | 39 | `JON` | Sách Ngôn Sứ Giô-na |
| 17 | `TOB` | Sách Tô-bi-a | 40 | `MIC` | Sách Ngôn Sứ Mi-kha |
| 18 | `JDT` | Sách Giu-đi-tha | 41 | `NAM` | Sách Ngôn Sứ Na-khum |
| 19 | `EST` | Sách Ét-te | 42 | `HAB` | Sách Ngôn Sứ Kha-ba-cúc |
| 20 | `1MA` | Sách Ma-ca-bê 1 | 43 | `ZEP` | Sách Ngôn Sứ Xô-phô-ni-a |
| 21 | `2MA` | Sách Ma-ca-bê 2 | 44 | `HAG` | Sách Ngôn Sứ Khác-gai |
| 22 | `JOB` | Sách Gióp | 45 | `ZEC` | Sách Ngôn Sứ Da-ca-ri-a |
| 23 | `PSA` | Sách Thánh Vịnh | 46 | `MAL` | Sách Ngôn Sứ Ma-la-khi |

</details>

<details>
<summary><strong>New Testament (27 books)</strong></summary>

| # | Code | Name | # | Code | Name |
| :-: | :--: | ---- | :-: | :--: | ---- |
| 47 | `MAT` | Tin Mừng theo Thánh Mát-thêu | 62 | `2TI` | Thư 2 gửi ông Ti-mô-thê |
| 48 | `MRK` | Tin Mừng theo Thánh Mác-cô | 63 | `TIT` | Thư gửi ông Ti-tô |
| 49 | `LUK` | Tin Mừng theo Thánh Lu-ca | 64 | `PHM` | Thư gửi ông Phi-lê-môn |
| 50 | `JHN` | Tin Mừng theo Thánh Gio-an | 65 | `HEB` | Thư gửi tín hữu Híp-ri |
| 51 | `ACT` | Sách Công Vụ Tông Đồ | 66 | `JAS` | Thư của Thánh Gia-cô-bê |
| 52 | `ROM` | Thư gửi tín hữu Rô-ma | 67 | `1PE` | Thư 1 của Thánh Phê-rô |
| 53 | `1CO` | Thư 1 gửi tín hữu Cô-rin-tô | 68 | `2PE` | Thư 2 của Thánh Phê-rô |
| 54 | `2CO` | Thư 2 gửi tín hữu Cô-rin-tô | 69 | `1JN` | Thư 1 của Thánh Gio-an |
| 55 | `GAL` | Thư gửi tín hữu Ga-lát | 70 | `2JN` | Thư 2 của Thánh Gio-an |
| 56 | `EPH` | Thư gửi tín hữu Ê-phê-xô | 71 | `3JN` | Thư 3 của Thánh Gio-an |
| 57 | `PHP` | Thư gửi tín hữu Phi-líp-phê | 72 | `JUD` | Thư của Thánh Giu-đa |
| 58 | `COL` | Thư gửi tín hữu Cô-lô-xê | 73 | `REV` | Sách Khải Huyền |
| 59 | `1TH` | Thư 1 gửi tín hữu Thê-xa-lô-ni-ca | | | |
| 60 | `2TH` | Thư 2 gửi tín hữu Thê-xa-lô-ni-ca | | | |
| 61 | `1TI` | Thư 1 gửi ông Ti-mô-thê | | | |

</details>

---

## Examples

Runnable, copy-paste snippets in [`examples/`](./examples):

| Language | File | Runtime |
| -------- | ---- | ------- |
| cURL | [`examples/curl/requests.sh`](./examples/curl/requests.sh) | `bash` |
| JavaScript (native `fetch`, async/await) | [`examples/javascript/fetch-example.js`](./examples/javascript/fetch-example.js) | Node 18+ or browser |
| Python (`requests`) | [`examples/python/client.py`](./examples/python/client.py) | Python 3.8+ |

```bash
# cURL
bash examples/curl/requests.sh

# JavaScript
node examples/javascript/fetch-example.js

# Python
pip install requests
python examples/python/client.py
```

Each example reads its configuration from `API_BASE_URL` (see [`.env.example`](./.env.example)) and falls back to the public Base URL.

---

## OpenAPI & Tooling

- **[`docs/openapi.yaml`](./docs/openapi.yaml)** — OpenAPI 3.0 specification for the full surface.
- **[`postman/collection.json`](./postman/collection.json)** — Postman Collection v2.1 with `{{base_url}}` and `{{api_key}}` variables.

**Import into Postman:** File → Import → select `postman/collection.json`. Set the `base_url` variable to `https://verbum-vi-api.vercel.app/api/v1`.

**Preview the spec in Swagger UI:**

```bash
docker run -p 8080:8080 -e SWAGGER_JSON=/spec/openapi.yaml \
  -v "$(pwd)/docs:/spec" swaggerapi/swagger-ui
# then open http://localhost:8080
```

---

## Usage policy & attribution

- The API is **read-only** and provided as-is for non-commercial and evaluation use.
- The **Scripture text** is the Vietnamese Catholic translation by the **Nhóm Phiên Dịch Các Giờ Kinh Phụng Vụ** and remains the property of its rights holders. Attribute it when you display the text.
- The **MIT license** in this repository covers the documentation, specification and example code — **not** the Scripture text itself.
- Be a good citizen: cache responses and stay within the [rate limits](#authentication--rate-limiting).

---

## License

[MIT](./LICENSE) © Verbum Vietnam API contributors
