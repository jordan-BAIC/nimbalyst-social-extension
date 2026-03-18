import type { ExtensionAITool } from '@nimbalyst/extension-sdk';

async function searchTwitter(query: string, apiKey: string, maxResults: number) {
  const params = new URLSearchParams({
    query,
    max_results: String(maxResults),
    'tweet.fields': 'created_at,public_metrics,author_id',
    expansions: 'author_id',
    'user.fields': 'name,username,profile_image_url',
  });

  const res = await fetch(
    `https://api.twitter.com/2/tweets/search/recent?${params}`,
    { headers: { Authorization: `Bearer ${apiKey}` } }
  );

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Twitter API ${res.status}: ${body}`);
  }

  return res.json();
}

export const aiTools: ExtensionAITool[] = [
  {
    name: 'tweets.list_tweets',
    description: 'List all tweets in the currently open .tweets.json file. Returns a summary of each tweet including author, content preview, and URL.',
    scope: 'editor',
    editorFilePatterns: ['*.tweets.json'],
    inputSchema: {
      type: 'object',
      properties: {},
    },
    handler: async (_params, context) => {
      if (!context.activeFilePath) {
        return { success: false, error: 'No tweet file is open' };
      }
      try {
        const content = await context.extensionContext.services.filesystem.readFile(context.activeFilePath);
        const data = JSON.parse(content);
        const tweets = data.tweets || [];
        return {
          success: true,
          data: {
            count: tweets.length,
            tweets: tweets.map((t: any, i: number) => ({
              index: i,
              author: t.author?.handle || t.author?.name || 'unknown',
              content: t.content?.slice(0, 100) + (t.content?.length > 100 ? '...' : ''),
              url: t.url,
            })),
          },
        };
      } catch (e) {
        return { success: false, error: `Failed to read tweets: ${(e as Error).message}` };
      }
    },
  },
  {
    name: 'tweets.add_tweet',
    description: 'Add a tweet to the currently open .tweets.json file. Provide at minimum a URL and content. Optionally include author info, timestamp, and metrics.',
    scope: 'editor',
    editorFilePatterns: ['*.tweets.json'],
    inputSchema: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'The tweet URL (e.g. https://x.com/user/status/123)' },
        content: { type: 'string', description: 'The tweet text content' },
        author_name: { type: 'string', description: 'Author display name' },
        author_handle: { type: 'string', description: 'Author handle (without @)' },
        author_avatar: { type: 'string', description: 'URL to author avatar image' },
        timestamp: { type: 'string', description: 'ISO 8601 timestamp' },
        likes: { type: 'number', description: 'Number of likes' },
        retweets: { type: 'number', description: 'Number of retweets' },
        replies: { type: 'number', description: 'Number of replies' },
        views: { type: 'number', description: 'Number of views' },
      },
      required: ['url', 'content'],
    },
    handler: async (params, context) => {
      if (!context.activeFilePath) {
        return { success: false, error: 'No tweet file is open' };
      }
      try {
        const content = await context.extensionContext.services.filesystem.readFile(context.activeFilePath);
        const data = JSON.parse(content);
        if (!data.tweets) data.tweets = [];

        const tweet: any = {
          url: params.url,
          content: params.content,
        };

        if (params.author_name || params.author_handle) {
          tweet.author = {
            name: params.author_name || params.author_handle,
            handle: params.author_handle || params.author_name,
            ...(params.author_avatar && { avatar: params.author_avatar }),
          };
        }

        if (params.timestamp) tweet.timestamp = params.timestamp;

        if (params.likes != null || params.retweets != null || params.replies != null || params.views != null) {
          tweet.metrics = {};
          if (params.likes != null) tweet.metrics.likes = params.likes;
          if (params.retweets != null) tweet.metrics.retweets = params.retweets;
          if (params.replies != null) tweet.metrics.replies = params.replies;
          if (params.views != null) tweet.metrics.views = params.views;
        }

        data.tweets.push(tweet);

        await context.extensionContext.services.filesystem.writeFile(
          context.activeFilePath,
          JSON.stringify(data, null, 2)
        );

        return {
          success: true,
          message: `Added tweet from @${tweet.author?.handle || 'unknown'}`,
          data: { index: data.tweets.length - 1, tweet },
        };
      } catch (e) {
        return { success: false, error: `Failed to add tweet: ${(e as Error).message}` };
      }
    },
  },
  {
    name: 'tweets.remove_tweet',
    description: 'Remove a tweet from the currently open .tweets.json file by index or URL.',
    scope: 'editor',
    editorFilePatterns: ['*.tweets.json'],
    inputSchema: {
      type: 'object',
      properties: {
        index: { type: 'number', description: 'Index of the tweet to remove (0-based)' },
        url: { type: 'string', description: 'URL of the tweet to remove (removes first match)' },
      },
    },
    handler: async (params, context) => {
      if (!context.activeFilePath) {
        return { success: false, error: 'No tweet file is open' };
      }
      if (params.index == null && !params.url) {
        return { success: false, error: 'Provide either index or url to identify the tweet to remove' };
      }
      try {
        const content = await context.extensionContext.services.filesystem.readFile(context.activeFilePath);
        const data = JSON.parse(content);
        if (!data.tweets || !Array.isArray(data.tweets)) {
          return { success: false, error: 'No tweets array in file' };
        }

        let removeIndex: number;
        if (params.index != null) {
          removeIndex = params.index as number;
        } else {
          removeIndex = data.tweets.findIndex((t: any) => t.url === params.url);
          if (removeIndex === -1) {
            return { success: false, error: `No tweet found with URL: ${params.url}` };
          }
        }

        if (removeIndex < 0 || removeIndex >= data.tweets.length) {
          return { success: false, error: `Index ${removeIndex} out of range (0-${data.tweets.length - 1})` };
        }

        const removed = data.tweets.splice(removeIndex, 1)[0];

        await context.extensionContext.services.filesystem.writeFile(
          context.activeFilePath,
          JSON.stringify(data, null, 2)
        );

        return {
          success: true,
          message: `Removed tweet at index ${removeIndex}`,
          data: { removed },
        };
      } catch (e) {
        return { success: false, error: `Failed to remove tweet: ${(e as Error).message}` };
      }
    },
  },
  {
    name: 'tweets.search',
    description: 'Search Twitter/X for recent tweets matching a query. Requires an API key configured in Tweet Viewer settings. Returns tweets with author info and metrics that can be added to a .tweets.json file using tweets.add_tweet.',
    scope: 'global',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search query (supports Twitter search operators like "from:user", "#hashtag", etc.)' },
        max_results: { type: 'number', description: 'Number of results to return (10-100, default 10)' },
      },
      required: ['query'],
    },
    handler: async (params, context) => {
      const config = context.extensionContext.services.configuration;

      // Try config service first, then try all config values to find the key
      let apiKey = config?.get<string>('apiKey', '');

      if (!apiKey) {
        // Try reading all config to see what keys are available
        const allConfig = config?.getAll?.() || {};
        // The key might be stored with a prefixed name
        apiKey = (allConfig as any)?.apiKey || (allConfig as any)?.['apiKey'] || '';

        if (!apiKey) {
          return {
            success: false,
            error: `No Twitter API key configured. Set your Bearer token in Tweet Viewer extension settings. (config service available: ${!!config}, keys found: ${JSON.stringify(Object.keys(allConfig))})`,
          };
        }
      }

      const maxResults = Math.min(100, Math.max(10, (params.max_results as number) || 10));

      try {
        const result = await searchTwitter(params.query as string, apiKey, maxResults);

        if (!result.data || result.data.length === 0) {
          return { success: true, message: 'No tweets found', data: { tweets: [] } };
        }

        // Build user lookup map from includes
        const users: Record<string, any> = {};
        if (result.includes?.users) {
          for (const u of result.includes.users) {
            users[u.id] = u;
          }
        }

        const tweets = result.data.map((t: any) => {
          const author = users[t.author_id];
          return {
            url: `https://x.com/${author?.username || 'i'}/status/${t.id}`,
            content: t.text,
            author: author
              ? {
                  name: author.name,
                  handle: author.username,
                  avatar: author.profile_image_url,
                }
              : undefined,
            timestamp: t.created_at,
            metrics: t.public_metrics
              ? {
                  likes: t.public_metrics.like_count,
                  retweets: t.public_metrics.retweet_count,
                  replies: t.public_metrics.reply_count,
                  views: t.public_metrics.impression_count,
                }
              : undefined,
          };
        });

        return {
          success: true,
          message: `Found ${tweets.length} tweets`,
          data: { tweets },
        };
      } catch (e) {
        return { success: false, error: `Twitter search failed: ${(e as Error).message}` };
      }
    },
  },
  {
    name: 'tweets.draft_reply',
    description: 'Set or update the draft reply for a tweet in the currently open .tweets.json file. The reply text and optional images will appear in the reply box on the tweet card. Identify the tweet by index or URL.',
    scope: 'editor',
    editorFilePatterns: ['*.tweets.json'],
    inputSchema: {
      type: 'object',
      properties: {
        index: { type: 'number', description: 'Index of the tweet to reply to (0-based)' },
        url: { type: 'string', description: 'URL of the tweet to reply to' },
        reply: { type: 'string', description: 'The reply text (max 280 characters)' },
        images: { type: 'array', description: 'Array of image URLs to attach to the reply (max 4)', items: { type: 'string' } },
      },
      required: ['reply'],
    },
    handler: async (params, context) => {
      if (!context.activeFilePath) {
        return { success: false, error: 'No tweet file is open' };
      }
      if (params.index == null && !params.url) {
        return { success: false, error: 'Provide either index or url to identify the tweet' };
      }
      try {
        const content = await context.extensionContext.services.filesystem.readFile(context.activeFilePath);
        const data = JSON.parse(content);
        if (!data.tweets || !Array.isArray(data.tweets)) {
          return { success: false, error: 'No tweets array in file' };
        }

        let targetIndex: number;
        if (params.index != null) {
          targetIndex = params.index as number;
        } else {
          targetIndex = data.tweets.findIndex((t: any) => t.url === params.url);
          if (targetIndex === -1) {
            return { success: false, error: `No tweet found with URL: ${params.url}` };
          }
        }

        if (targetIndex < 0 || targetIndex >= data.tweets.length) {
          return { success: false, error: `Index ${targetIndex} out of range (0-${data.tweets.length - 1})` };
        }

        const reply = params.reply as string;
        data.tweets[targetIndex].reply = reply;

        const images = params.images as string[] | undefined;
        if (images && images.length > 0) {
          data.tweets[targetIndex].replyMedia = images.slice(0, 4);
        } else {
          delete data.tweets[targetIndex].replyMedia;
        }

        await context.extensionContext.services.filesystem.writeFile(
          context.activeFilePath,
          JSON.stringify(data, null, 2)
        );

        return {
          success: true,
          message: `Draft reply set for tweet at index ${targetIndex} (${reply.length}/280 chars${images ? `, ${Math.min(images.length, 4)} images` : ''})`,
          data: {
            index: targetIndex,
            tweetAuthor: data.tweets[targetIndex].author?.handle || 'unknown',
            reply,
            images: data.tweets[targetIndex].replyMedia,
          },
        };
      } catch (e) {
        return { success: false, error: `Failed to set reply: ${(e as Error).message}` };
      }
    },
  },
];
