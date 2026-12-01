/**
 * Service layer for fetching and normalizing RSVP & Guest Dashboard data
 * from the Google Apps Script Web App JSON endpoint.
 */

export class RsvpApiError extends Error {
  constructor(message, { code = 'API_ERROR', status = 0 } = {}) {
    super(message);
    this.name = 'RsvpApiError';
    this.code = code;
    this.status = status;
  }
}

export function getAppsScriptUrl() {
  return (import.meta.env.VITE_APPS_SCRIPT_URL || '').trim();
}

export function getEnvDashboardKey() {
  return (import.meta.env.VITE_DASHBOARD_KEY || '').trim();
}

export function isDashboardConfigured() {
  return Boolean(getAppsScriptUrl());
}

/**
 * Normalizes a single RSVP row defensively so blank/null fields never cause NaN or crashes.
 */
function normalizeRow(raw, index) {
  const row = raw && typeof raw === 'object' ? raw : {};
  const status = String(
    row.status ?? row['Will You Be Joining Us ?'] ?? row.attendance ?? 'Pending'
  ).trim();
  const isDeclined = status.toLowerCase().includes('decline');
  const rawCount =
    row.guestCount ?? row['How Many Guests Will be Attending ?'] ?? row.guests ?? 0;
  const parsedCount = isDeclined ? 0 : Number(rawCount) || 0;

  return {
    id: row.id ?? `rsvp-${index}`,
    timestamp: String(row.timestamp ?? row.Timestamp ?? '').trim(),
    name: String(row.name ?? row['Your name'] ?? 'Guest').trim() || 'Guest',
    status: status || 'Pending',
    guestCount: Math.max(0, parsedCount),
    additionalNames: String(
      row.additionalNames ?? row['Additional name'] ?? row.additionalName ?? ''
    ).trim(),
  };
}

/**
 * Normalizes the full dashboard payload into { summary, rows }.
 */
export function normalizeDashboardPayload(payload) {
  const rawRows = Array.isArray(payload?.rows) ? payload.rows : [];
  const rows = rawRows.map((row, idx) => normalizeRow(row, idx));

  const computed = rows.reduce(
    (acc, row) => {
      const statusLower = row.status.toLowerCase();
      if (statusLower.includes('accept')) {
        acc.accepted += 1;
        acc.totalGuests += Number(row.guestCount) || 0;
      } else if (statusLower.includes('decline')) {
        acc.declined += 1;
      }
      return acc;
    },
    { totalResponses: rows.length, totalGuests: 0, accepted: 0, declined: 0 }
  );

  const rawSummary = payload?.summary;
  const summary = {
    totalResponses:
      rawSummary && rawSummary.totalResponses !== undefined
        ? Number(rawSummary.totalResponses) || 0
        : computed.totalResponses,
    totalGuests:
      rawSummary && rawSummary.totalGuests !== undefined
        ? Number(rawSummary.totalGuests) || 0
        : computed.totalGuests,
    accepted:
      rawSummary && rawSummary.accepted !== undefined
        ? Number(rawSummary.accepted) || 0
        : computed.accepted,
    declined:
      rawSummary && rawSummary.declined !== undefined
        ? Number(rawSummary.declined) || 0
        : computed.declined,
  };

  return { summary, rows };
}

/**
 * Fetches live RSVP summary and guest rows from Google Apps Script doGet(e).
 */
export async function fetchRsvpDashboard({ key, signal, timeoutMs = 15000 } = {}) {
  const baseUrl = getAppsScriptUrl();
  if (!baseUrl) {
    throw new RsvpApiError(
      'Apps Script endpoint URL is not configured. Set VITE_APPS_SCRIPT_URL in your .env file.',
      { code: 'NOT_CONFIGURED' }
    );
  }

  let endpointUrl;
  try {
    endpointUrl = new URL(baseUrl);
  } catch {
    throw new RsvpApiError(
      'VITE_APPS_SCRIPT_URL is not a valid URL. Please check your .env configuration.',
      { code: 'INVALID_URL' }
    );
  }

  const effectiveKey = typeof key === 'string' ? key.trim() : getEnvDashboardKey();
  if (effectiveKey) {
    endpointUrl.searchParams.set('key', effectiveKey);
  }

  const timeoutController = new AbortController();
  const timerId = setTimeout(() => timeoutController.abort(), timeoutMs);

  const onExternalAbort = () => timeoutController.abort();
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timerId);
      throw new DOMException('Aborted', 'AbortError');
    }
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const response = await fetch(endpointUrl.toString(), {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal: timeoutController.signal,
    });

    const contentType = response.headers.get('content-type') || '';
    const rawText = await response.text();

    if (!response.ok) {
      throw new RsvpApiError(
        `Server returned HTTP ${response.status}. Verify your Apps Script Web App deployment permissions.`,
        { code: 'HTTP_ERROR', status: response.status }
      );
    }

    let data;
    try {
      data = JSON.parse(rawText);
    } catch {
      const hint = contentType.includes('text/html')
        ? 'Received an HTML page instead of JSON. Ensure Apps Script is deployed with "Who has access: Anyone".'
        : 'Received a non-JSON response from the Apps Script endpoint.';
      throw new RsvpApiError(hint, { code: 'INVALID_JSON', status: response.status });
    }

    if (data && data.error) {
      const isUnauthorized =
        data.code === 401 || String(data.error).toLowerCase().includes('unauthorized');
      throw new RsvpApiError(String(data.error), {
        code: isUnauthorized ? 'UNAUTHORIZED' : 'SCRIPT_ERROR',
        status: Number(data.code) || 400,
      });
    }

    return normalizeDashboardPayload(data);
  } catch (err) {
    if (err instanceof RsvpApiError) {
      throw err;
    }
    if (err?.name === 'AbortError') {
      if (signal?.aborted) {
        throw err;
      }
      throw new RsvpApiError(
        'Request timed out while contacting Google Apps Script. Please try again.',
        { code: 'TIMEOUT' }
      );
    }
    throw new RsvpApiError(
      err?.message || 'Network error while fetching RSVP data. Check your connection and try again.',
      { code: 'NETWORK_ERROR' }
    );
  } finally {
    clearTimeout(timerId);
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort);
    }
  }
}
