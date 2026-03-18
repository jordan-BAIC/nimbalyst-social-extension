---
name: tweet-viewer
description: Work with .tweets.json files — search Twitter/X, curate tweet collections, and draft replies. Use when the user wants to find tweets, create tweet collections, add/remove tweets, or draft replies.
---

# Tweet Viewer

The Tweet Viewer extension renders `.tweets.json` files as a Twitter/X-style card feed with inline reply drafting.

## .tweets.json File Format

Files matching `*.tweets.json` are rendered by this extension. Create them with this structure:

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

Use these tools to work with tweet collections:

### `tweets.search`
Search Twitter/X for recent tweets. Requires API key in extension settings.
- `query` (required): Search query. Supports Twitter operators like `from:username`, `#hashtag`, quoted phrases.
- `max_results` (optional): Number of results, 10-100. Default 10.

### `tweets.add_tweet`
Add a tweet to the currently open `.tweets.json` file.
- `url` (required): Tweet URL
- `content` (required): Tweet text
- `author_name`, `author_handle`, `author_avatar`: Author info
- `timestamp`: ISO 8601 timestamp
- `likes`, `retweets`, `replies`, `views`: Engagement metrics

### `tweets.remove_tweet`
Remove a tweet from the open file.
- `index`: 0-based index of tweet to remove
- `url`: URL of tweet to remove (alternative to index)

### `tweets.list_tweets`
List all tweets in the open `.tweets.json` file with content previews.

### `tweets.draft_reply`
Set a draft reply on a tweet. The reply appears in the tweet card's reply box.
- `index` or `url`: Identify which tweet to reply to
- `reply` (required): Reply text (max 280 characters)
- `images` (optional): Array of image URLs to attach (max 4). Displayed as thumbnails in the reply box.

## Common Workflows

### Create a tweet collection from search
1. Use `tweets.search` with a query (e.g., `from:username` or a topic)
2. Create a new `.tweets.json` file
3. Use `tweets.add_tweet` for each tweet you want to include

### Draft replies to tweets
1. Open a `.tweets.json` file
2. Use `tweets.list_tweets` to see all tweets
3. Use `tweets.draft_reply` to set reply text on specific tweets
4. The user can review and post replies via the "Reply on X" button
