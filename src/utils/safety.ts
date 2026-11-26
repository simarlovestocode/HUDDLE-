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
  'Batchmates', 'Roommates', 'Classmates', 'Exams', 'Exam', 'Placements', 'Placement',
  'Internships', 'Internship', 'Attendance', 'Backlog', 'Backlogs', 'Cgpa', 'CGPA',
  'Gpa', 'GPA', 'Grades', 'Grading', 'Rules', 'Rule', 'Lectures', 'Lecture',
  'Classes', 'Class', 'Courses', 'Course', 'Labs', 'Lab', 'Midterms', 'Finals',
  'Results', 'Result', 'Sem', 'Semester', 'Section', 'Sec', 'Branch', 'Room', 'Roll',
  'Library', 'Cafeteria', 'Canteen', 'Syllabus', 'Assignments', 'Assignment',
  'Overall', 'General', 'Academic', 'Academics', 'Morning', 'Evening', 'Night',
  'Today', 'Yesterday', 'Tomorrow', 'Monday', 'Tuesday', 'Wednesday', 'Thursday',
  'Friday', 'Saturday', 'Sunday', 'Last', 'Next', 'Even', 'When', 'While', 'After',
  'Before', 'Because', 'Although', 'However', 'Nothing', 'Everything',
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

const NAMED_PERSON_REGEX =
  /\b(?:(?:a|an|that|this|some)\s+)?(?:girl|boy|guy|dude|person|student|classmate|batchmate|roommate|senior|junior|fresher)\s+named\s+[a-zA-Z][a-zA-Z'-]{1,}/i;

const GENERIC_NAMED_PREFIX_EXCLUSIONS =
  '(?:course|subject|club|society|event|fest|app|platform|project|team|company|book|algorithm|hall|block|hostel|mess|canteen|building|room|cafeteria|library|lab|software|tool)';

const STANDALONE_NAMED_REGEX = new RegExp(
  `(?<!\\b${GENERIC_NAMED_PREFIX_EXCLUSIONS}\\s+)\\bnamed\\s+[a-zA-Z][a-zA-Z'-]{1,}`,
  'i'
);

const IDENTIFYING_DETAIL_REGEX =
  /\b(?:sec(?:tion)?\s*[-:]?\s*[a-zA-Z0-9]{1,3}|sem(?:ester)?\s*[-:]?\s*(?:[1-9]|10|i{1,3}|iv|vi{0,3}|ix|x)|[1-8](?:st|nd|rd|th)\s+sem(?:ester)?|roll\s*(?:no\.?|number|#)?\s*[-:]?\s*[a-zA-Z0-9/-]{2,}|(?:hostel\s+)?room\s*(?:no\.?|number|#)?\s*[-:]?\s*[a-zA-Z]?\d{2,4}[a-zA-Z]?|(?:from|in)\s+(?:cse|ece|eee|mech|mechanical|civil|it|ai|aiml|ds|biotech|chemical|aerospace|bba|mba|bca|mca|btech|mtech)\b)/i;

const PERSONAL_GOSSIP_REGEX =
  /\b(?:cgpa|gpa|backlogs?|attendance|failing|failed|flunked|detained|parents|family|father|mother|relationship|affair|dating|dated|girlfriend|boyfriend|breakup|broke\s+up|hooked\s+up|hookup|rusticated)\b/i;

const THIRD_PERSON_PRONOUN_OR_ROLE_REGEX =
  /\b(?:he|she|him|her|his|hers|they|them|their|theirs|someone|somebody|(?:a|an|this|that|the)\s+(?:girl|boy|guy|dude|student|roommate|senior|junior|fresher|classmate|batchmate))\b/i;

const FACULTY_REFERENCE_REGEX = new RegExp(`\\b${TITLE_PREFIX}\\s+${CAP_WORD}`, 'i');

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
 *
 * Student Personal-Detail & Gossip Filter Test Sentences
 *
 * 5 ALLOWED sentences:
 * 1. "Attendance rules are too strict this semester for lab courses."
 * 2. "Dr Vivek is a decent teacher and his sem 5 lectures are well structured."
 * 3. "Hostel room 214 has a broken ceiling fan that needs maintenance."
 * 4. "My CGPA dropped after midterms because the grading curve was harsh."
 * 5. "Anyone know when section G gets its timetable for the new semester?"
 *
 * 5 BLOCKED sentences:
 * 1. "A girl named priya in our batch keeps getting special exemptions."
 * 2. "That guy from section G in sem 5 barely comes to morning classes."
 * 3. "She stays in room 214 and her roll number is 22CS104."
 * 4. "He has 4 backlogs and his attendance is below 50 percent."
 * 5. "Rohan is dating someone from CSE and hiding it from his parents."
 */

function clauseHasStudentReference(clause: string): boolean {
  const hasExplicitStudentRole = /\b(?:a|an|this|that|the)\s+(?:girl|boy|guy|dude|student|roommate|senior|junior|fresher|classmate|batchmate)\b/i.test(
    clause
  );
  if (FACULTY_REFERENCE_REGEX.test(clause) && !hasExplicitStudentRole) {
    return false;
  }
  if (THIRD_PERSON_PRONOUN_OR_ROLE_REGEX.test(clause)) {
    return true;
  }
  const capMatches = clause.match(/\b[A-Z][a-zA-Z'-]{2,}\b/g);
  if (!capMatches) return false;
  return capMatches.some((word) => !NON_NAME_CAPITALIZED_WORDS.has(word));
}

function containsStudentPersonalGossip(text: string): boolean {
  if (NAMED_PERSON_REGEX.test(text) || STANDALONE_NAMED_REGEX.test(text)) {
    return true;
  }

  const clauses = text.split(/[.!?\n]+/);
  for (const rawClause of clauses) {
    const clause = rawClause.trim();
    if (!clause) continue;

    const hasStudentRef = clauseHasStudentReference(clause);
    if (!hasStudentRef) continue;

    if (IDENTIFYING_DETAIL_REGEX.test(clause) || PERSONAL_GOSSIP_REGEX.test(clause)) {
      return true;
    }
  }

  return false;
}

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
  if (containsStudentPersonalGossip(text)) {
    return {
      ok: false,
      reason: "Posts that identify or discuss a specific student's personal details are not allowed on HUDDLE.",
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
