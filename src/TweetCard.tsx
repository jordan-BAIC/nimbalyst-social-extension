import React, { useState, useRef, useEffect } from 'react';
import type { Tweet } from './types';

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

  const handleSubmitReply = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!replyText.trim() || replyText.length > 280) return;
    // Open Twitter/X intent URL with pre-filled reply
    const tweetId = tweet.url.split('/').pop();
    const intentUrl = `https://x.com/intent/tweet?in_reply_to=${tweetId}&text=${encodeURIComponent(replyText)}`;
    window.open(intentUrl, '_blank', 'noopener,noreferrer');
  };

  const charCount = replyText.length;
  const overLimit = charCount > 280;

  const hasMetrics = tweet.metrics && (
    tweet.metrics.replies != null ||
    tweet.metrics.retweets != null ||
    tweet.metrics.likes != null ||
    tweet.metrics.views != null
  );

  return (
    <div className="tweet-card" onClick={handleCardClick}>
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
              @{tweet.author?.handle || 'unknown'}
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
      </div>

      <div className="tweet-card-content">
        {renderContent(tweet.content)}
      </div>

      {hasMetrics && (
        <div className="tweet-card-metrics">
          {tweet.metrics!.replies != null && (
            <span className="tweet-metric">
              <span className="tweet-metric-icon">💬</span>
              {formatNumber(tweet.metrics!.replies)}
            </span>
          )}
          {tweet.metrics!.retweets != null && (
            <span className="tweet-metric">
              <span className="tweet-metric-icon">🔁</span>
              {formatNumber(tweet.metrics!.retweets)}
            </span>
          )}
          {tweet.metrics!.likes != null && (
            <span className="tweet-metric">
              <span className="tweet-metric-icon">❤️</span>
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
              {charCount}/280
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
                Reply on X
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
