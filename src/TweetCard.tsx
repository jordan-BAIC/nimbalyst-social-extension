import React, { useState, useRef, useEffect } from 'react';
import type { Tweet, Platform } from './types';

function formatNumber(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'K';
  return n.toString();
}

function formatTimestamp(ts: string): string {
  const date = new Date(ts);
  if (isNaN(date.getTime())) return ts;

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffSec < 60) return `${diffSec}s`;
  if (diffMin < 60) return `${diffMin}m`;
  if (diffHr < 24) return `${diffHr}h`;
  if (diffDay < 7) return `${diffDay}d`;

  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getInitial(author?: { name?: string; handle?: string }): string {
  if (author?.name) return author.name[0].toUpperCase();
  if (author?.handle) return author.handle[0].toUpperCase();
  return '?';
}

function detectPlatform(tweet: Tweet): Platform {
  if (tweet.platform) return tweet.platform;
  if (tweet.url?.includes('linkedin.com')) return 'linkedin';
  if (tweet.url?.includes('reddit.com')) return 'reddit';
  return 'twitter';
}

function PlatformIcon({ platform }: { platform: Platform }) {
  if (platform === 'twitter') {
    return (
      <svg className="tweet-platform-icon tweet-platform-icon-twitter" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    );
  }
  if (platform === 'linkedin') {
    return (
      <svg className="tweet-platform-icon tweet-platform-icon-linkedin" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
      </svg>
    );
  }
  // reddit
  return (
    <svg className="tweet-platform-icon tweet-platform-icon-reddit" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
      <path d="M12 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0zm5.01 4.744c.688 0 1.25.561 1.25 1.249a1.25 1.25 0 0 1-2.498.056l-2.597-.547-.8 3.747c1.824.07 3.48.632 4.674 1.488.308-.309.73-.491 1.207-.491.968 0 1.754.786 1.754 1.754 0 .716-.435 1.333-1.01 1.614a3.111 3.111 0 0 1 .042.52c0 2.694-3.13 4.87-7.004 4.87-3.874 0-7.004-2.176-7.004-4.87 0-.183.015-.366.043-.534A1.748 1.748 0 0 1 4.028 12c0-.968.786-1.754 1.754-1.754.463 0 .898.196 1.207.49 1.207-.883 2.878-1.43 4.744-1.487l.885-4.182a.342.342 0 0 1 .14-.197.35.35 0 0 1 .238-.042l2.906.617a1.214 1.214 0 0 1 1.108-.701zM9.25 12C8.561 12 8 12.562 8 13.25c0 .687.561 1.248 1.25 1.248.687 0 1.248-.561 1.248-1.249 0-.688-.561-1.249-1.249-1.249zm5.5 0c-.687 0-1.248.561-1.248 1.25 0 .687.561 1.248 1.249 1.248.688 0 1.249-.561 1.249-1.249 0-.687-.562-1.249-1.25-1.249zm-5.466 3.99a.327.327 0 0 0-.231.094.33.33 0 0 0 0 .463c.842.842 2.484.913 2.961.913.477 0 2.105-.056 2.961-.913a.361.361 0 0 0 .029-.463.33.33 0 0 0-.464 0c-.547.533-1.684.73-2.512.73-.828 0-1.979-.196-2.512-.73a.326.326 0 0 0-.232-.095z" />
    </svg>
  );
}

const platformConfig: Record<Platform, { label: string; charLimit: number }> = {
  twitter: { label: 'X', charLimit: 280 },
  linkedin: { label: 'LinkedIn', charLimit: 3000 },
  reddit: { label: 'Reddit', charLimit: 10000 },
};

function renderContent(text: string): React.ReactNode[] {
  const parts = text.split(/((?:#|@)\w+|https?:\/\/[^\s]+)/g);
  return parts.map((part, i) => {
    if (part.startsWith('#')) {
      return <span key={i} className="tweet-content-hashtag">{part}</span>;
    }
    if (part.startsWith('@')) {
      return <span key={i} className="tweet-content-mention">{part}</span>;
    }
    if (part.startsWith('http://') || part.startsWith('https://')) {
      const display = part.replace(/^https?:\/\/(www\.)?/, '').slice(0, 30);
      return (
        <a
          key={i}
          className="tweet-content-url"
          href={part}
          onClick={(e) => e.stopPropagation()}
          target="_blank"
          rel="noopener noreferrer"
        >
          {display}{part.replace(/^https?:\/\/(www\.)?/, '').length > 30 ? '...' : ''}
        </a>
      );
    }
    return part;
  });
}

interface TweetCardProps {
  tweet: Tweet;
  index: number;
  onReplyChange: (index: number, reply: string) => void;
  onReplyMediaRemove: (index: number, mediaIndex: number) => void;
}

export function TweetCard({ tweet, index, onReplyChange, onReplyMediaRemove }: TweetCardProps) {
  const [replyText, setReplyText] = useState(tweet.reply || '');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Sync when reply is updated externally (e.g. by AI tool)
  useEffect(() => {
    setReplyText(tweet.reply || '');
  }, [tweet.reply]);

  const handleCardClick = (e: React.MouseEvent) => {
    // Don't navigate if clicking inside the reply area
    if ((e.target as HTMLElement).closest('.tweet-reply-section')) return;
    if (tweet.url) {
      window.open(tweet.url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleReplyInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setReplyText(value);
    onReplyChange(index, value);

    // Auto-resize
    const ta = e.target;
    ta.style.height = 'auto';
    ta.style.height = ta.scrollHeight + 'px';
  };

  const handleClearReply = (e: React.MouseEvent) => {
    e.stopPropagation();
    setReplyText('');
    onReplyChange(index, '');
  };

  const platform = detectPlatform(tweet);
  const pConfig = platformConfig[platform];

  const handleSubmitReply = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!replyText.trim() || overLimit) return;
    if (platform === 'twitter') {
      const tweetId = tweet.url.split('/').pop();
      const intentUrl = `https://x.com/intent/tweet?in_reply_to=${tweetId}&text=${encodeURIComponent(replyText)}`;
      window.open(intentUrl, '_blank', 'noopener,noreferrer');
    } else {
      // LinkedIn and Reddit don't have intent URLs — open the post directly
      window.open(tweet.url, '_blank', 'noopener,noreferrer');
    }
  };

  const charCount = replyText.length;
  const charLimit = pConfig.charLimit;
  const overLimit = charCount > charLimit;

  const hasMetrics = tweet.metrics && (
    tweet.metrics.replies != null ||
    tweet.metrics.retweets != null ||
    tweet.metrics.likes != null ||
    tweet.metrics.views != null
  );

  return (
    <div className={`tweet-card tweet-card-${platform}`} onClick={handleCardClick}>
      <div className="tweet-card-header">
        <div className="tweet-card-avatar">
          {tweet.author?.avatar ? (
            <img src={tweet.author.avatar} alt="" />
          ) : (
            getInitial(tweet.author)
          )}
        </div>
        <div className="tweet-card-author">
          <span className="tweet-card-name">
            {tweet.author?.name || 'Unknown'}
          </span>
          <span>
            <span className="tweet-card-handle">
              {platform === 'reddit' ? 'u/' : '@'}{tweet.author?.handle || 'unknown'}
            </span>
            {tweet.timestamp && (
              <>
                <span className="tweet-card-separator">·</span>
                <span className="tweet-card-timestamp">
                  {formatTimestamp(tweet.timestamp)}
                </span>
              </>
            )}
          </span>
        </div>
        <div className="tweet-card-platform-badge">
          <PlatformIcon platform={platform} />
        </div>
      </div>

      <div className="tweet-card-content">
        {renderContent(tweet.content)}
      </div>

      {hasMetrics && (
        <div className="tweet-card-metrics">
          {tweet.metrics!.replies != null && (
            <span className="tweet-metric">
              <span className="tweet-metric-icon">{platform === 'reddit' ? '💬' : '💬'}</span>
              {formatNumber(tweet.metrics!.replies)}
            </span>
          )}
          {tweet.metrics!.retweets != null && platform !== 'reddit' && (
            <span className="tweet-metric">
              <span className="tweet-metric-icon">{platform === 'linkedin' ? '🔄' : '🔁'}</span>
              {formatNumber(tweet.metrics!.retweets)}
            </span>
          )}
          {tweet.metrics!.likes != null && (
            <span className="tweet-metric">
              <span className="tweet-metric-icon">{platform === 'reddit' ? '⬆' : platform === 'linkedin' ? '👍' : '❤️'}</span>
              {formatNumber(tweet.metrics!.likes)}
            </span>
          )}
          {tweet.metrics!.views != null && (
            <span className="tweet-metric">
              <span className="tweet-metric-icon">👁</span>
              {formatNumber(tweet.metrics!.views)}
            </span>
          )}
        </div>
      )}

      {/* Reply section */}
      <div className="tweet-reply-section">
        <div className="tweet-reply-box">
          <textarea
            ref={textareaRef}
            className="tweet-reply-input"
            placeholder={`Reply to @${tweet.author?.handle || 'unknown'}...`}
            value={replyText}
            onChange={handleReplyInput}
            rows={2}
          />
          {tweet.replyMedia && tweet.replyMedia.length > 0 && (
            <div className="tweet-reply-media">
              {tweet.replyMedia.map((url, mi) => (
                <div key={mi} className="tweet-reply-media-item">
                  <img src={url} alt={`Attachment ${mi + 1}`} />
                  <button
                    className="tweet-reply-media-remove"
                    onClick={(e) => { e.stopPropagation(); onReplyMediaRemove(index, mi); }}
                  >
                    x
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="tweet-reply-footer">
            <span className={`tweet-reply-count ${overLimit ? 'tweet-reply-count-over' : ''}`}>
              {charCount}/{charLimit}
            </span>
            <div className="tweet-reply-actions">
              {replyText && (
                <button className="tweet-reply-clear" onClick={handleClearReply}>
                  Clear
                </button>
              )}
              <button
                className="tweet-reply-submit"
                onClick={handleSubmitReply}
                disabled={!replyText.trim() || overLimit}
              >
                {platform === 'twitter' ? 'Reply on X' : `Open on ${pConfig.label}`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
