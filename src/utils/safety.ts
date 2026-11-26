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

const TITLE_PREFIX = '(?:Dr|Prof|Professor|Mr|Mrs|Ms|Sir|Madam|Dean|HOD|Warden)\\.?';
const CAP_WORD = '[A-Z][a-zA-Z\'-]{1,}';

const NON_NAME_CAPITALIZED_WORDS = new Set([
  'The', 'This', 'That', 'These', 'Those', 'There', 'Here',
  'Someone', 'Somebody', 'Anyone', 'Anybody', 'Everyone', 'Everybody', 'Nobody',
  'Students', 'Student', 'Teachers', 'Teacher', 'Faculty', 'Professors', 'Professor',
  'Staff', 'Admin', 'Administration', 'Management', 'Hostel', 'Mess', 'Campus',
  'College', 'University', 'Department', 'Security', 'Police', 'Warden',
  'He', 'She', 'They', 'We', 'You', 'It', 'Many', 'Most', 'Some', 'Several',
  'People', 'Guys', 'Girls', 'Boys', 'Seniors', 'Juniors', 'Freshers',
  'Batchmates', 'Roommates', 'Classmates', 'Exams', 'Placements', 'Internships',
  'Today', 'Yesterday', 'Tomorrow', 'Monday', 'Tuesday', 'Wednesday', 'Thursday',
  'Friday', 'Saturday', 'Sunday', 'Last', 'Next', 'Even', 'When', 'While', 'After',
  'Before', 'Because', 'Although', 'However', 'Nobody', 'Nothing', 'Everything',
]);

const ACCUSATION_PHRASE_PATTERN =
  '(?:was\\s+caught|got\\s+caught|is\\s+cheating|are\\s+cheating|cheated\\s+(?:on|with|in)|is\\s+sleeping\\s+with|slept\\s+with|is\\s+a\\s+thief|is\\s+a\\s+fraud|is\\s+a\\s+scammer|is\\s+a\\s+predator|is\\s+a\\s+creep|is\\s+corrupt|is\\s+having\\s+an\\s+affair|had\\s+an\\s+affair|took\\s+(?:a\\s+)?bribe|takes\\s+bribes|accepts\\s+bribes|accepted\\s+(?:a\\s+)?bribe|bribed\\b|harassed\\b|sexually\\s+harassed|molested\\b|assaulted\\b|groped\\b|blackmailed\\b|extorted\\b|stole\\s+(?:money|funds|laptop|phone|papers|exam)|stealing\\s+(?:money|funds|laptop|phone|papers|exam))';

const TITLED_ACCUSATION_REGEX = new RegExp(
  `\\b${TITLE_PREFIX}\\s+${CAP_WORD}(?:\\s+${CAP_WORD}){0,2}[^.!?\\n]{0,45}\\b${ACCUSATION_PHRASE_PATTERN}`,
  'i'
);

const FULL_NAME_ACCUSATION_REGEX = new RegExp(
  `\\b(${CAP_WORD})\\s+(${CAP_WORD})[^.!?\\n]{0,40}\\b${ACCUSATION_PHRASE_PATTERN}`
);

const SINGLE_NAME_ACCUSATION_REGEX = new RegExp(
  `\\b(${CAP_WORD})[^.!?\\n]{0,30}\\b${ACCUSATION_PHRASE_PATTERN}`
);

/*
 * Accusation / Defamation Filter Test Sentences
 *
 * 5 ALLOWED sentences:
 * 1. "Dr Vivek is a decent teacher and explains algorithms clearly."
 * 2. "Prof. Nair gives tough midterms but grades fairly during evaluation."
 * 3. "Ms. Ananya helped our lab group debug the distributed systems project."
 * 4. "Rahul is sometimes late to morning tutorials, which slows down group work."
 * 5. "The hostel curfew rules feel overly strict compared to last semester."
 *
 * 5 BLOCKED sentences:
 * 1. "Dr Vivek took bribe from final-year students to pass their project."
 * 2. "Prof. Sharma was caught leaking the CS304 midterm paper."
 * 3. "Rahul Verma is sleeping with the lab TA for extra attendance."
 * 4. "Mr. Kapoor harassed junior students outside the North Block gate."
 * 5. "Ms Priya is a thief who stole club sponsorship funds."
 */

function containsNamedAccusation(text: string): boolean {
  if (TITLED_ACCUSATION_REGEX.test(text)) {
    return true;
  }

  const fullMatch = text.match(FULL_NAME_ACCUSATION_REGEX);
  if (fullMatch) {
    const firstWord = fullMatch[1];
    if (!NON_NAME_CAPITALIZED_WORDS.has(firstWord)) {
      return true;
    }
  }

  // Check sentence-by-sentence for single capitalized names followed by an accusation phrase
  const clauses = text.split(/[.!?\n]+/);
  for (const clause of clauses) {
    const trimmed = clause.trim();
    if (!trimmed) continue;
    const match = trimmed.match(SINGLE_NAME_ACCUSATION_REGEX);
    if (match) {
      const candidate = match[1];
      if (!NON_NAME_CAPITALIZED_WORDS.has(candidate)) {
        return true;
      }
    }
  }

  return false;
}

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
  if (containsNamedAccusation(text)) {
    return {
      ok: false,
      reason: 'Your post appears to make a serious accusation about a person. Please keep posts factual and respectful.',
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
