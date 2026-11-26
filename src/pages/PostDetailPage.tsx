import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUp,
  Check,
  Flag,
  Pencil,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { getAvatarSrc } from '../data/communities';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import {
  createComment,
  deleteComment,
  toggleCommentVote,
  updateComment,
} from '../services/huddleService';
import { AppRoute, Comment, CommentVote, Post } from '../types';
import { checkContentSafety, formatFullDate, formatTimeAgo } from '../utils/safety';
import { ConfirmModal } from '../components/ConfirmModal';
import { PostCard } from '../components/PostCard';

interface PostDetailPageProps {
  postId: string;
  onNavigate: (route: AppRoute) => void;
  onSelectHashtag: (tag: string) => void;
  onVote: (post: Post, voteType: 'up' | 'down') => void;
  onToggleSave: (post: Post) => void;
  onShare: (post: Post) => void;
  onReportPost: (post: Post) => void;
  onReportComment: (comment: Comment) => void;
  onRequestDeletePost: (post: Post) => void;
  onToast: (msg: string) => void;
}

export const PostDetailPage: React.FC<PostDetailPageProps> = ({
  postId,
  onNavigate,
  onSelectHashtag,
  onVote,
  onToggleSave,
  onShare,
  onReportPost,
  onReportComment,
  onRequestDeletePost,
  onToast,
}) => {
  const { user, publicProfile, authReady } = useAuth();
  const { posts, userVotes, savedPostIds } = useData();
  const [singlePost, setSinglePost] = useState<Post | null>(null);
  const [postLoading, setPostLoading] = useState(true);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [votedCommentIds, setVotedCommentIds] = useState<Set<string>>(new Set());

  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);

  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState('');
  const [commentToDelete, setCommentToDelete] = useState<Comment | null>(null);
  const [deletingComment, setDeletingComment] = useState(false);

  const cachedPost = posts.find((p) => p.postId === postId) || null;
  const activePost = cachedPost || singlePost;

  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'posts', postId),
      (snap) => {
        setSinglePost(snap.exists() ? (snap.data() as Post) : null);
        setPostLoading(false);
      },
      (err) => {
        setPostLoading(false);
        handleFirestoreError(err, OperationType.GET, `posts/${postId}`);
      }
    );
    return () => unsub();
  }, [postId]);

  useEffect(() => {
    const q = query(collection(db, 'comments'), where('postId', '==', postId));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Comment);
        list.sort((a, b) => (a.createdAt?.toMillis() ?? 0) - (b.createdAt?.toMillis() ?? 0));
        setComments(list);
        setCommentsLoading(false);
      },
      (err) => {
        setCommentsLoading(false);
        handleFirestoreError(err, OperationType.LIST, 'comments');
      }
    );
    return () => unsub();
  }, [postId]);

  useEffect(() => {
    if (!authReady || !user) {
      setVotedCommentIds(new Set());
      return;
    }
    const q = query(collection(db, 'comment_votes'), where('userId', '==', user.uid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const ids = new Set<string>();
        snap.docs.forEach((d) => {
          const item = d.data() as CommentVote;
          ids.add(item.commentId);
        });
        setVotedCommentIds(ids);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'comment_votes')
    );
    return () => unsub();
  }, [authReady, user]);

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !publicProfile) {
      onNavigate({ name: 'auth' });
      return;
    }
    const trimmed = newComment.trim();
    if (!trimmed) {
      setCommentError('Please enter a comment before submitting.');
      return;
    }
    const safety = checkContentSafety(trimmed);
    if (!safety.ok) {
      setCommentError(safety.reason || 'Content violates guidelines.');
      return;
    }
    setCommentError(null);
    setSubmitting(true);
    try {
      await createComment({
        postId,
        userId: user.uid,
        authorUsername: publicProfile.anonymousUsername,
        authorAvatar: publicProfile.avatar,
        content: trimmed,
      });
      setNewComment('');
      onToast('Anonymous comment added.');
    } catch {
      setCommentError('Unable to publish comment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (commentId: string) => {
    const trimmed = editingContent.trim();
    if (!trimmed) return;
    const safety = checkContentSafety(trimmed);
    if (!safety.ok) {
      onToast(safety.reason || 'Content violates safety guidelines.');
      return;
    }
    try {
      await updateComment(commentId, trimmed);
      setEditingCommentId(null);
      setEditingContent('');
      onToast('Comment updated.');
    } catch {
      onToast('Failed to update comment.');
    }
  };

  const handleConfirmDeleteComment = async () => {
    if (!commentToDelete) return;
    setDeletingComment(true);
    try {
      await deleteComment(commentToDelete.commentId, commentToDelete.postId);
      setCommentToDelete(null);
      onToast('Comment deleted.');
    } catch {
      onToast('Could not delete comment.');
    } finally {
      setDeletingComment(false);
    }
  };

  const handleVoteComment = async (comment: Comment) => {
    if (!user) {
      onToast('Sign in to upvote comments.');
      onNavigate({ name: 'auth' });
      return;
    }
    const isVoted = votedCommentIds.has(comment.commentId);
    await toggleCommentVote({
      commentId: comment.commentId,
      userId: user.uid,
      isVoted,
    });
  };

  if (postLoading && !activePost) {
    return (
      <div className="bg-[#1E1E21] border border-[#303035] rounded-xl p-6 animate-pulse space-y-4">
        <div className="h-4 w-32 bg-[#303035] rounded" />
        <div className="h-6 w-3/4 bg-[#303035] rounded" />
        <div className="h-24 w-full bg-[#303035] rounded" />
      </div>
    );
  }

  if (!activePost) {
    return (
      <div className="bg-[#1E1E21] border border-[#303035] rounded-xl p-8 text-center space-y-3">
        <h1 className="text-lg font-bold text-[#F5F5F5]">Discussion not found</h1>
        <p className="text-sm text-[#A1A1AA]">
          This post may have been deleted by its author.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'home' })}
          className="px-4 py-2 rounded-lg bg-[#FF5722] text-white text-sm font-semibold"
        >
          Back to Home Feed
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => onNavigate({ name: 'home' })}
        className="inline-flex items-center gap-2 text-xs font-medium text-[#A1A1AA] hover:text-[#F5F5F5] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Discussions</span>
      </button>

      <PostCard
        post={activePost}
        userVote={userVotes[activePost.postId] || null}
        isSaved={savedPostIds.has(activePost.postId)}
        isOwner={Boolean(user && user.uid === activePost.userId)}
        compact={false}
        onOpenPost={() => {}}
        onOpenCommunity={(cid) => onNavigate({ name: 'community', communityId: cid })}
        onSelectHashtag={onSelectHashtag}
        onVote={onVote}
        onToggleSave={onToggleSave}
        onShare={onShare}
        onReport={onReportPost}
        onEdit={(p) => onNavigate({ name: 'edit', postId: p.postId })}
        onDelete={onRequestDeletePost}
      />

      {/* Comment Composer */}
      <section className="bg-[#171719] border border-[#303035] rounded-xl p-4 sm:p-5">
        {user && publicProfile ? (
          <form onSubmit={handleAddComment} className="space-y-3">
            <div className="flex items-center gap-2 text-xs text-[#A1A1AA]">
              <img
                src={getAvatarSrc(publicProfile.avatar)}
                alt={publicProfile.anonymousUsername}
                referrerPolicy="no-referrer"
                className="w-6 h-6 rounded-full object-cover border border-[#303035]"
              />
              <span>
                Commenting anonymously as{' '}
                <strong className="text-[#F5F5F5]">{publicProfile.anonymousUsername}</strong>
              </span>
            </div>
            <textarea
              rows={3}
              maxLength={2000}
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Share your perspective respectfully without revealing personal details..."
              className="w-full rounded-lg border border-[#303035] bg-[#1E1E21] px-3.5 py-2.5 text-sm text-[#F5F5F5] placeholder:text-[#A1A1AA]/60 focus:border-[#FF5722] focus:outline-none"
            />
            {commentError && <p className="text-xs text-red-400">{commentError}</p>}
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-mono tabular-nums text-[#A1A1AA]">
                {newComment.length}/2000
              </span>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#FF5722] hover:bg-[#FF6D3F] text-white text-xs font-semibold transition-colors disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'Posting...' : 'Post Comment'}</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-[#A1A1AA]">
              Sign in with your account to join the discussion anonymously.
            </p>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'auth' })}
              className="px-4 py-2 rounded-lg bg-[#FF5722] hover:bg-[#FF6D3F] text-white text-xs font-semibold transition-colors shrink-0 self-start"
            >
              Sign In to Comment
            </button>
          </div>
        )}
      </section>

      {/* Comments Thread */}
      <section className="bg-[#1E1E21] border border-[#303035] rounded-xl p-4 sm:p-5 space-y-4">
        <h2 className="text-sm font-bold text-[#F5F5F5]">
          Comments{' '}
          <span className="font-mono tabular-nums text-[#A1A1AA]">({comments.length})</span>
        </h2>

        {commentsLoading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div key={i} className="h-16 rounded-lg bg-[#171719] animate-pulse" />
            ))}
          </div>
        ) : comments.length === 0 ? (
          <p className="text-sm text-[#A1A1AA] py-4 text-center">
            No comments yet. Start the conversation above.
          </p>
        ) : (
          <div className="divide-y divide-[#303035]">
            {comments.map((comment) => {
              const isCommentOwner = Boolean(user && user.uid === comment.userId);
              const isVoted = votedCommentIds.has(comment.commentId);
              const isEditing = editingCommentId === comment.commentId;

              return (
                <div key={comment.commentId} className="py-4 first:pt-0 last:pb-0 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-[#A1A1AA] min-w-0">
                      <img
                        src={getAvatarSrc(comment.authorAvatar)}
                        alt={comment.authorUsername}
                        referrerPolicy="no-referrer"
                        className="w-6 h-6 rounded-full object-cover border border-[#303035] shrink-0"
                      />
                      <span className="font-semibold text-[#F5F5F5] truncate">
                        {comment.authorUsername}
                      </span>
                      <span aria-hidden="true">·</span>
                      <time
                        title={formatFullDate(comment.createdAt)}
                        className="font-mono tabular-nums whitespace-nowrap"
                      >
                        {formatTimeAgo(comment.createdAt)}
                      </time>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {isCommentOwner && !isEditing && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCommentId(comment.commentId);
                              setEditingContent(comment.content);
                            }}
                            className="p-1 text-[#A1A1AA] hover:text-[#F5F5F5] rounded"
                            aria-label="Edit comment"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setCommentToDelete(comment)}
                            className="p-1 text-[#A1A1AA] hover:text-red-400 rounded"
                            aria-label="Delete comment"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => onReportComment(comment)}
                        className="p-1 text-[#A1A1AA] hover:text-[#FF5722] rounded"
                        aria-label="Report comment"
                      >
                        <Flag className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="space-y-2 pt-1">
                      <textarea
                        rows={2}
                        maxLength={2000}
                        value={editingContent}
                        onChange={(e) => setEditingContent(e.target.value)}
                        className="w-full rounded-lg border border-[#303035] bg-[#171719] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#FF5722] focus:outline-none"
                      />
                      <div className="flex items-center gap-2 justify-end">
                        <button
                          type="button"
                          onClick={() => setEditingCommentId(null)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#303035] text-xs text-[#A1A1AA] hover:text-[#F5F5F5]"
                        >
                          <X className="w-3 h-3" /> Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleSaveEdit(comment.commentId)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#FF5722] text-xs font-semibold text-white"
                        >
                          <Check className="w-3 h-3" /> Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-[#F5F5F5]/90 leading-relaxed whitespace-pre-line pl-8">
                      {comment.content}
                    </p>
                  )}

                  <div className="pl-8 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleVoteComment(comment)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-xs font-mono tabular-nums transition-colors ${
                        isVoted
                          ? 'border-[#FF5722]/60 bg-[#FF5722]/15 text-[#FF5722]'
                          : 'border-[#303035] bg-[#171719] text-[#A1A1AA] hover:text-[#F5F5F5]'
                      }`}
                    >
                      <ArrowUp className="w-3 h-3" />
                      <span>{comment.upvotes}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmModal
        open={Boolean(commentToDelete)}
        title="Delete Comment"
        description="Are you sure you want to permanently delete this comment? This action cannot be undone."
        confirmLabel="Delete Comment"
        loading={deletingComment}
        onConfirm={handleConfirmDeleteComment}
        onCancel={() => setCommentToDelete(null)}
      />
    </div>
  );
};
