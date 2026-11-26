import { Timestamp } from 'firebase/firestore';

const BLOCKED_TERMS = [
  'kill yourself',
  'kys',
  'bomb threat',
  'shoot up',
  'doxx',
  'swatting',
];

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const PHONE_REGEX = /(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/;

export interface SafetyCheckResult {
  ok: boolean;
  reason?: string;
}

export function checkContentSafety(text: string): SafetyCheckResult {
  const lower = text.toLowerCase();
  for (const term of BLOCKED_TERMS) {
    if (lower.includes(term)) {
      return {
        ok: false,
        reason: 'Your message appears to contain harmful or abusive language that violates HUDDLE Community Guidelines.',
      };
    }
  }
  if (EMAIL_REGEX.test(text)) {
    return {
      ok: false,
      reason: 'Please remove email addresses before posting to protect student anonymity and prevent doxxing.',
    };
  }
  if (PHONE_REGEX.test(text)) {
    return {
      ok: false,
      reason: 'Please remove phone numbers before posting to protect privacy and safety.',
    };
  }
  return { ok: true };
}

export function normalizeHashtags(rawInput: string): string[] {
  const tokens = rawInput
    .split(/[\s,]+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => (t.startsWith('#') ? t : `#${t}`))
    .map((t) => t.replace(/[^#a-zA-Z0-9_]/g, ''))
    .filter((t) => t.length > 1 && t.length <= 40);

  return Array.from(new Set(tokens)).slice(0, 8);
}

export function formatTimeAgo(timestamp?: Timestamp | null): string {
  if (!timestamp) return 'just now';
  const date = timestamp.toDate();
  const diffSeconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSeconds < 60) return 'just now';
  const mins = Math.floor(diffSeconds / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatFullDate(timestamp?: Timestamp | null): string {
  if (!timestamp) return '';
  return timestamp.toDate().toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export async function compressImageToDataUrl(file: File, maxBytes = 360000): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (PNG, JPG, or WebP).');
  }

  const imageBitmap = await createImageBitmap(file);
  const maxWidth = 1200;
  const scale = imageBitmap.width > maxWidth ? maxWidth / imageBitmap.width : 1;
  const targetWidth = Math.round(imageBitmap.width * scale);
  const targetHeight = Math.round(imageBitmap.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize image processor.');
  }
  ctx.drawImage(imageBitmap, 0, 0, targetWidth, targetHeight);
  imageBitmap.close();

  let quality = 0.82;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  while (dataUrl.length > maxBytes && quality > 0.35) {
    quality -= 0.12;
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }

  if (dataUrl.length > 440000) {
    throw new Error('Image is still too large after compression. Please pick a smaller image.');
  }
  return dataUrl;
}
