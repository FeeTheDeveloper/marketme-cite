# MarketMe Cite

> **The ultimate social media & business account connector** — load up your content and ads, connect your accounts, and run campaigns across all platforms from one dashboard.

---

## Features

| Feature | Description |
|---|---|
| 🔗 **Account Connector** | Connect Facebook, Instagram, Twitter/X, LinkedIn, TikTok, YouTube, Pinterest, Google Ads |
| 📝 **Content Library** | Create, upload and manage posts, ads, images, videos, stories, and reels |
| 📅 **Scheduling** | Schedule content for future publishing |
| 📣 **Campaign Runner** | Group content into campaigns and run them across multiple accounts with one click |
| 🖥️ **Dashboard** | Clean browser-based UI — no extra tools required |

---

## Quick Start

```bash
npm install
npm start
# → http://localhost:3000
```

## API Reference

### Accounts

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/accounts` | List connected accounts |
| `POST` | `/api/accounts` | Connect new account |
| `GET` | `/api/accounts/:id` | Get account |
| `DELETE` | `/api/accounts/:id` | Disconnect account |
| `GET` | `/api/accounts/platforms/list` | List supported platforms |

**Connect account body:**
```json
{ "platform": "facebook", "accountName": "My Page", "accessToken": "..." }
```

### Content

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/content` | List content (filter: `?status=draft&type=ad`) |
| `POST` | `/api/content` | Create content item |
| `GET` | `/api/content/:id` | Get content item |
| `PUT` | `/api/content/:id` | Update content item |
| `DELETE` | `/api/content/:id` | Delete content item |
| `POST` | `/api/content/:id/publish` | Publish immediately to target accounts |

**Create content body:**
```json
{
  "title": "Summer Sale",
  "type": "ad",
  "body": "Save 30% this summer!",
  "mediaUrl": "https://example.com/image.jpg",
  "scheduledAt": "2026-08-15T09:00:00Z",
  "targetAccountIds": ["<account-id>"]
}
```

**Content types:** `post`, `ad`, `image`, `video`, `story`, `reel`

### Campaigns

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/campaigns` | List campaigns |
| `POST` | `/api/campaigns` | Create campaign |
| `GET` | `/api/campaigns/:id` | Get campaign |
| `PUT` | `/api/campaigns/:id` | Update campaign |
| `DELETE` | `/api/campaigns/:id` | Delete campaign |
| `POST` | `/api/campaigns/:id/run` | Run (activate) campaign |

**Create campaign body:**
```json
{
  "name": "Summer Campaign",
  "budget": 500,
  "startAt": "2026-08-01T00:00:00Z",
  "endAt": "2026-08-31T23:59:59Z",
  "targetAccountIds": ["<account-id>"],
  "contentIds": ["<content-id>"]
}
```

## Connecting Real Accounts (OAuth Setup)

MarketMe Cite can connect real Facebook, Instagram, Twitter/X, LinkedIn, TikTok, Pinterest,
YouTube and Google Ads accounts via each platform's official OAuth login — no access tokens
need to be copy/pasted, and the app never requests broader access than the listed scopes.
This runs entirely inside this app on your machine; it does not grant this repository or
any AI tool control over your computer — it only lets *this app's own server process* call
each platform's public API on your behalf, using the permissions you approve during login.

### 1. Configure environment variables

```bash
cp .env.example .env
```

Then fill in credentials for whichever platforms you want (see `.env.example` for the full
list). Platforms left blank simply show as "not configured" in the dashboard and you can
still connect them manually by pasting an access token.

`APP_BASE_URL` must match the redirect URI you register with each provider below
(default `http://localhost:3000` for local development).

### 2. Register an app with each provider

| Platform | Where to create the app | Redirect URI to register | Required scopes |
|---|---|---|---|
| Facebook | [developers.facebook.com/apps](https://developers.facebook.com/apps) → add "Facebook Login for Business" | `{APP_BASE_URL}/api/accounts/connect/facebook/callback` | `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`, `business_management` |
| Instagram | Same Meta app as Facebook (Instagram Business/Creator accounts connect via Facebook Login) | `{APP_BASE_URL}/api/accounts/connect/instagram/callback` | `instagram_basic`, `instagram_content_publish`, `pages_show_list`, `pages_read_engagement`, `business_management` |
| Twitter / X | [developer.twitter.com](https://developer.twitter.com/en/portal/dashboard) → create an OAuth 2.0 app | `{APP_BASE_URL}/api/accounts/connect/twitter/callback` | `tweet.read`, `tweet.write`, `users.read`, `offline.access` |
| LinkedIn | [linkedin.com/developers/apps](https://www.linkedin.com/developers/apps) | `{APP_BASE_URL}/api/accounts/connect/linkedin/callback` | `openid`, `profile`, `w_member_social` |
| TikTok | [developers.tiktok.com/apps](https://developers.tiktok.com/apps) | `{APP_BASE_URL}/api/accounts/connect/tiktok/callback` | `user.info.basic`, `video.publish`, `video.upload` |
| Pinterest | [developers.pinterest.com/apps](https://developers.pinterest.com/apps) | `{APP_BASE_URL}/api/accounts/connect/pinterest/callback` | `boards:read`, `pins:read`, `pins:write`, `user_accounts:read` |
| YouTube | [console.cloud.google.com/apis/credentials](https://console.cloud.google.com/apis/credentials) → OAuth client, enable "YouTube Data API v3" | `{APP_BASE_URL}/api/accounts/connect/youtube/callback` | `https://www.googleapis.com/auth/youtube`, `.../youtube.upload` |
| Google Ads | Same Google Cloud project as YouTube, enable "Google Ads API" | `{APP_BASE_URL}/api/accounts/connect/google_ads/callback` | `https://www.googleapis.com/auth/adwords` |

> Meta and TikTok apps start in **development mode**, where login only works for
> admins/testers you add to the app. To let any real user connect their account, submit
> the app for **App Review** with the scopes above.

### 3. Connect an account

1. Run `npm start` and open `http://localhost:3000`.
2. In the **Accounts** tab, click **Connect \<Platform\>** under "Connect via OAuth".
3. Approve the requested permissions on the provider's login page.
4. You're redirected back and the account (Facebook Page, linked Instagram Business
   account, etc.) is added automatically — no token to copy/paste.

Behind the scenes this hits:

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/accounts/connect/status` | Which platforms have credentials configured |
| `GET` | `/api/accounts/connect/:platform` | Starts the OAuth flow (redirects to the provider) |
| `GET` | `/api/accounts/connect/:platform/callback` | Provider redirect target; exchanges the code for a token and stores the connected account |

Facebook/Instagram additionally exchange the token for a long-lived one and auto-discover
every Facebook Page (and any linked Instagram Business account) the user manages —
see `src/services/metaConnector.js`.

### Security notes

- Access tokens are held in memory only (this app has no database yet) and are never
  returned by the API — `GET`/`POST /api/accounts` always strip the `accessToken` field.
- OAuth `state` (and PKCE `code_verifier` for Twitter/TikTok) is generated per login
  attempt and expires after 10 minutes to prevent CSRF/replay.
- For production, put connected-account tokens in an encrypted database and rotate/refresh
  them per the provider's token-expiry rules instead of the in-memory store used here.

## AI Content Generation (Meta Model API)

The Content tab includes a **✨ Generate with AI** button that drafts post/ad captions
using [Meta Model API](https://llama.developer.meta.com/) (Muse Spark models, OpenAI-compatible
`/v1/chat/completions` endpoint).

1. Create a key in the [Model API dashboard](https://llama.developer.meta.com/).
2. Add it to `.env`:
   ```bash
   MODEL_API_KEY="LLM|...|..."
   ```
3. Restart the server. In the Content tab, fill in a title/type (and optionally use the
   body field as a brief), then click **Generate with AI** — the caption is filled in for
   you and can still be edited before saving.

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/content/ai/status` | Whether `MODEL_API_KEY` is configured |
| `POST` | `/api/content/ai/generate` | Generates copy: body `{ title, type, platform?, tone?, brief? }` → `{ body, model }` |

Optional overrides in `.env`: `MODEL_API_BASE_URL` (default `https://api.meta.ai/v1`) and
`MODEL_API_MODEL` (default `muse-spark-1.1`).

## Running Tests

```bash
npm test
```

## Architecture

```
src/
  app.js              — Express app
  models/
    account.js        — Connected account store
    content.js        — Content / ad library
    campaign.js       — Campaign store
  services/
    publisher.js      — Dispatches content to accounts
    campaignRunner.js — Runs campaigns across all content & accounts
  routes/
    accounts.js
    content.js
    campaigns.js
public/
  index.html          — Dashboard UI
  app.js              — Frontend JavaScript
  style.css           — Styles
tests/
  api.test.js         — Integration tests
```

> **Note:** The publisher currently simulates API calls. In production, replace each platform case in `src/services/publisher.js` → `dispatchToAccount()` with the real platform SDK call.
