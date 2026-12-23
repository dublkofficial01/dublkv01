/** Public names describe the dubbing/version, not the video hosting provider. */
export const STREAM_CHANNELS = [
  'Hiru TV', 'Sirasa TV', 'ITN', 'Rupavahini', 'TV Derana', 'Swarnavahini', 'Sinhala Subtitles',
] as const;

export type StreamChannel = (typeof STREAM_CHANNELS)[number];
export interface NamedStream { name?: string | null; label?: string | null; }
const normalized = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');
const CHANNEL_ALIASES: Record<string, StreamChannel> = {
  hiru: 'Hiru TV', hirutv: 'Hiru TV', sirasa: 'Sirasa TV', sirasatv: 'Sirasa TV',
  itn: 'ITN', independenttelevisionnetwork: 'ITN',
  rupavahini: 'Rupavahini', rupawahini: 'Rupavahini', rupavahinitv: 'Rupavahini',
  rupawahinitv: 'Rupavahini', slrc: 'Rupavahini',
  derana: 'TV Derana', tvderana: 'TV Derana', deranatv: 'TV Derana',
  swarnavahini: 'Swarnavahini', swarnawahini: 'Swarnavahini',
  swarnavahinitv: 'Swarnavahini', swarnawahinitv: 'Swarnavahini',
  sinhalasubtitles: 'Sinhala Subtitles', sinhalasubtitled: 'Sinhala Subtitles', subtitled: 'Sinhala Subtitles',
};

export const SINHALA_SUBTITLE_LABEL = 'සිංහල උපසිරැසි';

export function canonicalChannel(value?: string | null): StreamChannel | undefined {
  if (typeof value !== 'string') return undefined;
  const compact = value.normalize('NFC').replace(/[\s\u200B-\u200D\uFEFF]/g, '');
  if (compact === 'සිංහලඋපසිරැසි' || compact === 'සිංහලඋපසිරැසිගන්වූ') return 'Sinhala Subtitles';
  return CHANNEL_ALIASES[normalized(value)];
}

/** Keep the stored key stable while localizing labels on all public/admin surfaces. */
export function channelDisplayName(channel: StreamChannel): string {
  return channel === 'Sinhala Subtitles' ? SINHALA_SUBTITLE_LABEL : channel;
}

export function isLegacyStreamName(value?: string | null): boolean {
  if (!value?.trim()) return true;
  if (canonicalChannel(value)) return false;
  const key = normalized(value);
  // A custom name written in Sinhala or another non-Latin script is not a legacy provider.
  if (!key) return false;
  return /^(vip|free)?(server|version|stream|link)\d*$/.test(key) ||
    /^(voe|voesx|abyss|abyssplayer|dood|doodstream|googledrive|gdrive|vidsrc|embedsu|2embed|autoembed|multiembed|vidlink)\d*$/.test(key);
}

/** User requested Sirasa TV as the temporary default for old VOE names.
 * Explicit channel/custom labels take precedence; never rewrite stored links.
 */
export function isVoeDefaultStream(stream: NamedStream): boolean {
  return [stream.name, stream.label].some(item => typeof item === 'string' && /^voe(?:sx)?\d*$/.test(normalized(item))) &&
    ![stream.name, stream.label].some(item => typeof item === 'string' && !isLegacyStreamName(item));
}

/** Admin uses the default as its selected option but only persists it on Save. */
export function editableStreamName(stream: NamedStream, fallback: string): string {
  for (const item of [stream.name, stream.label]) {
    if (typeof item === 'string' && !isLegacyStreamName(item)) return canonicalChannel(item) || item.trim();
  }
  return isVoeDefaultStream(stream) ? 'Sirasa TV' : stream.name || stream.label || fallback;
}

/** Public version label; the sole provider default above was explicitly requested. */
export function streamVersionLabel(stream: NamedStream, index: number): string {
  for (const item of [stream.name, stream.label]) {
    const channel = canonicalChannel(item);
    if (channel) return channelDisplayName(channel);
    if (typeof item === 'string' && !isLegacyStreamName(item)) return item.trim();
  }
  return isVoeDefaultStream(stream) ? 'Sirasa TV' : `Version ${index + 1}`;
}

type VersionTheme = { background: string; color: string; borderColor: string; boxShadow?: string };
const PALETTES: Record<StreamChannel, VersionTheme> = {
  'Sirasa TV': { background: '#D71935', color: '#FFFFFF', borderColor: '#F65968' },
  'Hiru TV': { background: 'linear-gradient(135deg,#FFE28B,#ECA918)', color: '#281900', borderColor: '#FFD665' },
  'ITN': { background: '#75411E', color: '#FFE34D', borderColor: '#E5BB45' },
  'Rupavahini': { background: '#7C163D', color: '#FFFFFF', borderColor: '#B86282' },
  'TV Derana': { background: '#96243B', color: '#FFFFFF', borderColor: '#D06071' },
  'Swarnavahini': { background: '#153C91', color: '#FFE278', borderColor: '#D8AE43' },
  'Sinhala Subtitles': { background: '#6443BD', color: '#FFFFFF', borderColor: '#A38BEA' },
};

export function streamVersionStyle(label: string, selected: boolean): VersionTheme {
  if (!selected) return { background: '#343842', color: '#E8E9ED', borderColor: '#555B66' };
  const channel = canonicalChannel(label);
  return {
    ...(channel ? PALETTES[channel] : { background: '#6545C7', color: '#FFFFFF', borderColor: '#B9A6FF' }),
    boxShadow: '0 0 0 1px rgba(255,255,255,.15), 0 6px 18px rgba(0,0,0,.28)',
  };
}

/** Supports both historical JSONB layouts without changing the database. */
export function unwrapStreams<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (value && typeof value === 'object' && 'servers' in value && Array.isArray(value.servers)) {
    return value.servers as T[];
  }
  return [];
}

export function containsUsableStream(stream: { enabled?: boolean; url?: string; embed_code?: string }): boolean {
  return stream.enabled !== false && Boolean(stream.url?.trim() || stream.embed_code?.trim());
}

/** Review hint only; no auto-renaming and no claim that a stream matches the description. */
export function suggestedChannels(description?: string | null): StreamChannel[] {
  if (!description) return [];
  const patterns: [StreamChannel, RegExp][] = [
    ['Sinhala Subtitles', /සිංහල\s*උපසිරැසි|\bsinhala\s+subtitl(?:es|ed)\b/i],
    ['Hiru TV', /\bhiru(?:\s*tv)?\b|හිරු/i],
    ['Sirasa TV', /\bsirasa(?:\s*tv)?\b|සිරස/i],
    ['ITN', /\bitn\b|ස්වාධීන\s*රූපවාහිනී/i],
    ['Rupavahini', /\b(?:rupavahini|rupawahini|slrc)\b|ජාතික\s*රූපවාහිනී/i],
    ['TV Derana', /\b(?:tv\s*)?derana(?:\s*tv)?\b|දෙරණ/i],
    ['Swarnavahini', /\b(?:swarnavahini|swarnawahini)\b|ස්වර්ණවාහිනී/i],
  ];
  return patterns.filter(([, test]) => test.test(description)).map(([channel]) => channel);
}
