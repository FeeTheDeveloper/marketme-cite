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
