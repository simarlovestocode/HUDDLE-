import { AvatarOption, CommunityDefinition, CommunitySlug } from '../types';

export const COMMUNITIES: CommunityDefinition[] = [
  {
    communityId: 'general-discussions',
    name: 'General Discussions',
    description: 'Open campus conversations, everyday advice, polls, and student perspectives across departments.',
    iconName: 'MessageSquare',
    suggestedHashtags: ['#CampusTalk', '#Advice', '#StudentOpinions', '#Question'],
  },
  {
    communityId: 'hostel-life',
    name: 'Hostel Life',
    description: 'Dorm experiences, roommate stories, hostel rules, late-night floors, and wing reviews.',
    iconName: 'Building2',
    suggestedHashtags: ['#Hostel', '#Roommates', '#HostelExperience', '#Curfew'],
  },
  {
    communityId: 'mess-food',
    name: 'Mess Food',
    description: 'Honest cafeteria ratings, weekly mess menus, night canteen finds, and nutrition feedback.',
    iconName: 'Utensils',
    suggestedHashtags: ['#MessFood', '#FoodReview', '#Cafeteria', '#NightCanteen'],
  },
  {
    communityId: 'academics',
    name: 'Academics',
    description: 'Course syllabi, electives, lab workloads, project tips, and academic planning.',
    iconName: 'BookOpen',
    suggestedHashtags: ['#Academics', '#Electives', '#Coursework', '#StudyTips'],
  },
  {
    communityId: 'faculty-reviews',
    name: 'Faculty Reviews',
    description: 'Constructive feedback on teaching clarity, grading fairness, office hours, and mentorship.',
    iconName: 'GraduationCap',
    suggestedHashtags: ['#Faculty', '#Teaching', '#Grading', '#CourseReview'],
  },
  {
    communityId: 'placements-internships',
    name: 'Placements & Internships',
    description: 'Placement drives, summer internship prep, resume reviews, OA patterns, and offer insights.',
    iconName: 'Briefcase',
    suggestedHashtags: ['#Placements', '#Internships', '#Interviews', '#CareerPrep'],
  },
  {
    communityId: 'campus-facilities',
    name: 'Campus Facilities',
    description: 'Library hours, Wi-Fi reliability, sports complexes, labs, health center, and shuttle routes.',
    iconName: 'Landmark',
    suggestedHashtags: ['#CampusFacilities', '#Library', '#CampusWiFi', '#Infrastructure'],
  },
  {
    communityId: 'college-events',
    name: 'College Events',
    description: 'Cultural fests, hackathons, club orientations, guest lectures, and inter-college tournaments.',
    iconName: 'Calendar',
    suggestedHashtags: ['#CollegeEvents', '#Fest', '#Hackathon', '#StudentClubs'],
  },
  {
    communityId: 'student-life',
    name: 'Student Life',
    description: 'Clubs, campus culture, balancing wellness, making friends, and weekend hangouts.',
    iconName: 'Coffee',
    suggestedHashtags: ['#StudentLife', '#CampusCulture', '#MentalHealth', '#CollegeDays'],
  },
  {
    communityId: 'examination-discussions',
    name: 'Examination Discussions',
    description: 'Midterm and final prep, question paper trends, backlog strategies, and evaluation updates.',
    iconName: 'FileCheck2',
    suggestedHashtags: ['#Exams', '#Midterms', '#Finals', '#ExamPrep'],
  },
];

export const COMMUNITY_MAP: Record<CommunitySlug, CommunityDefinition> = COMMUNITIES.reduce(
  (acc, item) => {
    acc[item.communityId] = item;
    return acc;
  },
  {} as Record<CommunitySlug, CommunityDefinition>
);

export const AVATAR_OPTIONS: AvatarOption[] = [
  {
    id: 'owl',
    label: 'Scholarly Owl',
    src: '/src/assets/images/avatar_owl_student_1795700560297.jpg',
  },
  {
    id: 'fox',
    label: 'Campus Fox',
    src: '/src/assets/images/avatar_fox_student_1795700559965.jpg',
  },
  {
    id: 'panda',
    label: 'Headphone Panda',
    src: '/src/assets/images/avatar_panda_student_1795700560800.jpg',
  },
  {
    id: 'cat',
    label: 'Night-Owl Cat',
    src: '/src/assets/images/avatar_cat_student_1795700560790.jpg',
  },
  {
    id: 'bear',
    label: 'Hoodie Bear',
    src: '/src/assets/images/avatar_bear_student_1795700562555.jpg',
  },
  {
    id: 'rabbit',
    label: 'Study Rabbit',
    src: '/src/assets/images/avatar_rabbit_student_1795700562196.jpg',
  },
];

export function getAvatarSrc(avatarIdOrPath: string): string {
  const found = AVATAR_OPTIONS.find(
    (a) => a.id === avatarIdOrPath || a.src === avatarIdOrPath
  );
  return found ? found.src : AVATAR_OPTIONS[0].src;
}

const HANDLE_ANIMALS = ['Owl', 'Fox', 'Panda', 'Cat', 'Bear', 'Rabbit', 'Falcon', 'Otter', 'Lynx', 'Badger'];

export function generateAnonymousIdentity(seed?: string): {
  anonymousUsername: string;
  avatar: string;
} {
  let hash = 0;
  const source = seed || `${Date.now()}-${Math.random()}`;
  for (let i = 0; i < source.length; i++) {
    hash = (hash * 31 + source.charCodeAt(i)) >>> 0;
  }
  const num = 1000 + (hash % 9000);
  const animal = HANDLE_ANIMALS[hash % HANDLE_ANIMALS.length];
  const avatarOption = AVATAR_OPTIONS[hash % AVATAR_OPTIONS.length];
  return {
    anonymousUsername: `Huddle${animal}_${num}`,
    avatar: avatarOption.id,
  };
}
