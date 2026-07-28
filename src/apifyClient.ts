const APIFY_API_BASE = 'https://api.apify.com/v2';
const PENDING_RUN_STATUSES = new Set([
  'READY',
  'RUNNING',
  'TIMING-OUT',
  'ABORTING',
]);

export interface ApifyRunLimits {
  maxItems?: number;
  maxTotalChargeUsd?: number;
}

interface ApifyRunData {
  id: string;
  status: string;
  defaultDatasetId: string;
}

export async function runApifyActor(
  actorId: string,
  input: Record<string, unknown>,
  token: string,
  limits: ApifyRunLimits = {}
): Promise<unknown[]> {
  validateLimits(limits);

  const runUrl = new URL(`${APIFY_API_BASE}/acts/${actorId}/runs`);
  runUrl.searchParams.set('waitForFinish', '120');
  if (limits.maxItems !== undefined) {
    runUrl.searchParams.set('maxItems', String(limits.maxItems));
  }
  if (limits.maxTotalChargeUsd !== undefined) {
    runUrl.searchParams.set(
      'maxTotalChargeUsd',
      String(limits.maxTotalChargeUsd)
    );
  }

  let run = await requestRun(runUrl, token, input);
  while (PENDING_RUN_STATUSES.has(run.status)) {
    const pollUrl = new URL(`${APIFY_API_BASE}/actor-runs/${run.id}`);
    pollUrl.searchParams.set('waitForFinish', '60');
    run = await requestRun(pollUrl, token);
  }

  if (run.status !== 'SUCCEEDED') {
    throw new Error(`Apify actor ${actorId} run status: ${run.status}`);
  }

  const datasetUrl = new URL(
    `${APIFY_API_BASE}/datasets/${run.defaultDatasetId}/items`
  );
  datasetUrl.searchParams.set('format', 'json');
  if (limits.maxItems !== undefined) {
    datasetUrl.searchParams.set('limit', String(limits.maxItems));
  }

  const datasetResponse = await fetch(datasetUrl, {
    headers: authorizationHeader(token),
  });
  if (!datasetResponse.ok) {
    throw new Error(
      `Failed to fetch Apify results: ${datasetResponse.status}`
    );
  }

  const items: unknown = await datasetResponse.json();
  if (!Array.isArray(items)) {
    throw new Error('Apify dataset response was not an array');
  }
  return items;
}

async function requestRun(
  url: URL,
  token: string,
  input?: Record<string, unknown>
): Promise<ApifyRunData> {
  const response = await fetch(url, {
    method: input === undefined ? 'GET' : 'POST',
    headers: {
      ...authorizationHeader(token),
      ...(input === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(input === undefined ? {} : { body: JSON.stringify(input) }),
  });

  if (!response.ok) {
    throw new Error(`Apify run request failed: ${response.status}`);
  }

  const payload: unknown = await response.json();
  if (
    !isObject(payload) ||
    !isObject(payload.data) ||
    typeof payload.data.id !== 'string' ||
    typeof payload.data.status !== 'string' ||
    typeof payload.data.defaultDatasetId !== 'string'
  ) {
    throw new Error('Apify run response was missing required fields');
  }

  return {
    id: payload.data.id,
    status: payload.data.status,
    defaultDatasetId: payload.data.defaultDatasetId,
  };
}

function authorizationHeader(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

function validateLimits(limits: ApifyRunLimits): void {
  if (
    limits.maxItems !== undefined &&
    (!Number.isInteger(limits.maxItems) || limits.maxItems <= 0)
  ) {
    throw new Error('maxItems must be a positive integer');
  }
  if (
    limits.maxTotalChargeUsd !== undefined &&
    (!Number.isFinite(limits.maxTotalChargeUsd) ||
      limits.maxTotalChargeUsd <= 0)
  ) {
    throw new Error('maxTotalChargeUsd must be a positive finite number');
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
