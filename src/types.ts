import { Timestamp } from 'firebase/firestore';

export type CommunitySlug =
  | 'general-discussions'
  | 'hostel-life'
  | 'mess-food'
  | 'academics'
  | 'faculty-reviews'
  | 'placements-internships'
  | 'campus-facilities'
  | 'college-events'
  | 'student-life'
  | 'examination-discussions';

export interface CommunityDefinition {
  communityId: CommunitySlug;
  name: string;
  description: string;
  iconName:
    | 'MessageSquare'
    | 'Building2'
    | 'Utensils'
    | 'BookOpen'
    | 'GraduationCap'
    | 'Briefcase'
    | 'Landmark'
    | 'Calendar'
    | 'Coffee'
    | 'FileCheck2';
  suggestedHashtags: string[];
}

export interface AvatarOption {
  id: string;
  label: string;
  src: string;
}

export interface PublicUser {
  userId: string;
  anonymousUsername: string;
  avatar: string;
  bio: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface PrivateUser {
  userId: string;
  email: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Post {
  postId: string;
  userId: string;
  authorUsername: string;
  authorAvatar: string;
  communityId: CommunitySlug;
  title: string;
  description: string;
  imageUrl: string;
  hashtags: string[];
  upvotes: number;
  downvotes: number;
  commentCount: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Comment {
  commentId: string;
  postId: string;
  userId: string;
  authorUsername: string;
  authorAvatar: string;
  content: string;
  upvotes: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface Vote {
  voteId: string;
  postId: string;
  userId: string;
  voteType: 'up' | 'down';
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface CommentVote {
  voteId: string;
  commentId: string;
  userId: string;
  createdAt: Timestamp;
}

export interface SavedPost {
  savedId: string;
  userId: string;
  postId: string;
  savedAt: Timestamp;
}

export type ReportReason =
  | 'harassment'
  | 'pii_doxxing'
  | 'hate_speech'
  | 'spam'
  | 'misinformation'
  | 'other';

export interface Report {
  reportId: string;
  reporterId: string;
  targetType: 'post' | 'comment';
  targetId: string;
  postId: string;
  reason: ReportReason;
  details: string;
  status: 'pending';
  createdAt: Timestamp;
}

export type FeedSort = 'all' | 'popular' | 'recent';

export type AppRoute =
  | { name: 'home' }
  | { name: 'communities' }
  | { name: 'community'; communityId: CommunitySlug }
  | { name: 'post'; postId: string }
  | { name: 'create'; preselectedCommunity?: CommunitySlug }
  | { name: 'edit'; postId: string }
  | { name: 'saved' }
  | { name: 'profile' }
  | { name: 'settings' }
  | { name: 'guidelines' }
  | { name: 'auth' };
