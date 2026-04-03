import React, { useState, useEffect, useRef } from 'react';
import type { EditorHostProps } from '@nimbalyst/extension-sdk';
import type { TweetFile } from './types';
import { TweetCard } from './TweetCard';
import { setApifyToken } from './tokenStore';

function parseTweetFile(raw: string): TweetFile {
  const parsed = JSON.parse(raw);
  // Support both "posts" (new) and "tweets" (legacy) keys
  if (parsed.posts && Array.isArray(parsed.posts)) {
    return { ...parsed, tweets: parsed.posts } as TweetFile;
  }
  if (parsed.tweets && Array.isArray(parsed.tweets)) {
    return parsed as TweetFile;
  }
  throw new Error('Invalid social file: missing "posts" array');
}

export function TweetViewerEditor({ host }: EditorHostProps) {
  const [data, setData] = useState<TweetFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const dataRef = useRef(data);

  useEffect(() => { dataRef.current = data; }, [data]);

  // Load Apify token from secure storage into module cache
  useEffect(() => {
    host.storage.getSecret('apifyToken').then((token) => {
      if (token) setApifyToken(token);
    });
  }, [host]);

  // Load content on mount
  useEffect(() => {
    host.loadContent().then(content => {
      try {
        setData(parseTweetFile(content));
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      }
      setIsLoading(false);
    });
  }, [host]);

  // Handle save requests — serialize with "posts" key
  useEffect(() => {
    return host.onSaveRequested(async () => {
      if (dataRef.current) {
        const { tweets, ...rest } = dataRef.current;
        const output = { ...rest, posts: tweets };
        const content = JSON.stringify(output, null, 2);
        await host.saveContent(content);
      }
    });
  }, [host]);

  // Handle external file changes
  useEffect(() => {
    return host.onFileChanged(newContent => {
      try {
        setData(parseTweetFile(newContent));
        setError(null);
      } catch (e) {
        setError((e as Error).message);
      }
    });
  }, [host]);

  if (isLoading) {
    return <div className="tweet-viewer-loading">Loading posts...</div>;
  }

  if (error) {
    return (
      <div className="tweet-viewer">
        <div className="tweet-viewer-error">
          <div className="tweet-viewer-error-title">Failed to parse social file</div>
          <pre>{error}</pre>
        </div>
      </div>
    );
  }

  const handleReplyChange = (index: number, reply: string) => {
    if (!data) return;
    const updated = { ...data, tweets: data.tweets.map((t, i) => {
      if (i !== index) return t;
      if (reply) return { ...t, reply };
      const { reply: _, ...rest } = t;
      return rest;
    })};
    setData(updated);
    host.setDirty(true);
  };

  const handleReplyMediaRemove = (index: number, mediaIndex: number) => {
    if (!data) return;
    const updated = { ...data, tweets: data.tweets.map((t, i) => {
      if (i !== index || !t.replyMedia) return t;
      const newMedia = t.replyMedia.filter((_, mi) => mi !== mediaIndex);
      if (newMedia.length === 0) {
        const { replyMedia: _, ...rest } = t;
        return rest;
      }
      return { ...t, replyMedia: newMedia };
    })};
    setData(updated);
    host.setDirty(true);
  };

  if (!data || data.tweets.length === 0) {
    return (
      <div className="tweet-viewer-empty">
        <div className="tweet-viewer-empty-icon">📭</div>
        <div>No posts yet</div>
        <div style={{ fontSize: 13 }}>Add posts to the JSON file or ask Claude to add some</div>
      </div>
    );
  }

  return (
    <div className="tweet-viewer">
      {data.tweets.map((tweet, i) => (
        <TweetCard key={tweet.url || i} tweet={tweet} index={i} onReplyChange={handleReplyChange} onReplyMediaRemove={handleReplyMediaRemove} />
      ))}
    </div>
  );
}
