# wedmegood.com — site inspection (REA)

Inspection of https://www.wedmegood.com/ with the REA skill and CLI (v7.2.0), recorded on 2026-12-28.

## What was done

- One browser session in a visible Chrome window with a temporary profile.
- REA opened the home page, waited 8 s, waited 3 s more, then saved a screenshot and an accessibility tree.
- No login, no clicks, home page only.
- Headless Chrome was blocked by Cloudflare ("Sorry, you have been blocked"). The visible-window run loaded the real site.
- Evidence IDs: `ev_13f77a64…` (blocked headless run), `ev_ef13914c…` (real home page, 726 events, 175 finished requests, 0 dropped).

## Findings

### Frontend

- React single-page app. Scripts load from `images.wedmegood.com/react-frontend-v4/static/js/`.
- Webpack chunks with route names, for example `d_CityHomePage`, `d_HydratedHeader`, `d_GlobalSearchModal`, `d_DownloadAppModal`, `vendors~desktop`, `vendors~client`.
- Console logs show "Loading Web" and "ApolloBoost was initialized", so the app includes the Apollo GraphQL client. The observed page calls are REST.

### Rendering and cache

- The server sends a full HTML document for `/` (about 1.4 MB). The first view is server-rendered.
- Cloudflare sits in front. Custom response headers: `x-wmg-home-cache`, `x-wmg-home-engine`, `x-wmg-stored-at`.

### Own API calls on the home page

| Method | Path | Use |
| --- | --- | --- |
| POST | `/api/v1/user/device_register` | Returns a visitor token; later calls send it |
| GET | `/api/v1/get_user_city_specific_data?token=…` | "Popular Searches" links |
| GET | `/api/v1/search/tag?…&type=image&version=1.1&token=…` | Image search results (real-wedding photos, tags, love counts) |
| GET | `/_config/getAbConfig` | A/B test assignments: `{"v":2,"assignments":{"4":"B","6":"B","8":"A"}}` |
| GET | `/node/v1/get-firebase-remote-config` | App remote config (about 93 KB) |

### Request and response headers

- Requests send `x-wedmgs-id`, `token`, `source`, `x-forwarded-for`, `x-web-referer`, `newrelic`, `traceparent`, `tracestate`.
- Responses also carry `x-wedmgs-id`.

### Hosting and helpers

- Cloudflare: RUM beacon, email obfuscation script, `cf-ray`.
- A service worker loads from a random-looking path (`/5s5w/_/service_worker/…/sw.js`), plus a CleverTap service worker.

### Third-party scripts (about 40 other origins)

- Analytics and ads: Google Tag Manager, GA4, Google Ads (AW-944669879), Meta Pixel, Microsoft Clarity, Pinterest tag, Reddit, Quora, OpenAI measurement SDK (`oaiq` logs), New Relic.
- Engagement: CleverTap, push notifications, Partoo, Cloudflare Insights.
- Google reCAPTCHA.

## Page content

Vendor categories (Venues, Photographers, Makeup, Planning & Decor, Virtual Planning, Mehndi), popular searches, a download-app form, Real Weddings and blog cards, a photo gallery, featured vendors, a footer, and an "Open AI Chat" button.

Full page text and links: `rea-evidence/home-accessibility.txt`.

## Limits

- Home page only, one run. Other pages, search, login, and vendor dashboards were not seen.
- HTML document and remote config bodies are over the 32 KB REA body limit, so they were not kept.
- The capture's `completeness` field says `missing_sections: ["events"]` even though 726 of 726 events were kept. Cause unknown.
- No backend source code was seen. All notes come from network traffic, script file names, and page content.

## Files

- `rea-evidence/home-accessibility.txt` — page text and links from the accessibility tree.
- `rea-evidence/home-screenshot.png` — screenshot after scrolling.
- `rea-evidence/home-summary.json` — summary of the blocked headless run.
- `rea-evidence/home-headed-summary.json` — pointer to the retained real capture.
- The raw capture (`capture-normalized.json`) stays local because it holds session tokens.
