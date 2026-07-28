export const MAX_XQUIK_TOOL_ITEMS = 100;

export const XQUIK_TWEET_MODES = [
  'legacy',
  'tweet',
  'tweets',
  'search',
  'profileTweets',
  'profileReplies',
  'profileMedia',
  'profileLikes',
  'listTweets',
  'article',
  'replies',
  'quotes',
  'thread',
  'retweeters',
  'favoriters',
] as const;

export const XQUIK_FOLLOWER_RELATIONS = [
  'followers',
  'following',
  'verified_followers',
  'list_members',
  'list_followers',
  'community_members',
] as const;

const TWEET_ARRAY_FIELDS = {
  start_urls: 'startUrls',
  profile_urls: 'profileUrls',
  twitter_handles: 'twitterHandles',
  list_ids: 'listIds',
  tweet_ids: 'tweetIds',
  search_terms: 'searchTerms',
  article_tweet_ids: 'articleTweetIds',
  reply_tweet_ids: 'replyTweetIds',
  quote_tweet_ids: 'quoteTweetIds',
  thread_tweet_ids: 'threadTweetIds',
  retweeter_tweet_ids: 'retweeterTweetIds',
  favoriter_tweet_ids: 'favoriterTweetIds',
} as const;

const FOLLOWER_ARRAY_FIELDS = {
  start_urls: 'startUrls',
  targets: 'targets',
  profile_urls: 'profileUrls',
  twitter_handles: 'twitterHandles',
  user_ids: 'userIds',
  twitter_user_ids: 'twitterUserIds',
  list_ids: 'listIds',
  community_ids: 'communityIds',
} as const;

const NUMERIC_TWEET_FIELDS = [
  'list_ids',
  'tweet_ids',
  'article_tweet_ids',
  'reply_tweet_ids',
  'quote_tweet_ids',
  'thread_tweet_ids',
  'retweeter_tweet_ids',
  'favoriter_tweet_ids',
] as const;

const NUMERIC_FOLLOWER_FIELDS = [
  'user_ids',
  'twitter_user_ids',
  'list_ids',
  'community_ids',
] as const;

export function buildXquikTweetInput(
  params: Record<string, unknown>
): Record<string, unknown> {
  const mode = readEnum(params, 'mode', XQUIK_TWEET_MODES);
  const input: Record<string, unknown> = {
    mode,
    maxItems: readBoundedItems(params),
  };

  copyArrays(input, params, TWEET_ARRAY_FIELDS);
  requireTarget(input, Object.values(TWEET_ARRAY_FIELDS), 'tweet');
  validateXUrls(readOptionalArray(params, 'start_urls'));
  validateXUrls(readOptionalArray(params, 'profile_urls'));
  validateHandles(readOptionalArray(params, 'twitter_handles'));
  validateNumericFields(params, NUMERIC_TWEET_FIELDS);

  copyPositiveInteger(input, params, 'max_items_per_target', 'maxItemsPerTarget');
  copyEnum(input, params, 'query_type', 'queryType', [
    'Latest',
    'Top',
    'Latest + Top',
  ]);
  copyEnum(input, params, 'output_variant', 'outputVariant', [
    'legacy',
    'rich',
    'raw',
  ]);
  copyEnum(input, params, 'output_preset', 'outputPreset', [
    'nested',
    'flat',
  ]);
  copyEnum(input, params, 'field_style', 'fieldStyle', [
    'legacy',
    'camelCase',
    'snake_case',
  ]);

  const booleanFields = {
    include_search_terms: 'includeSearchTerms',
    include_raw: 'includeRaw',
    include_articles: 'includeArticles',
    include_original_tweet: 'includeOriginalTweet',
    include_unavailable_fields: 'includeUnavailableFields',
    respect_profile_subpages: 'respectProfileSubpages',
  } as const;
  copyBooleans(input, params, booleanFields);
  return input;
}

export function buildXquikFollowerInput(
  params: Record<string, unknown>
): Record<string, unknown> {
  const input: Record<string, unknown> = {
    maxItems: readBoundedItems(params),
    includeTargetMetadata: true,
  };

  copyArrays(input, params, FOLLOWER_ARRAY_FIELDS);
  requireTarget(input, Object.values(FOLLOWER_ARRAY_FIELDS), 'follower');
  validateXUrls(readOptionalArray(params, 'start_urls'));
  validateXUrls(readOptionalArray(params, 'profile_urls'));
  validateFollowerTargets(readOptionalArray(params, 'targets'));
  validateHandles(readOptionalArray(params, 'twitter_handles'));
  validateNumericFields(params, NUMERIC_FOLLOWER_FIELDS);

  copyEnum(
    input,
    params,
    'relation',
    'relation',
    XQUIK_FOLLOWER_RELATIONS
  );
  const relations = readOptionalArray(params, 'relations');
  if (relations !== undefined) {
    for (const relation of relations) {
      if (
        !(XQUIK_FOLLOWER_RELATIONS as readonly string[]).includes(relation)
      ) {
        throw new Error(`Unsupported Xquik follower relation: ${relation}`);
      }
    }
    input.relations = relations;
  }

  copyPositiveInteger(input, params, 'max_items_per_target', 'maxItemsPerTarget');
  copyEnum(input, params, 'output_mode', 'outputMode', [
    'compact',
    'full',
    'raw',
  ]);
  copyEnum(input, params, 'dedupe_mode', 'dedupeMode', [
    'none',
    'first',
    'merge',
  ]);
  copyEnum(input, params, 'verified_type', 'verifiedType', [
    'blue',
    'business',
    'government',
  ]);

  const booleanFields = {
    overlap_mode: 'overlapMode',
    include_raw: 'includeRaw',
    include_unavailable_fields: 'includeUnavailableFields',
    include_unavailable_users: 'includeUnavailableUsers',
    include_target_metadata: 'includeTargetMetadata',
    dedupe_across_targets: 'dedupeAcrossTargets',
    verified_only: 'verifiedOnly',
    has_website: 'hasWebsite',
    has_location: 'hasLocation',
  } as const;
  copyBooleans(input, params, booleanFields);

  const integerFields = {
    min_followers: 'minFollowers',
    max_followers: 'maxFollowers',
    min_following: 'minFollowing',
    max_following: 'maxFollowing',
    min_statuses: 'minStatuses',
    max_statuses: 'maxStatuses',
    min_account_age_days: 'minAccountAgeDays',
  } as const;
  for (const [source, target] of Object.entries(integerFields)) {
    copyNonnegativeInteger(input, params, source, target);
  }

  const stringFields = {
    username_contains: 'usernameContains',
    bio_contains: 'bioContains',
    location_contains: 'locationContains',
  } as const;
  for (const [source, target] of Object.entries(stringFields)) {
    copyString(input, params, source, target);
  }

  validateRange(input, 'minFollowers', 'maxFollowers');
  validateRange(input, 'minFollowing', 'maxFollowing');
  validateRange(input, 'minStatuses', 'maxStatuses');
  return input;
}

export function requireXquikPaidRunApproval(
  params: Record<string, unknown>
): void {
  if (params.confirm_paid_run !== true) {
    throw new Error('Confirm the paid Actor run before continuing');
  }
}

export function readXquikChargeCap(
  params: Record<string, unknown>
): number {
  const value = params.max_total_charge_usd;
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value <= 0
  ) {
    throw new Error('max_total_charge_usd must be a positive finite number');
  }
  return value;
}

function readBoundedItems(params: Record<string, unknown>): number {
  const value = params.max_results;
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > MAX_XQUIK_TOOL_ITEMS
  ) {
    throw new Error(
      `max_results must be an integer from 1 to ${MAX_XQUIK_TOOL_ITEMS}`
    );
  }
  return value;
}

function readOptionalArray(
  params: Record<string, unknown>,
  key: string
): string[] | undefined {
  const value = params[key];
  if (value === undefined) return undefined;
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    !value.every((item) => typeof item === 'string' && item.trim().length > 0)
  ) {
    throw new Error(`${key} must be a nonempty string array`);
  }
  return value.map((item) => item.trim());
}

function readEnum<T extends readonly string[]>(
  params: Record<string, unknown>,
  key: string,
  choices: T
): T[number] {
  const value = params[key];
  if (typeof value !== 'string' || !choices.includes(value as T[number])) {
    throw new Error(`${key} must be one of: ${choices.join(', ')}`);
  }
  return value as T[number];
}

function copyArrays(
  input: Record<string, unknown>,
  params: Record<string, unknown>,
  fields: Record<string, string>
): void {
  for (const [source, target] of Object.entries(fields)) {
    const value = readOptionalArray(params, source);
    if (value !== undefined) input[target] = value;
  }
}

function copyEnum<T extends readonly string[]>(
  input: Record<string, unknown>,
  params: Record<string, unknown>,
  source: string,
  target: string,
  choices: T
): void {
  if (params[source] !== undefined) {
    input[target] = readEnum(params, source, choices);
  }
}

function copyBooleans(
  input: Record<string, unknown>,
  params: Record<string, unknown>,
  fields: Record<string, string>
): void {
  for (const [source, target] of Object.entries(fields)) {
    const value = params[source];
    if (value === undefined) continue;
    if (typeof value !== 'boolean') {
      throw new Error(`${source} must be a boolean`);
    }
    input[target] = value;
  }
}

function copyPositiveInteger(
  input: Record<string, unknown>,
  params: Record<string, unknown>,
  source: string,
  target: string
): void {
  const value = params[source];
  if (value === undefined) return;
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value <= 0 ||
    value > MAX_XQUIK_TOOL_ITEMS
  ) {
    throw new Error(
      `${source} must be an integer from 1 to ${MAX_XQUIK_TOOL_ITEMS}`
    );
  }
  input[target] = value;
}

function copyNonnegativeInteger(
  input: Record<string, unknown>,
  params: Record<string, unknown>,
  source: string,
  target: string
): void {
  const value = params[source];
  if (value === undefined) return;
  if (
    typeof value !== 'number' ||
    !Number.isInteger(value) ||
    value < 0
  ) {
    throw new Error(`${source} must be a nonnegative integer`);
  }
  input[target] = value;
}

function copyString(
  input: Record<string, unknown>,
  params: Record<string, unknown>,
  source: string,
  target: string
): void {
  const value = params[source];
  if (value === undefined) return;
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${source} must be a nonempty string`);
  }
  input[target] = value.trim();
}

function requireTarget(
  input: Record<string, unknown>,
  fields: readonly string[],
  actor: string
): void {
  const hasTarget = fields.some(
    (field) => Array.isArray(input[field]) && input[field].length > 0
  );
  if (!hasTarget) {
    throw new Error(`Provide at least one ${actor} target field`);
  }
}

function validateHandles(handles: string[] | undefined): void {
  for (const handle of handles ?? []) {
    if (!/^@?[A-Za-z0-9_]{1,15}$/.test(handle)) {
      throw new Error(`Invalid X handle: ${handle}`);
    }
  }
}

function validateNumericFields(
  params: Record<string, unknown>,
  fields: readonly string[]
): void {
  for (const field of fields) {
    for (const value of readOptionalArray(params, field) ?? []) {
      if (!/^\d+$/.test(value)) {
        throw new Error(`${field} must contain numeric IDs`);
      }
    }
  }
}

function validateFollowerTargets(targets: string[] | undefined): void {
  for (const target of targets ?? []) {
    if (/^https?:\/\//i.test(target)) {
      validateXUrls([target]);
    } else if (
      !/^@?[A-Za-z0-9_]{1,15}$/.test(target) &&
      !/^\d+$/.test(target)
    ) {
      throw new Error(`Invalid X follower target: ${target}`);
    }
  }
}

function validateXUrls(urls: string[] | undefined): void {
  const allowedHosts = new Set([
    'x.com',
    'www.x.com',
    'twitter.com',
    'www.twitter.com',
    'mobile.twitter.com',
  ]);

  for (const value of urls ?? []) {
    let url: URL;
    try {
      url = new URL(value);
    } catch {
      throw new Error('Invalid X URL. Use an x.com or twitter.com URL.');
    }
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      !allowedHosts.has(url.hostname.toLowerCase()) ||
      url.username ||
      url.password
    ) {
      throw new Error('Unsupported X URL. Use an x.com or twitter.com URL.');
    }
  }
}

function validateRange(
  input: Record<string, unknown>,
  minimumKey: string,
  maximumKey: string
): void {
  const minimum = input[minimumKey];
  const maximum = input[maximumKey];
  if (
    typeof minimum === 'number' &&
    typeof maximum === 'number' &&
    minimum > maximum
  ) {
    throw new Error(`${minimumKey} must not exceed ${maximumKey}`);
  }
}
