# Social Plugin Extension

Nimbalyst extension that renders `.social.json` files as a social media card feed with reply drafting. Supports Twitter/X, LinkedIn, and Reddit posts.

## .social.json File Format

Files matching `*.social.json` are rendered by this extension. The schema is defined in `social.schema.json`.

```json
{
  "$schema": "https://nimbalyst.com/schemas/social.schema.json",
  "config": {},
  "posts": [
    {
      "url": "https://x.com/user/status/123456",
      "content": "The post text. Supports #hashtags, @mentions, and URLs.",
      "platform": "twitter",
      "author": {
        "name": "Display Name",
        "handle": "username",
        "avatar": "https://pbs.twimg.com/profile_images/.../photo_normal.jpg"
      },
      "timestamp": "2026-03-11T16:30:00.000Z",
      "metrics": {
        "likes": 100,
        "retweets": 25,
        "replies": 10,
        "views": 5000
      },
      "reply": "Optional draft reply text (max 280 chars)"
    }
  ]
}
```

**Required per post:** `url`, `content`
**Optional:** `platform` (twitter|linkedin|reddit), `author`, `timestamp`, `metrics`, `media`, `reply`

## Available AI Tools

All search tools use Apify and require an Apify API token configured in extension settings (`apifyToken`).

- `tweets.search` — Search Twitter/X via Apify. Use `from:username` to search by user.
- `tweets.xquik_tweets`: Run any Xquik tweet, timeline, list, conversation, or engagement mode.
- `tweets.xquik_followers`: Run Xquik public relation, list, community, or overlap collection.
- `tweets.search_linkedin` — Search LinkedIn posts via Apify.
- `tweets.search_reddit` — Search Reddit posts via Apify.
- `tweets.add_tweet` — Add a post to the open `.social.json` file (params: `url`, `content`, `platform`, `author_name`, `author_handle`, `author_avatar`, `timestamp`, `likes`, `retweets`, `replies`, `views`)
- `tweets.remove_tweet` — Remove a post by `index` or `url`
- `tweets.list_tweets` — List all posts in the open file
- `tweets.draft_reply` — Set a draft reply on a post by `index` or `url` (params: `reply`, `images`)

Both Xquik tools require explicit paid-run approval, `max_results`, and
`max_total_charge_usd`. They are additive and do not replace `tweets.search`.

## Building

```bash
npm run build  # vite build → dist/index.js + dist/index.css
```

The `@nimbalyst/extension-sdk` types are provided by `src/nimbalyst-sdk.d.ts` (local stubs). The vite config externalizes React and the SDK at build time.
