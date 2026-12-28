# WeddingDost — backend flow

Status: built and running locally. The public website is still the static site on GitHub Pages. The API runs from `server/`.

## 1. What the backend does

| Site feature | Before | Now |
| --- | --- | --- |
| Vendor list, tabs, search | 12 vendors in `app.js`, filtered in the browser | `GET /api/vendors` reads the database and filters on the server |
| Header search dialog | Reused the local filter | Same vendors API; text like "photographer in Jaipur" becomes a category, a city and words |
| Log in button | Browser alert | Phone OTP login with a cookie session and a small dialog |
| Write a review | Thank-you text, nothing stored | Stored with status `pending`; admin approves with the admin key |
| Send app link form | Checked 10 digits, sent no SMS | Sends an SMS with the download link (dev outbox when MSG91 is not set) |
| Ask Dost AI chat | Fixed keyword replies in the browser | Sends messages to the API, which calls BytePlus ModelArk; falls back to short fixed replies when AI is off or fails |

If the API cannot be reached, the page still works as before: vendors come from the built-in list and chat uses local fixed replies.

## 2. Shape

```
Browser (index.html, app.js, styles.css)
   |  HTTPS, JSON, cookie wd_session
   v
WeddingDost API  (server/src, Node.js built-in http, no npm packages)
   |-- SQLite file     server/data/weddingdost.db (node:sqlite)
   |-- SMS gateway     MSG91 when MSG91_AUTH_KEY is set, else dev outbox
   `-- AI provider     BytePlus ModelArk when ARK_API_KEY is valid, else fixed replies
```

Rules in the code:

- API keys, database file and session secret stay on the server. `server/.env` is excluded from git through `.git/info/exclude`.
- CORS allows only origins in `ALLOWED_ORIGINS`, with credentials.
- Session cookie `wd_session`: `HttpOnly`, `SameSite=Lax` (or `None; Secure` when `COOKIE_SAMESITE=None`), 30 days.
- Every open route has a rate limit (in memory, one server process).
- All errors use one shape: `{ "error": { "code": "INVALID_PHONE", "message": "Enter a 10 digit mobile number." } }`.
- Logs carry a request id. Phone numbers are masked.
- The static server exposes only `index.html`, `styles.css`, `app.js`, `font.css`, `OFL.txt`. `server/`, `docs/` and `.git/` are not served.

## 3. Run and test

```bash
# from the repo root
cp server/.env.example server/.env      # first time only; fill the values
node server/src/index.js                # site + API on http://127.0.0.1:8787
cd server && npm test                   # API flow tests (node --test)
```

`server/package.json` has no dependencies. Node 22.5 or newer is needed for `node:sqlite`.

## 4. Config (`server/.env`)

| Name | Use |
| --- | --- |
| `PORT`, `HOST` | Listen address. Default `8787`, `127.0.0.1`. A `PORT=0` from a runner is ignored. |
| `NODE_ENV` | `production` turns off dev shortcuts (no `devCode`, SMS must be configured). |
| `ALLOWED_ORIGINS` | Comma separated site origins for CORS with cookies. |
| `DATABASE_PATH` | SQLite file path from the repo root. Default `server/data/weddingdost.db`. |
| `SESSION_SECRET` | Long random string. Hashes OTP codes. Required in production. |
| `ADMIN_KEY` | Sent as `X-Admin-Key` to approve or reject reviews. |
| `ARK_API_KEY`, `ARK_MODEL`, `ARK_BASE_URL` | BytePlus ModelArk for Dost AI. Base URL `https://ark.ap-southeast.bytepluses.com/api/v3`. |
| `MSG91_AUTH_KEY`, `MSG91_OTP_TEMPLATE_ID`, `MSG91_APP_LINK_TEMPLATE_ID` | SMS. Leave the auth key empty to use the dev outbox. |
| `APP_DOWNLOAD_URL` | Link sent in the app download SMS. |
| `COOKIE_SAMESITE` | `Lax` (default, same-site) or `None` (API on another site, needs HTTPS). |

## 5. Files

```
server/
  package.json            scripts: start, test
  .env.example            list of settings, no secrets
  src/
    index.js              starts the HTTP server
    app.js                router: vendors, auth, reviews, app link, chat, static files
    config.js             reads server/.env and process.env
    db.js                 opens SQLite, runs schema, seeds 12 vendors
    schema.sql            tables
    seed-data.js          the 12 starter vendors
    auth.js               token/code hashing, 429 helper
    http.js               errors, JSON body, cookies, client IP, mask phone
    validate.js           category list, phone check
    rate-limit.js         in-memory sliding window
    sms.js                MSG91 adapter + dev outbox
    ai.js                 BytePlus chat call + fallback replies
  test/api.test.js        flow tests
  data/weddingdost.db     local database (not in git)
```

## 6. Data model

Full SQL in `server/src/schema.sql`. SQLite types; times are unix milliseconds.

- `vendors` — slug, name, category (one of `Venues`, `Photographers`, `Makeup`, `Decorators`, `Invitations`, `Mehndi`), city, price, unit, rating_avg, review_count, is_active.
- `users` — id, phone (10 digits, unique), name.
- `otp_codes` — phone, code_hash (keyed hash), expires_at (5 min), attempts (max 5), consumed_at.
- `sessions` — user_id, token_hash (SHA-256), expires_at (30 days).
- `reviews` — user_id, body (20 to 1000 characters), status (`pending`, `approved`, `rejected`).
- `app_link_requests` — phone, sent_at.
- `chat_threads` — id (uuid), user_id or guest_token_hash.
- `chat_messages` — thread_id, role (`user`, `assistant`), content.

## 7. API

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | none | Liveness check |
| GET | `/api/vendors` | none | List and filter vendors |
| POST | `/api/auth/otp` | none | Send a 6 digit login code |
| POST | `/api/auth/verify` | none | Check the code and set the session cookie |
| GET | `/api/auth/me` | cookie | `{ user }` or `{ user: null }` for guests (always 200) |
| POST | `/api/auth/logout` | cookie | End the session |
| POST | `/api/reviews` | cookie | Save a review as `pending` (401 when logged out) |
| POST | `/api/app-link` | none | Send the app download SMS |
| POST | `/api/chat/threads` | none | Start a chat thread; guests get a `guestToken` |
| POST | `/api/chat/threads/:id/messages` | cookie or `X-Guest-Token` | Send one message, get one reply |
| PATCH | `/api/admin/reviews/:id` | `X-Admin-Key` | Approve or reject a review |

`GET /api/vendors` query: `category`, `city`, `q`, `page` (default 1), `limit` (default 12, max 50). Each word of `q` must match the name, category, city or price (max 6 words).

```json
{
  "items": [
    { "slug": "royal-garden-banquets", "name": "Royal Garden Banquets",
      "category": "Venues", "city": "Delhi NCR", "price": 1800,
      "unit": "per plate", "rating": 4.8, "reviews": 212 }
  ],
  "total": 1, "page": 1, "limit": 12
}
```

Bad values (unknown category, `limit` over 50, `page` under 1) return 400.

## 8. Flows

### 8.1 Browse and search vendors

1. Page loads. `fetchVendors()` calls `GET /api/vendors?limit=50`.
2. User picks a tab, a city link, or types. Typing waits 250 ms, then calls again with `category`, `city`, `q`.
3. Server checks the query, runs one indexed select, returns `items` and `total`.
4. Client draws the cards, shows `total`, and toggles `#emptyState`. Older responses are ignored with a sequence number.
5. On a network error the client uses the built-in vendor list. Other errors show the server message.

### 8.2 Log in with phone OTP

Send a code:

1. Client checks the phone: 10 digits, starts with 6-9.
2. `POST /api/auth/otp { phone }`.
3. Server rate limit: 3 codes per phone per 10 minutes, 10 per IP per hour. Over the limit: 429 with `Retry-After`.
4. Server makes a 6-digit code, stores only `HMAC(phone:code)`, expiry 5 minutes, and closes older codes for that phone.
5. Server sends the code with the SMS adapter. Dev outbox: the API response also has `devCode` (only when `NODE_ENV` is not `production` and no SMS gateway is set). The client fills it in and says so on screen.
6. Response: `200 { expiresIn: 300 }`.

Check the code:

1. `POST /api/auth/verify { phone, code }`.
2. Server finds the newest code for the phone. Fail with 400 `INVALID_CODE` if missing, used, expired, or `attempts >= 5`. A wrong code adds 1 to `attempts`.
3. Server finds the user by phone, or makes a new user.
4. Server makes a random 32-byte token, stores its SHA-256 hash in `sessions`, sets cookie `wd_session` for 30 days.
5. Response: `200 { user: { id, phone, name } }`.

Also: `GET /api/auth/me` on page load, and `POST /api/auth/logout` to clear the cookie and delete the session. On the client, the log in button opens a dialog with three steps: phone, code, account. After login the button shows the masked phone. A review typed before login is kept and posted right after login.

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as API
    participant S as SMS adapter
    B->>A: POST /api/auth/otp {phone}
    A->>A: validate, rate limit, store hashed code
    A->>S: send 6-digit code
    A-->>B: 200 {expiresIn: 300}
    B->>A: POST /api/auth/verify {phone, code}
    A->>A: check code, create session
    A-->>B: 200 {user} + Set-Cookie wd_session
```

### 8.3 Post a review

1. User types in `#reviewForm` and submits. Client needs at least 20 characters.
2. `POST /api/reviews { body }` with the cookie.
3. If 401: the client keeps the text, opens the login dialog, and posts the review after login.
4. Server checks session, checks `20 <= body.length <= 1000`, and checks the user posted fewer than 3 reviews in the last 24 hours.
5. Server inserts the row with `status = 'pending'`. Response: `201 { id, status: 'pending' }`.
6. Client shows: "Thanks. Your review is waiting for approval."
7. Admin approves or rejects:

```bash
curl -X PATCH http://127.0.0.1:8787/api/admin/reviews/1 \
  -H "Content-Type: application/json" -H "X-Admin-Key: $ADMIN_KEY" \
  -d '{"status":"approved"}'
```

Only `approved` reviews should be shown on the site in a later step. There is no public review list yet.

### 8.4 Send the app download link

1. Client checks the phone: 10 digits, starts with 6-9.
2. `POST /api/app-link { phone }`.
3. Server rate limit: 1 SMS per phone per 5 minutes, 5 per IP per hour.
4. Server sends one SMS with `APP_DOWNLOAD_URL` and stores a row in `app_link_requests`.
5. Response: `200 { sent: true }`; with the dev outbox also `{ dev: true }` and the client says SMS is not set up.
6. If the SMS gateway fails: 502 and "We could not send the link. Try again in a minute."

### 8.5 Chat with Dost AI

1. First message: client calls `POST /api/chat/threads`. Guests get `{ threadId, guestToken }`, kept in `localStorage` (`wd_chat`). Logged-in users use the cookie only.
2. Client calls `POST /api/chat/threads/:id/messages { message }` with the cookie or `X-Guest-Token`.
3. Server checks access to the thread (403 if wrong), message length (1 to 500), and rate limit (20 messages per 10 minutes per IP/user). A thread holds up to 100 messages (200 rows).
4. Server loads the last 10 messages and sends them with the system prompt (help with wedding planning; never invent vendor prices; point to the vendor search) to BytePlus ModelArk `POST /ark.ap-southeast.bytepluses.com/api/v3/chat/completions` with a 20 second timeout.
5. If AI is off, the key fails, or the reply is empty, the server uses a short fixed reply. The response has `fallback: true`.
6. Server saves the user message and the reply, returns `200 { reply }`. Client shows it, or shows the error text on failure. If the stored thread is gone (404/403), the client starts a new thread once.

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as API
    participant D as SQLite
    participant M as BytePlus ModelArk
    B->>A: POST /api/chat/threads/:id/messages {message}
    A->>A: check access, length, rate limit
    A->>D: load last 10 messages
    A->>M: system prompt + history + message
    M-->>A: reply (or error -> fixed reply)
    A->>D: save user message + reply
    A-->>B: 200 {reply, fallback}
```

## 9. Client changes (done)

All in `app.js`, plus the login dialog markup in `index.html` and its styles in `styles.css`.

| Where | Change |
| --- | --- |
| `fetchVendors` / `drawVendors` | Server filter with a 250 ms debounce; built-in list as a network fallback. |
| Login | Dialog with phone, code and account steps. `GET /api/auth/me` on load. Logout in the account step. |
| `appForm` | `POST /api/app-link`; button disabled while sending; masked phone in the message. |
| `reviewForm` | `POST /api/reviews`; keeps the draft across login; shows the pending message. |
| Chat | Thread + message calls; pending bubble while waiting; local fixed reply only when the API is unreachable. |
| Search dialog | `parseQuery()` turns text into category, city and words, then uses the vendors API. |

For the Search dialog chips: "Photographer" becomes the category, "Banquet" stays a word, city chips become a city.

## 10. Deploy notes

- GitHub Pages serves static files only. The API needs a Node host (for example Render or Railway). Late in the project, free tiers on those hosts sleep.
- Point the site at the API: add this line in `index.html` before `app.js`, or set `apiBase` in a small inline script:
  `window.WD_CONFIG = { apiBase: "https://your-api-host" };`
- Add the site origin (for example `https://itz-ydv-golu-06.github.io`) to `ALLOWED_ORIGINS`.
- Cross-site cookies need HTTPS and `COOKIE_SAMESITE=None`. Same-site (API and site on one host) keeps the default `Lax`.
- The SQLite file lives on the host disk. Check that the host keeps disk data between restarts, or move to a managed Postgres later. The SQL in `schema.sql` is close to Postgres but not identical.
- In production, set `NODE_ENV=production`, a long `SESSION_SECRET`, `ADMIN_KEY`, and real MSG91 values. Without MSG91 the OTP and app link routes answer 503.

## 11. Open points

- The BytePlus key in `server/.env` was rejected with "The API key format is incorrect". Chat works only on the fixed replies until a valid key is set. Check the key in the BytePlus ModelArk console and the model ID in `ARK_MODEL`.
- MSG91 needs an auth key, an OTP template with the `##OTP##` variable, and a flow template for the app link with a variable named `link` (India needs DLT registration).
- Real `APP_DOWNLOAD_URL`.
- A page or small tool for the admin to approve reviews (today: one curl call).
- Privacy policy and consent text before collecting phone numbers in public (India DPDP Act).
- Public review list and vendor pages that show approved reviews.
