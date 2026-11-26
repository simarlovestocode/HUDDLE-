import React from 'react';
import {
  ArrowBigDown,
  ArrowBigUp,
  Bookmark,
  Flag,
  MessageSquare,
  Pencil,
  Share2,
  Trash2,
} from 'lucide-react';
import { COMMUNITY_MAP, getAvatarSrc } from '../data/communities';
import { CommunitySlug, Post } from '../types';
import { formatTimeAgo } from '../utils/safety';
import { CommunityIcon } from './CommunityIcon';

interface PostCardProps {
  post: Post;
  userVote: 'up' | 'down' | null;
  isSaved: boolean;
  isOwner: boolean;
  compact?: boolean;
  onOpenPost: (postId: string) => void;
  onOpenCommunity: (communityId: CommunitySlug) => void;
  onSelectHashtag: (tag: string) => void;
  onVote: (post: Post, voteType: 'up' | 'down') => void;
  onToggleSave: (post: Post) => void;
  onShare: (post: Post) => void;
  onReport: (post: Post) => void;
  onEdit?: (post: Post) => void;
  onDelete?: (post: Post) => void;
}

export const PostCard: React.FC<PostCardProps> = ({
  post,
  userVote,
  isSaved,
  isOwner,
  compact = true,
  onOpenPost,
  onOpenCommunity,
  onSelectHashtag,
  onVote,
  onToggleSave,
  onShare,
  onReport,
  onEdit,
  onDelete,
}) => {
  const community = COMMUNITY_MAP[post.communityId];
  const score = post.upvotes - post.downvotes;

  return (
    <article className="bg-[#1E1E21] border border-[#303035] hover:border-[#42424A] rounded-xl p-4 sm:p-5 transition-colors">
      {/* Unboxed Metadata Header */}
      <div className="flex items-center justify-between gap-3 mb-2.5">
        <div className="flex items-center gap-2.5 min-w-0 text-xs text-[#A1A1AA]">
          <img
            src={getAvatarSrc(post.authorAvatar)}
            alt={post.authorUsername}
            referrerPolicy="no-referrer"
            className="w-7 h-7 rounded-full object-cover bg-[#171719] border border-[#303035] shrink-0"
          />
          <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 min-w-0">
            {community && (
              <button
                type="button"
                onClick={() => onOpenCommunity(community.communityId)}
                className="inline-flex items-center gap-1 font-semibold text-[#F5F5F5] hover:text-[#FF5722] transition-colors whitespace-nowrap"
              >
                <CommunityIcon iconName={community.iconName} className="w-3.5 h-3.5 text-[#FF5722]" />
                <span>{community.name}</span>
              </button>
            )}
            <span aria-hidden="true">·</span>
            <span className="truncate font-medium text-[#A1A1AA]">{post.authorUsername}</span>
            <span aria-hidden="true">·</span>
            <time className="font-mono tabular-nums whitespace-nowrap">
              {formatTimeAgo(post.createdAt)}
            </time>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {isOwner && onEdit && (
            <button
              type="button"
              onClick={() => onEdit(post)}
              className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-[#F5F5F5] hover:bg-[#171719] transition-colors"
              title="Edit post"
              aria-label="Edit post"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          )}
          {isOwner && onDelete && (
            <button
              type="button"
              onClick={() => onDelete(post)}
              className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-red-400 hover:bg-[#171719] transition-colors"
              title="Delete post"
              aria-label="Delete post"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onReport(post)}
            className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-[#FF5722] hover:bg-[#171719] transition-colors"
            title="Report post"
            aria-label="Report post"
          >
            <Flag className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Post Title & Body */}
      <div
        onClick={() => compact && onOpenPost(post.postId)}
        className={compact ? 'cursor-pointer group' : ''}
      >
        <h3 className="text-[17px] sm:text-lg font-bold text-[#F5F5F5] group-hover:text-[#FF5722] transition-colors leading-snug mb-2">
          {post.title}
        </h3>
        <p
          className={`text-sm text-[#A1A1AA] leading-relaxed whitespace-pre-line ${
            compact ? 'line-clamp-3' : ''
          }`}
        >
          {post.description}
        </p>

        {post.imageUrl && (
          <div className="mt-3 rounded-lg overflow-hidden border border-[#303035] bg-[#171719]">
            <img
              src={post.imageUrl}
              alt={post.title}
              referrerPolicy="no-referrer"
              className={`w-full object-cover ${compact ? 'max-h-80' : 'max-h-[520px]'}`}
            />
          </div>
        )}
      </div>

      {/* Clean Unboxed Hashtags */}
      {post.hashtags && post.hashtags.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-3 text-xs">
          {post.hashtags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onSelectHashtag(tag)}
              className="text-[#A1A1AA] hover:text-[#FF5722] font-medium transition-colors"
            >
              {tag.startsWith('#') ? tag : `#${tag}`}
            </button>
          ))}
        </div>
      )}

      {/* Action Footer */}
      <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-[#303035]">
        <div className="flex items-center gap-1 sm:gap-2">
          {/* Upvote / Downvote Control */}
          <div className="inline-flex items-center rounded-lg bg-[#171719] border border-[#303035]">
            <button
              type="button"
              onClick={() => onVote(post, 'up')}
              aria-label={`Upvote (${post.upvotes})`}
              aria-pressed={userVote === 'up'}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-l-lg text-xs font-mono tabular-nums transition-colors ${
                userVote === 'up'
                  ? 'text-[#FF5722] bg-[#FF5722]/15 font-semibold'
                  : 'text-[#A1A1AA] hover:text-[#F5F5F5]'
              }`}
            >
              <ArrowBigUp className={`w-4 h-4 ${userVote === 'up' ? 'fill-[#FF5722]' : ''}`} />
              <span>{post.upvotes}</span>
            </button>
            <span className="px-2 text-xs font-mono tabular-nums text-[#F5F5F5] border-x border-[#303035]">
              {score >= 0 ? `+${score}` : score}
            </span>
            <button
              type="button"
              onClick={() => onVote(post, 'down')}
              aria-label={`Downvote (${post.downvotes})`}
              aria-pressed={userVote === 'down'}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-r-lg text-xs font-mono tabular-nums transition-colors ${
                userVote === 'down'
                  ? 'text-blue-400 bg-blue-500/15 font-semibold'
                  : 'text-[#A1A1AA] hover:text-[#F5F5F5]'
              }`}
            >
              <ArrowBigDown className={`w-4 h-4 ${userVote === 'down' ? 'fill-blue-400' : ''}`} />
              <span>{post.downvotes}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => onOpenPost(post.postId)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#171719] border border-[#303035] text-xs font-medium text-[#A1A1AA] hover:text-[#F5F5F5] hover:border-[#4A4A52] transition-colors whitespace-nowrap"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span className="font-mono tabular-nums">{post.commentCount}</span>
            <span className="hidden sm:inline">Comments</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onToggleSave(post)}
            aria-pressed={isSaved}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
              isSaved
                ? 'border-[#FF5722]/60 bg-[#FF5722]/15 text-[#FF5722]'
                : 'border-[#303035] bg-[#171719] text-[#A1A1AA] hover:text-[#F5F5F5]'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#FF5722]' : ''}`} />
            <span className="hidden sm:inline">{isSaved ? 'Saved' : 'Save'}</span>
          </button>
          <button
            type="button"
            onClick={() => onShare(post)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#303035] bg-[#171719] text-xs font-medium text-[#A1A1AA] hover:text-[#F5F5F5] transition-colors whitespace-nowrap"
            aria-label="Share post link"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Share</span>
          </button>
        </div>
      </div>
    </article>
  );
};
