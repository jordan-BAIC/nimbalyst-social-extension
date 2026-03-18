export interface TweetAuthor {
  name: string;
  handle: string;
  avatar?: string;
}

export interface TweetMetrics {
  likes?: number;
  retweets?: number;
  replies?: number;
  views?: number;
}

export interface Tweet {
  url: string;
  content: string;
  author?: TweetAuthor;
  timestamp?: string;
  metrics?: TweetMetrics;
  reply?: string;
  replyMedia?: string[];
}

export interface TweetConfig {
  theme?: string;
}

export interface TweetFile {
  config?: TweetConfig;
  tweets: Tweet[];
}
