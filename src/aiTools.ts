import type { ExtensionAITool } from '@nimbalyst/extension-sdk';
import { getApifyToken } from './tokenStore';

// --- Apify helpers ---

async function runApifyActor(actorId: string, input: Record<string, any>, token: string): Promise<any[]> {
  // Start actor run and wait for it to finish (up to 120s)
  const runRes = await fetch(
    `https://api.apify.com/v2/acts/${actorId}/runs?waitForFinish=120`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(input),
    }
  );

  if (!runRes.ok) {
    const body = await runRes.text();
    throw new Error(`Apify actor ${actorId} failed to start: ${runRes.status} ${body}`);
  }

  const run = await runRes.json();
  const { data: runData } = run;

  if (runData.status !== 'SUCCEEDED') {
    throw new Error(`Apify actor ${actorId} run status: ${runData.status}`);
  }

  // Fetch results from dataset
  const datasetRes = await fetch(
    `https://api.apify.com/v2/datasets/${runData.defaultDatasetId}/items?format=json`,
    { headers: { Authorization: `Bearer ${token}` } }
  );

  if (!datasetRes.ok) {
    throw new Error(`Failed to fetch Apify results: ${datasetRes.status}`);
  }

  return datasetRes.json();
}

// --- Platform-specific search functions ---

async function searchTwitterApify(query: string, token: string, maxResults: number) {
  const items = await runApifyActor('apidojo~tweet-scraper', {
    searchTerms: [query],
    maxItems: maxResults,
    addUserInfo: true,
  }, token);

  return items.map((item: any) => ({
    url: item.url || `https://x.com/${item.author?.userName || 'i'}/status/${item.id}`,
    content: item.text || item.full_text || item.contentText || '',
    platform: 'twitter',
    author: {
      name: item.author?.name || item.user?.name || '',
      handle: item.author?.userName || item.user?.screen_name || '',
      avatar: item.author?.profileImageUrl || item.user?.profile_image_url_https || '',
    },
    timestamp: item.createdAt || item.created_at || '',
    metrics: {
      likes: item.likeCount ?? item.favoriteCount ?? item.favorites ?? 0,
      retweets: item.retweetCount ?? item.retweets ?? 0,
      replies: item.replyCount ?? item.replies ?? 0,
      views: item.viewCount ?? item.views ?? 0,
    },
  }));
}

async function searchLinkedInApify(query: string, token: string, maxResults: number) {
  const items = await runApifyActor('harvestapi~linkedin-post-search', {
    searchQueries: [query],
    limit: maxResults,
  }, token);

  return items.map((item: any) => {
    // HarvestAPI output: linkedinUrl, content, author {name, linkedinUrl, position, avatar},
    // postedAt {date}, engagement {likes, comments, shares}
    const authorObj = item.author || {};
    const authorUrl = authorObj.linkedinUrl || '';
    const rawHandle = authorUrl
      ? authorUrl.split('/in/')[1]?.replace(/\/$/, '') || authorObj.name || ''
      : authorObj.name || '';
    const handle = rawHandle.split('?')[0]; // strip LinkedIn URL params
    const avatarRaw = authorObj.avatar || item.authorProfilePicture || '';
    const avatar = typeof avatarRaw === 'object' ? avatarRaw.url || '' : avatarRaw;
    const ts = item.postedAt?.date || item.timestamp?.date || item.postedAt || item.publishedAt || '';

    return {
      url: item.linkedinUrl || item.postUrl || item.url || '',
      content: item.content || item.text || item.commentary || item.postText || '',
      platform: 'linkedin',
      author: {
        name: authorObj.name || item.authorName || '',
        handle,
        avatar,
      },
      timestamp: typeof ts === 'string' ? ts : '',
      metrics: {
        likes: item.engagement?.likes ?? item.numLikes ?? 0,
        retweets: item.engagement?.shares ?? item.numShares ?? 0,
        replies: item.engagement?.comments ?? item.numComments ?? 0,
        views: item.numViews ?? 0,
      },
    };
  });
}

async function searchRedditApify(query: string, token: string, maxResults: number) {
  const items = await runApifyActor('automation-lab~reddit-scraper', {
    urls: [`https://www.reddit.com/search/?q=${encodeURIComponent(query)}`],
    maxPostsPerSource: maxResults,
    sort: 'relevance',
  }, token);

  return items.map((item: any) => {
    const title = item.title || '';
    const body = item.body || item.selftext || '';
    const content = body ? `${title}\n\n${body}` : title;

    return {
      url: item.url || (item.permalink ? `https://www.reddit.com${item.permalink}` : ''),
      content,
      platform: 'reddit',
      author: {
        name: item.author || item.username || '',
        handle: item.author || item.username || '',
      },
      timestamp: item.createdAt
        ? (typeof item.createdAt === 'string' ? item.createdAt : new Date(item.createdAt).toISOString())
        : item.created_utc
          ? new Date(item.created_utc * 1000).toISOString()
          : '',
      metrics: {
        likes: item.score ?? item.ups ?? 0,
        retweets: 0,
        replies: item.numComments ?? item.num_comments ?? 0,
        views: 0,
      },
    };
  });
}

// --- AI Tool definitions ---

export const aiTools: ExtensionAITool[] = [
  {
    name: 'tweets.list_tweets',
    description: 'List all posts in the currently open .social.json file. Returns a summary of each post including author, content preview, platform, and URL.',
    scope: 'editor',
    editorFilePatterns: ['*.social.json'],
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
        const posts = data.posts || data.tweets || [];
        return {
          success: true,
          data: {
            count: posts.length,
            posts: posts.map((t: any, i: number) => ({
              index: i,
              platform: t.platform || 'twitter',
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
    description: 'Add a post to the currently open .social.json file. Provide at minimum a URL and content. Optionally include author info, timestamp, metrics, and platform (twitter, linkedin, reddit).',
    scope: 'editor',
    editorFilePatterns: ['*.social.json'],
    inputSchema: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'The post URL' },
        content: { type: 'string', description: 'The post text content' },
        platform: { type: 'string', description: 'Source platform: twitter, linkedin, or reddit', enum: ['twitter', 'linkedin', 'reddit'] },
        author_name: { type: 'string', description: 'Author display name' },
        author_handle: { type: 'string', description: 'Author handle/username (without @ or u/)' },
        author_avatar: { type: 'string', description: 'URL to author avatar image' },
        timestamp: { type: 'string', description: 'ISO 8601 timestamp' },
        likes: { type: 'number', description: 'Number of likes/upvotes' },
        retweets: { type: 'number', description: 'Number of retweets/shares' },
        replies: { type: 'number', description: 'Number of replies/comments' },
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
        // Normalize to "posts" key
        if (!data.posts) data.posts = data.tweets || [];
        delete data.tweets;

        const post: any = {
          url: params.url,
          content: params.content,
        };

        if (params.platform) post.platform = params.platform;

        if (params.author_name || params.author_handle) {
          post.author = {
            name: params.author_name || params.author_handle,
            handle: params.author_handle || params.author_name,
            ...(params.author_avatar && { avatar: params.author_avatar }),
          };
        }

        if (params.timestamp) post.timestamp = params.timestamp;

        if (params.likes != null || params.retweets != null || params.replies != null || params.views != null) {
          post.metrics = {};
          if (params.likes != null) post.metrics.likes = params.likes;
          if (params.retweets != null) post.metrics.retweets = params.retweets;
          if (params.replies != null) post.metrics.replies = params.replies;
          if (params.views != null) post.metrics.views = params.views;
        }

        data.posts.push(post);

        await context.extensionContext.services.filesystem.writeFile(
          context.activeFilePath,
          JSON.stringify(data, null, 2)
        );

        return {
          success: true,
          message: `Added ${post.platform || 'twitter'} post from @${post.author?.handle || 'unknown'}`,
          data: { index: data.posts.length - 1, post },
        };
      } catch (e) {
        return { success: false, error: `Failed to add tweet: ${(e as Error).message}` };
      }
    },
  },
  {
    name: 'tweets.remove_tweet',
    description: 'Remove a post from the currently open .social.json file by index or URL.',
    scope: 'editor',
    editorFilePatterns: ['*.social.json'],
    inputSchema: {
      type: 'object',
      properties: {
        index: { type: 'number', description: 'Index of the post to remove (0-based)' },
        url: { type: 'string', description: 'URL of the post to remove (removes first match)' },
      },
    },
    handler: async (params, context) => {
      if (!context.activeFilePath) {
        return { success: false, error: 'No tweet file is open' };
      }
      if (params.index == null && !params.url) {
        return { success: false, error: 'Provide either index or url to identify the post to remove' };
      }
      try {
        const content = await context.extensionContext.services.filesystem.readFile(context.activeFilePath);
        const data = JSON.parse(content);
        const posts = data.posts || data.tweets;
        if (!posts || !Array.isArray(posts)) {
          return { success: false, error: 'No posts array in file' };
        }

        let removeIndex: number;
        if (params.index != null) {
          removeIndex = params.index as number;
        } else {
          removeIndex = posts.findIndex((t: any) => t.url === params.url);
          if (removeIndex === -1) {
            return { success: false, error: `No post found with URL: ${params.url}` };
          }
        }

        if (removeIndex < 0 || removeIndex >= posts.length) {
          return { success: false, error: `Index ${removeIndex} out of range (0-${posts.length - 1})` };
        }

        const removed = posts.splice(removeIndex, 1)[0];
        data.posts = posts;
        delete data.tweets;

        await context.extensionContext.services.filesystem.writeFile(
          context.activeFilePath,
          JSON.stringify(data, null, 2)
        );

        return {
          success: true,
          message: `Removed post at index ${removeIndex}`,
          data: { removed },
        };
      } catch (e) {
        return { success: false, error: `Failed to remove post: ${(e as Error).message}` };
      }
    },
  },
  {
    name: 'tweets.search',
    description: 'Search Twitter/X for recent tweets via Apify. Requires an Apify API token in extension settings. Returns tweets with author info and metrics that can be added to a .social.json file.',
    scope: 'global',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search query (supports "from:user", "#hashtag", etc.)' },
        max_results: { type: 'number', description: 'Number of results (1-100, default 10)' },
      },
      required: ['query'],
    },
    handler: async (params, context) => {
      const token = getApifyToken();
      if (!token) {
        return { success: false, error: 'No Apify API token configured. Set your token in Tweet Viewer extension settings (apifyToken).' };
      }

      const maxResults = Math.min(100, Math.max(1, (params.max_results as number) || 10));

      try {
        const tweets = await searchTwitterApify(params.query as string, token, maxResults);
        if (tweets.length === 0) {
          return { success: true, message: 'No tweets found', data: { tweets: [] } };
        }
        return { success: true, message: `Found ${tweets.length} tweets`, data: { tweets } };
      } catch (e) {
        return { success: false, error: `Twitter search failed: ${(e as Error).message}` };
      }
    },
  },
  {
    name: 'tweets.search_linkedin',
    description: 'Search LinkedIn for recent posts via Apify. Requires an Apify API token in extension settings. Returns posts with author info and metrics that can be added to a .social.json file.',
    scope: 'global',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search query for LinkedIn posts' },
        max_results: { type: 'number', description: 'Number of results (1-100, default 10)' },
      },
      required: ['query'],
    },
    handler: async (params, context) => {
      const token = getApifyToken();
      if (!token) {
        return { success: false, error: 'No Apify API token configured. Set your token in Tweet Viewer extension settings (apifyToken).' };
      }

      const maxResults = Math.min(100, Math.max(1, (params.max_results as number) || 10));

      try {
        const posts = await searchLinkedInApify(params.query as string, token, maxResults);
        if (posts.length === 0) {
          return { success: true, message: 'No LinkedIn posts found', data: { tweets: [] } };
        }
        return { success: true, message: `Found ${posts.length} LinkedIn posts`, data: { tweets: posts } };
      } catch (e) {
        return { success: false, error: `LinkedIn search failed: ${(e as Error).message}` };
      }
    },
  },
  {
    name: 'tweets.search_reddit',
    description: 'Search Reddit for posts via Apify. Requires an Apify API token in extension settings. Returns posts with author info and metrics that can be added to a .social.json file.',
    scope: 'global',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search query for Reddit posts' },
        max_results: { type: 'number', description: 'Number of results (1-100, default 10)' },
      },
      required: ['query'],
    },
    handler: async (params, context) => {
      const token = getApifyToken();
      if (!token) {
        return { success: false, error: 'No Apify API token configured. Set your token in Tweet Viewer extension settings (apifyToken).' };
      }

      const maxResults = Math.min(100, Math.max(1, (params.max_results as number) || 10));

      try {
        const posts = await searchRedditApify(params.query as string, token, maxResults);
        if (posts.length === 0) {
          return { success: true, message: 'No Reddit posts found', data: { tweets: [] } };
        }
        return { success: true, message: `Found ${posts.length} Reddit posts`, data: { tweets: posts } };
      } catch (e) {
        return { success: false, error: `Reddit search failed: ${(e as Error).message}` };
      }
    },
  },
  {
    name: 'tweets.draft_reply',
    description: 'Set or update the draft reply for a post in the currently open .social.json file. The reply text and optional images will appear in the reply box on the post card. Identify the post by index or URL.',
    scope: 'editor',
    editorFilePatterns: ['*.social.json'],
    inputSchema: {
      type: 'object',
      properties: {
        index: { type: 'number', description: 'Index of the post to reply to (0-based)' },
        url: { type: 'string', description: 'URL of the post to reply to' },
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
        return { success: false, error: 'Provide either index or url to identify the post' };
      }
      try {
        const content = await context.extensionContext.services.filesystem.readFile(context.activeFilePath);
        const data = JSON.parse(content);
        const posts = data.posts || data.tweets;
        if (!posts || !Array.isArray(posts)) {
          return { success: false, error: 'No posts array in file' };
        }

        let targetIndex: number;
        if (params.index != null) {
          targetIndex = params.index as number;
        } else {
          targetIndex = posts.findIndex((t: any) => t.url === params.url);
          if (targetIndex === -1) {
            return { success: false, error: `No post found with URL: ${params.url}` };
          }
        }

        if (targetIndex < 0 || targetIndex >= posts.length) {
          return { success: false, error: `Index ${targetIndex} out of range (0-${posts.length - 1})` };
        }

        const reply = params.reply as string;
        posts[targetIndex].reply = reply;

        const images = params.images as string[] | undefined;
        if (images && images.length > 0) {
          posts[targetIndex].replyMedia = images.slice(0, 4);
        } else {
          delete posts[targetIndex].replyMedia;
        }
        data.posts = posts;
        delete data.tweets;

        await context.extensionContext.services.filesystem.writeFile(
          context.activeFilePath,
          JSON.stringify(data, null, 2)
        );

        return {
          success: true,
          message: `Draft reply set for post at index ${targetIndex} (${reply.length}/280 chars${images ? `, ${Math.min(images.length, 4)} images` : ''})`,
          data: {
            index: targetIndex,
            postAuthor: posts[targetIndex].author?.handle || 'unknown',
            reply,
            images: posts[targetIndex].replyMedia,
          },
        };
      } catch (e) {
        return { success: false, error: `Failed to set reply: ${(e as Error).message}` };
      }
    },
  },
];
