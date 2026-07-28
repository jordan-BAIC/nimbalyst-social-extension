import type { ExtensionAITool } from '@nimbalyst/extension-sdk';
import { runApifyActor } from './apifyClient';
import { getApifyToken } from './tokenStore';
import {
  buildXquikFollowerInput,
  buildXquikTweetInput,
  MAX_XQUIK_TOOL_ITEMS,
  readXquikChargeCap,
  requireXquikPaidRunApproval,
  XQUIK_FOLLOWER_RELATIONS,
  XQUIK_TWEET_MODES,
} from './xquikInputs';

const XQUIK_TWEET_ACTOR = 'xquik~x-tweet-scraper';
const XQUIK_FOLLOWER_ACTOR = 'xquik~x-follower-scraper';

const stringArraySchema = {
  type: 'array' as const,
  items: { type: 'string' as const },
};

const boundedItemsSchema = {
  type: 'number' as const,
  description: `Result limit (1-${MAX_XQUIK_TOOL_ITEMS})`,
};

const chargeCapSchema = {
  type: 'number' as const,
  description: 'Maximum total Actor charge in USD',
};

const paidRunSchema = {
  type: 'boolean' as const,
  description: 'Must be true after the user approves this paid run',
};

interface XquikToolResult {
  success: boolean;
  message?: string;
  data?: {
    actor: string;
    items: unknown[];
  };
  error?: string;
}

export const xquikTools: ExtensionAITool[] = [
  {
    name: 'tweets.xquik_tweets',
    description:
      'Run the Xquik X Tweet Scraper through Apify for bounded tweet, search, timeline, list, conversation, or engagement routes. Requires explicit paid-run approval and a server-side charge cap.',
    scope: 'global',
    inputSchema: {
      type: 'object',
      properties: {
        mode: {
          type: 'string',
          enum: [...XQUIK_TWEET_MODES],
          description: 'Native Xquik Tweet Scraper mode',
        },
        start_urls: stringArraySchema,
        profile_urls: stringArraySchema,
        twitter_handles: stringArraySchema,
        list_ids: stringArraySchema,
        tweet_ids: stringArraySchema,
        search_terms: stringArraySchema,
        article_tweet_ids: stringArraySchema,
        reply_tweet_ids: stringArraySchema,
        quote_tweet_ids: stringArraySchema,
        thread_tweet_ids: stringArraySchema,
        retweeter_tweet_ids: stringArraySchema,
        favoriter_tweet_ids: stringArraySchema,
        max_results: boundedItemsSchema,
        max_items_per_target: {
          type: 'number',
          description: 'Optional per-target result limit',
        },
        query_type: {
          type: 'string',
          enum: ['Latest', 'Top', 'Latest + Top'],
        },
        output_variant: {
          type: 'string',
          enum: ['legacy', 'rich', 'raw'],
        },
        output_preset: {
          type: 'string',
          enum: ['nested', 'flat'],
        },
        field_style: {
          type: 'string',
          enum: ['legacy', 'camelCase', 'snake_case'],
        },
        include_search_terms: { type: 'boolean' },
        include_raw: { type: 'boolean' },
        include_articles: { type: 'boolean' },
        include_original_tweet: { type: 'boolean' },
        include_unavailable_fields: { type: 'boolean' },
        respect_profile_subpages: { type: 'boolean' },
        max_total_charge_usd: chargeCapSchema,
        confirm_paid_run: paidRunSchema,
      },
      required: [
        'mode',
        'max_results',
        'max_total_charge_usd',
        'confirm_paid_run',
      ],
    },
    handler: (params) => runXquikTool(
      XQUIK_TWEET_ACTOR,
      'X Tweet Scraper',
      buildXquikTweetInput,
      params
    ),
  },
  {
    name: 'tweets.xquik_followers',
    description:
      'Run the Xquik X Follower Scraper through Apify for bounded public followers, following, verified followers, list members, list followers, community members, or audience overlap. Requires explicit paid-run approval and a server-side charge cap.',
    scope: 'global',
    inputSchema: {
      type: 'object',
      properties: {
        relation: {
          type: 'string',
          enum: [...XQUIK_FOLLOWER_RELATIONS],
        },
        relations: {
          ...stringArraySchema,
          items: {
            type: 'string',
            enum: [...XQUIK_FOLLOWER_RELATIONS],
          },
        },
        start_urls: stringArraySchema,
        targets: stringArraySchema,
        profile_urls: stringArraySchema,
        twitter_handles: stringArraySchema,
        user_ids: stringArraySchema,
        twitter_user_ids: stringArraySchema,
        list_ids: stringArraySchema,
        community_ids: stringArraySchema,
        max_results: boundedItemsSchema,
        max_items_per_target: {
          type: 'number',
          description: 'Optional per-target result limit',
        },
        output_mode: {
          type: 'string',
          enum: ['compact', 'full', 'raw'],
        },
        dedupe_mode: {
          type: 'string',
          enum: ['none', 'first', 'merge'],
        },
        overlap_mode: { type: 'boolean' },
        include_raw: { type: 'boolean' },
        include_unavailable_fields: { type: 'boolean' },
        include_unavailable_users: { type: 'boolean' },
        include_target_metadata: { type: 'boolean' },
        dedupe_across_targets: { type: 'boolean' },
        min_followers: { type: 'number' },
        max_followers: { type: 'number' },
        min_following: { type: 'number' },
        max_following: { type: 'number' },
        min_statuses: { type: 'number' },
        max_statuses: { type: 'number' },
        min_account_age_days: { type: 'number' },
        verified_only: { type: 'boolean' },
        verified_type: {
          type: 'string',
          enum: ['blue', 'business', 'government'],
        },
        username_contains: { type: 'string' },
        bio_contains: { type: 'string' },
        location_contains: { type: 'string' },
        has_website: { type: 'boolean' },
        has_location: { type: 'boolean' },
        max_total_charge_usd: chargeCapSchema,
        confirm_paid_run: paidRunSchema,
      },
      required: [
        'max_results',
        'max_total_charge_usd',
        'confirm_paid_run',
      ],
    },
    handler: (params) => runXquikTool(
      XQUIK_FOLLOWER_ACTOR,
      'X Follower Scraper',
      buildXquikFollowerInput,
      params
    ),
  },
];

async function runXquikTool(
  actorId: string,
  actorName: string,
  buildInput: (
    params: Record<string, unknown>
  ) => Record<string, unknown>,
  params: Record<string, unknown>
): Promise<XquikToolResult> {
  try {
    requireXquikPaidRunApproval(params);
    const input = buildInput(params);
    const maxItems = input.maxItems as number;
    const maxTotalChargeUsd = readXquikChargeCap(params);
    const token = requireToken();
    const items = await runApifyActor(
      actorId,
      input,
      token,
      { maxItems, maxTotalChargeUsd }
    );

    return {
      success: true,
      message: `Xquik ${actorName} returned ${items.length} rows`,
      data: {
        actor: actorId.replace('~', '/'),
        items,
      },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      success: false,
      error: `Xquik ${actorName} run failed: ${message}`,
    };
  }
}

function requireToken(): string {
  const token = getApifyToken();
  if (!token) {
    throw new Error(
      'No Apify API token configured. Set apifyToken in extension settings.'
    );
  }
  return token;
}
