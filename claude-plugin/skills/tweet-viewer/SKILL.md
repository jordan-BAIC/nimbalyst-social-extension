---
name: tweet-viewer
description: Work with .social.json files — search Twitter/X, LinkedIn, and Reddit, curate post collections, and draft replies. Use when the user wants to find social media posts, create collections, add/remove posts, or draft replies.
---

# Social Plugin

The Social Plugin extension renders `.social.json` files as a social media card feed with inline reply drafting. Supports Twitter/X, LinkedIn, and Reddit posts.

## .social.json File Format

Files matching `*.social.json` are rendered by this extension. Create them with this structure:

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

### `tweets.search`
Search Twitter/X for recent tweets via Apify.
- `query` (required): Search query. Supports operators like `from:username`, `#hashtag`, quoted phrases.
- `max_results` (optional): Number of results, 1-100. Default 10.

### `tweets.search_linkedin`
Search LinkedIn for recent posts via Apify.
- `query` (required): Search query for LinkedIn posts.
- `max_results` (optional): Number of results, 1-100. Default 10.

### `tweets.search_reddit`
Search Reddit for posts via Apify.
- `query` (required): Search query for Reddit posts.
- `max_results` (optional): Number of results, 1-100. Default 10.

### `tweets.add_tweet`
Add a post to the currently open `.social.json` file.
- `url` (required): Post URL
- `content` (required): Post text
- `platform` (optional): twitter, linkedin, or reddit
- `author_name`, `author_handle`, `author_avatar`: Author info
- `timestamp`: ISO 8601 timestamp
- `likes`, `retweets`, `replies`, `views`: Engagement metrics

### `tweets.remove_tweet`
Remove a post from the open file.
- `index`: 0-based index of post to remove
- `url`: URL of post to remove (alternative to index)

### `tweets.list_tweets`
List all posts in the open `.social.json` file with content previews.

### `tweets.draft_reply`
Set a draft reply on a post. The reply appears in the card's reply box.
- `index` or `url`: Identify which post to reply to
- `reply` (required): Reply text (max 280 characters)
- `images` (optional): Array of image URLs to attach (max 4).

## Common Workflows

### Create a multi-platform collection
1. Use `tweets.search`, `tweets.search_linkedin`, or `tweets.search_reddit` with a query
2. Create a new `.social.json` file
3. Use `tweets.add_tweet` for each post you want to include

### Draft replies to posts
1. Open a `.social.json` file
2. Use `tweets.list_tweets` to see all posts
3. Use `tweets.draft_reply` to set reply text on specific posts
4. The user can review and post replies via the action button on each card
