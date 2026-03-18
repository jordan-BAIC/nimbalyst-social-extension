# Tweet Viewer Extension

Nimbalyst extension that renders `.tweets.json` files as a Twitter/X-style card feed with reply drafting.

## .tweets.json File Format

Files matching `*.tweets.json` are rendered by this extension. The schema is defined in `tweets.schema.json`.

```json
{
  "$schema": "https://nimbalyst.com/schemas/tweets.schema.json",
  "config": {},
  "tweets": [
    {
      "url": "https://x.com/user/status/123456",
      "content": "The tweet text. Supports #hashtags, @mentions, and URLs.",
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

**Required per tweet:** `url`, `content`
**Optional:** `author`, `timestamp`, `metrics`, `media`, `reply`

## Available AI Tools

These tools are registered by the extension and available to agent sessions:

- `tweets.search` — Search Twitter/X (requires API key in extension settings). Use `from:username` to search by user.
- `tweets.add_tweet` — Add a tweet to the open `.tweets.json` file (params: `url`, `content`, `author_name`, `author_handle`, `author_avatar`, `timestamp`, `likes`, `retweets`, `replies`, `views`)
- `tweets.remove_tweet` — Remove a tweet by `index` or `url`
- `tweets.list_tweets` — List all tweets in the open file
- `tweets.draft_reply` — Set a draft reply on a tweet by `index` or `url` (params: `reply`, `images`)

## Building

```bash
npm run build  # vite build → dist/index.js + dist/index.css
```

The `@nimbalyst/extension-sdk` types are provided by `src/nimbalyst-sdk.d.ts` (local stubs). The vite config externalizes React and the SDK at build time.
