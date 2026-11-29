export interface FormattedAuditDetailItem {
  label: string;
  value: string;
}

export interface FormattedAuditDetails {
  summary: string;
  items: FormattedAuditDetailItem[];
  rawFallback?: string;
}

const MONEY_KEYS = new Set([
  'expected_share',
  'expected_total',
  'amount',
  'price',
  'card_price',
  'platform_share',
  'school_share',
  'total_amount',
  'total_share',
]);

const NOISE_KEYS = new Set([
  'id',
  'school_id',
  'user_id',
  'entity_id',
  'created_at',
  'updated_at',
  'password_hash',
]);

const FILE_NAME_KEYS = ['fileName', 'filename', 'file_name', 'file'];

const GLOBAL_KEY_LABELS: Record<string, string> = {
  newImported: 'New students imported',
  new_imported: 'New students imported',
  updatedCount: 'Records updated',
  updated_count: 'Records updated',
  skippedCount: 'Records skipped',
  skipped_count: 'Records skipped',
  errorCount: 'Errors',
  error_count: 'Errors',
  expected_share: 'Expected Share',
  expected_total: 'Expected Total',
  fileName: 'File Name',
  filename: 'File Name',
  file_name: 'File Name',
};

const ACTION_KEY_LABELS: Record<string, Record<string, string>> = {
  ROSTER_IMPORT: {
    newImported: 'New students imported',
    updatedCount: 'Existing students updated',
    skippedCount: 'Rows skipped',
  },
  TEACHER_IMPORT: {
    newImported: 'New teachers imported',
    updatedCount: 'Existing teachers updated',
  },
};

/**
 * Converts camelCase or snake_case keys to Title Case.
 */
function keyToTitleCase(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function getLabelForKey(action: string, key: string): string {
  return (
    ACTION_KEY_LABELS[action]?.[key] ||
    GLOBAL_KEY_LABELS[key] ||
    keyToTitleCase(key)
  );
}

function formatValue(key: string, value: unknown): string {
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }
  if (typeof value === 'number') {
    if (MONEY_KEYS.has(key)) {
      return `₦${value.toLocaleString('en-NG')}`;
    }
    return value.toLocaleString('en-NG');
  }
  if (typeof value === 'string') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.length === 0 ? 'None' : value.join(', ');
  }
  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>)
      .map(([k, v]) => `${keyToTitleCase(k)}: ${String(v)}`)
      .join(', ');
  }
  return String(value ?? '');
}

/**
 * Turns raw audit details (JSON string, object, plain string, or null)
 * into a short human-readable summary and a clean label/value list.
 */
export function formatAuditDetails(
  action: string,
  details: unknown
): FormattedAuditDetails {
  if (details === null || details === undefined || details === '') {
    return { summary: '-', items: [] };
  }

  let parsed: unknown = details;
  if (typeof details === 'string') {
    const trimmed = details.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        return { summary: trimmed, items: [], rawFallback: trimmed };
      }
    } else {
      return { summary: trimmed, items: [] };
    }
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    const text = String(parsed);
    return { summary: text, items: [], rawFallback: text };
  }

  const record = parsed as Record<string, unknown>;
  const items: FormattedAuditDetailItem[] = [];
  let fileName: string | null = null;
  const summaryParts: string[] = [];

  for (const [key, value] of Object.entries(record)) {
    if (NOISE_KEYS.has(key)) continue;
    if (value === null || value === undefined || value === '') continue;

    // Hide zero-value counts
    if (typeof value === 'number' && value === 0 && !MONEY_KEYS.has(key)) {
      continue;
    }

    const label = getLabelForKey(action, key);
    const formatted = formatValue(key, value);

    if (FILE_NAME_KEYS.includes(key) && typeof value === 'string') {
      fileName = value;
      items.push({ label, value: formatted });
      continue;
    }

    items.push({ label, value: formatted });

    if (typeof value === 'number') {
      summaryParts.push(`${formatted} ${label.toLowerCase()}`);
    } else if (summaryParts.length < 2) {
      summaryParts.push(`${label}: ${formatted}`);
    }
  }

  if (items.length === 0) {
    return { summary: '-', items: [] };
  }

  let summary = summaryParts.slice(0, 2).join(', ');
  if (fileName) {
    summary = summary ? `${fileName}: ${summary}` : fileName;
  }

  return {
    summary: summary || items[0].value,
    items,
  };
}
