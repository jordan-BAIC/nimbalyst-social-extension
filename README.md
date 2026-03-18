# Tweet Viewer

> Development plan - please review and provide feedback before implementation begins.

## Overview

A Nimbalyst extension that renders `.tweets.json` files as a beautiful Twitter/X-style card feed. Users curate tweet collections in JSON, and the extension renders them with familiar tweet styling. An optional API key in configuration enables fetching live metrics and author data.

## Proposed File Format (`.tweets.json`)

```json
{
  "config": {
    "theme": "default"
  },
  "tweets": [
    {
      "url": "https://x.com/elonmusk/status/1234567890",
      "content": "The tweet text content goes here. Supports #hashtags, @mentions, and links.",
      "author": {
        "name": "Elon Musk",
        "handle": "elonmusk",
        "avatar": "https://pbs.twimg.com/profile_images/..."
      },
      "timestamp": "2024-03-15T14:30:00Z",
      "metrics": {
        "likes": 45200,
        "retweets": 8300,
        "replies": 1200,
        "views": 5400000
      },
      "media": [
        {
          "type": "image",
          "url": "https://pbs.twimg.com/media/..."
        }
      ]
    }
  ]
}
```

**Required fields per tweet:** `url`, `content`
**Optional fields:** `author`, `timestamp`, `metrics`, `media`

When an API key is configured, the extension can fetch `author`, `timestamp`, `metrics`, and `media` automatically from the URL, so users only need to provide `url` and optionally `content`.

## Open Questions

Before building, I need clarification on:

1. **Media rendering** — Should embedded images/videos from tweets be displayed inline, or just show as links?
   - Option A: Render images inline, videos as thumbnails with link
   - Option B: Just show text content, no media rendering
   - Option C: Full media support including video embeds

2. **API integration depth** — With an API key configured, should the extension:
   - Option A: Auto-fetch missing fields (metrics, author info) on file open
   - Option B: Provide a manual "Refresh" button to fetch data
   - Option C: Just display whatever is in the JSON, API key used only by AI tools

3. **Interaction** — Should clicking a tweet card do anything?
   - Option A: Open the tweet URL in the default browser
   - Option B: No click action, just display
   - Option C: Copy tweet URL to clipboard

4. **Layout** — How should tweets be arranged?
   - Option A: Single-column feed (like Twitter timeline)
   - Option B: Multi-column masonry grid
   - Option C: Configurable (user chooses)

## Proposed Features

### Core Features (v0.1.0)
- [x] `.tweets.json` file format with schema above
- [ ] Twitter-style card rendering with author, content, timestamp, metrics
- [ ] Hashtag and @mention highlighting in tweet text
- [ ] URL auto-linking in tweet content
- [ ] Dark/light theme support via Nimbalyst CSS variables
- [ ] Metrics display (likes, retweets, replies, views) with compact number formatting
- [ ] "New File" menu entry for creating tweet collections
- [ ] API key configuration in extension settings

### AI Tools (v0.1.0)
- [ ] `tweets.add_tweet` — Add a tweet by URL (and optionally content)
- [ ] `tweets.remove_tweet` — Remove a tweet by URL or index
- [ ] `tweets.list_tweets` — List all tweets in the current file

### Nice to Have (Future)
- [ ] Inline image rendering for tweet media
- [ ] Auto-fetch tweet data from URL when API key is set
- [ ] Search/filter within tweet collection
- [ ] Drag-and-drop reordering
- [ ] Thread detection and grouping
- [ ] Export as HTML/image

## Design Mockups

Would you like me to create a `.mockup.html` file to visualize the tweet card UI before building?

- [ ] Yes, create a mockup first
- [ ] No, proceed with implementation

## Technical Approach

### Component Structure
- `TweetViewerEditor` — Main editor component, handles file loading/saving
- `TweetFeed` — Scrollable list of tweet cards
- `TweetCard` — Individual tweet with avatar, author, content, metrics
- `TweetMetrics` — Formatted like/retweet/reply/view counts

### AI Tools
- `tweets.add_tweet` — Appends a tweet object to the array, marks file dirty
- `tweets.remove_tweet` — Removes by URL match or array index
- `tweets.list_tweets` — Returns summary of all tweets for Claude context

## Implementation Checklist

### Phase 1: Basic Structure
- [ ] Create TweetViewerEditor component with EditorHost integration
- [ ] Implement JSON parsing/serialization for `.tweets.json`
- [ ] Create TweetCard component with basic styling
- [ ] Theme-aware styling with CSS variables

### Phase 2: Core Functionality
- [ ] Hashtag/mention/URL parsing and highlighting
- [ ] Compact number formatting for metrics (1.2K, 3.4M)
- [ ] Relative timestamp display ("2h ago", "Mar 15")
- [ ] Avatar display with fallback initials
- [ ] Error handling for malformed JSON

### Phase 3: AI Integration
- [ ] Implement `tweets.add_tweet` tool
- [ ] Implement `tweets.remove_tweet` tool
- [ ] Implement `tweets.list_tweets` tool

### Phase 4: Polish
- [ ] Empty state when no tweets
- [ ] Loading state
- [ ] Smooth scrolling and transitions

## Next Steps

Please review this plan and:
1. Answer the open questions above
2. Confirm or modify the feature list
3. Let me know if you want mockups first
4. Say "approved" or "proceed" when ready to start implementation

---
*This plan was generated by the Extension Developer Kit. Edit as needed.*
