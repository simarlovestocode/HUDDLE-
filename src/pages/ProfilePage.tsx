import React, { useEffect, useState } from 'react';
import { Bookmark, MessageSquare, Pencil, Settings, Shield, Trash2 } from 'lucide-react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { COMMUNITY_MAP, getAvatarSrc } from '../data/communities';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { deleteComment } from '../services/huddleService';
import { AppRoute, Comment, Post } from '../types';
import { formatTimeAgo } from '../utils/safety';
import { ConfirmModal } from '../components/ConfirmModal';
import { PostCard } from '../components/PostCard';

interface ProfilePageProps {
  onNavigate: (route: AppRoute) => void;
  onSelectHashtag: (tag: string) => void;
  onVote: (post: Post, voteType: 'up' | 'down') => void;
  onToggleSave: (post: Post) => void;
  onShare: (post: Post) => void;
  onReport: (post: Post) => void;
  onRequestDeletePost: (post: Post) => void;
  onToast: (msg: string) => void;
}

type ProfileTab = 'posts' | 'comments' | 'saved';

export const ProfilePage: React.FC<ProfilePageProps> = ({
  onNavigate,
  onSelectHashtag,
  onVote,
  onToggleSave,
  onShare,
  onReport,
  onRequestDeletePost,
  onToast,
}) => {
  const { user, publicProfile, privateProfile, saveProfileUpdates } = useAuth();
  const { posts, userVotes, savedPostIds } = useData();

  const [tab, setTab] = useState<ProfileTab>('posts');
  const [myComments, setMyComments] = useState<Comment[]>([]);
  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState('');
  const [savingBio, setSavingBio] = useState(false);
  const [commentToDelete, setCommentToDelete] = useState<Comment | null>(null);
  const [deletingComment, setDeletingComment] = useState(false);

  useEffect(() => {
    if (!user) {
      setMyComments([]);
      return;
    }
    const q = query(collection(db, 'comments'), where('userId', '==', user.uid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Comment);
        list.sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));
        setMyComments(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'comments')
    );
    return () => unsub();
  }, [user]);

  if (!user || !publicProfile) {
    return (
      <div className="bg-[#1E1E21] border border-[#303035] rounded-xl p-8 text-center space-y-4">
        <h1 className="text-xl font-bold text-[#F5F5F5]">My Anonymous Profile</h1>
        <p className="text-sm text-[#A1A1AA] max-w-md mx-auto">
          Sign in to access your anonymous student identity, published posts, comments, and saved threads.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'auth' })}
          className="px-5 py-2.5 rounded-lg bg-[#FF5722] hover:bg-[#FF6D3F] text-white text-sm font-semibold transition-colors"
        >
          Sign In / Register
        </button>
      </div>
    );
  }

  const myPosts = posts.filter((p) => p.userId === user.uid);
  const savedPosts = posts.filter((p) => savedPostIds.has(p.postId));

  const handleSaveBio = async () => {
    setSavingBio(true);
    try {
      await saveProfileUpdates({
        anonymousUsername: publicProfile.anonymousUsername,
        avatar: publicProfile.avatar,
        bio: bioDraft,
      });
      setEditingBio(false);
      onToast('Bio updated.');
    } catch {
      onToast('Could not update bio.');
    } finally {
      setSavingBio(false);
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

  return (
    <div className="space-y-5">
      {/* Anonymous Profile Header Card */}
      <section className="bg-[#1E1E21] border border-[#303035] rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src={getAvatarSrc(publicProfile.avatar)}
              alt={publicProfile.anonymousUsername}
              referrerPolicy="no-referrer"
              className="w-16 h-16 rounded-full object-cover border border-[#303035] bg-[#171719] shrink-0"
            />
            <div>
              <h1 className="text-xl font-bold text-[#F5F5F5]">
                {publicProfile.anonymousUsername}
              </h1>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#A1A1AA] mt-1">
                <span>Joined {formatTimeAgo(publicProfile.createdAt)}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{myPosts.length} posts</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{myComments.length} comments</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate({ name: 'settings' })}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#303035] bg-[#171719] hover:border-[#FF5722] text-xs font-semibold text-[#F5F5F5] transition-colors self-start sm:self-center"
          >
            <Settings className="w-3.5 h-3.5 text-[#FF5722]" />
            <span>Edit Identity & Settings</span>
          </button>
        </div>

        {/* Bio */}
        <div className="pt-2 border-t border-[#303035]">
          {editingBio ? (
            <div className="space-y-2">
              <textarea
                rows={2}
                maxLength={300}
                value={bioDraft}
                onChange={(e) => setBioDraft(e.target.value)}
                className="w-full rounded-lg border border-[#303035] bg-[#171719] px-3 py-2 text-sm text-[#F5F5F5] focus:border-[#FF5722] focus:outline-none"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingBio(false)}
                  className="px-3 py-1.5 rounded-lg border border-[#303035] text-xs text-[#A1A1AA]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveBio}
                  disabled={savingBio}
                  className="px-3 py-1.5 rounded-lg bg-[#FF5722] text-xs font-semibold text-white"
                >
                  {savingBio ? 'Saving...' : 'Save Bio'}
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm text-[#A1A1AA] leading-relaxed">
                {publicProfile.bio || 'No bio added yet.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setBioDraft(publicProfile.bio || '');
                  setEditingBio(true);
                }}
                className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-[#F5F5F5] hover:bg-[#171719] shrink-0"
                title="Edit bio"
                aria-label="Edit bio"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Private Account Notice */}
        <div className="flex items-center gap-2.5 rounded-lg bg-[#171719] border border-[#303035] px-3.5 py-2.5 text-xs text-[#A1A1AA]">
          <Shield className="w-4 h-4 text-[#FF5722] shrink-0" />
          <span>
            Private account email ({privateProfile?.email || user.email}) is hidden from all other students and public queries.
          </span>
        </div>
      </section>

      {/* Activity Tabs */}
      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#171719] border border-[#303035]">
        <button
          type="button"
          onClick={() => setTab('posts')}
          className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            tab === 'posts' ? 'bg-[#FF5722] text-white' : 'text-[#A1A1AA] hover:text-[#F5F5F5]'
          }`}
        >
          My Posts ({myPosts.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('comments')}
          className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            tab === 'comments' ? 'bg-[#FF5722] text-white' : 'text-[#A1A1AA] hover:text-[#F5F5F5]'
          }`}
        >
          My Comments ({myComments.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('saved')}
          className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
            tab === 'saved' ? 'bg-[#FF5722] text-white' : 'text-[#A1A1AA] hover:text-[#F5F5F5]'
          }`}
        >
          <Bookmark className="w-3.5 h-3.5" />
          <span>Saved ({savedPosts.length})</span>
        </button>
      </div>

      {/* Tab Panels */}
      {tab === 'posts' && (
        <div className="space-y-3.5">
          {myPosts.length === 0 ? (
            <div className="bg-[#1E1E21] border border-[#303035] rounded-xl p-8 text-center space-y-3">
              <p className="text-sm text-[#A1A1AA]">You have not published any posts yet.</p>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'create' })}
                className="px-4 py-2 rounded-lg bg-[#FF5722] text-white text-xs font-semibold"
              >
                Create Your First Post
              </button>
            </div>
          ) : (
            myPosts.map((post) => (
              <PostCard
                key={post.postId}
                post={post}
                userVote={userVotes[post.postId] || null}
                isSaved={savedPostIds.has(post.postId)}
                isOwner={true}
                onOpenPost={(pid) => onNavigate({ name: 'post', postId: pid })}
                onOpenCommunity={(cid) => onNavigate({ name: 'community', communityId: cid })}
                onSelectHashtag={onSelectHashtag}
                onVote={onVote}
                onToggleSave={onToggleSave}
                onShare={onShare}
                onReport={onReport}
                onEdit={(p) => onNavigate({ name: 'edit', postId: p.postId })}
                onDelete={onRequestDeletePost}
              />
            ))
          )}
        </div>
      )}

      {tab === 'comments' && (
        <div className="space-y-3">
          {myComments.length === 0 ? (
            <div className="bg-[#1E1E21] border border-[#303035] rounded-xl p-8 text-center">
              <p className="text-sm text-[#A1A1AA]">You have not posted any comments yet.</p>
            </div>
          ) : (
            myComments.map((cmt) => {
              const parentPost = posts.find((p) => p.postId === cmt.postId);
              const comm = parentPost ? COMMUNITY_MAP[parentPost.communityId] : null;
              return (
                <div
                  key={cmt.commentId}
                  className="bg-[#1E1E21] border border-[#303035] rounded-xl p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#A1A1AA]">
                    <button
                      type="button"
                      onClick={() => onNavigate({ name: 'post', postId: cmt.postId })}
                      className="inline-flex items-center gap-1.5 text-[#F5F5F5] hover:text-[#FF5722] font-medium truncate"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-[#FF5722] shrink-0" />
                      <span className="truncate">
                        {parentPost ? parentPost.title : 'View parent discussion'}
                      </span>
                    </button>
                    <div className="flex items-center gap-2 shrink-0">
                      {comm && <span>{comm.name}</span>}
                      <span className="font-mono tabular-nums">
                        {formatTimeAgo(cmt.createdAt)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setCommentToDelete(cmt)}
                        className="p-1 text-[#A1A1AA] hover:text-red-400"
                        aria-label="Delete comment"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-[#F5F5F5]/90 leading-relaxed">{cmt.content}</p>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'saved' && (
        <div className="space-y-3.5">
          {savedPosts.length === 0 ? (
            <div className="bg-[#1E1E21] border border-[#303035] rounded-xl p-8 text-center">
              <p className="text-sm text-[#A1A1AA]">
                No saved posts yet. Bookmark threads from the feed to revisit them here.
              </p>
            </div>
          ) : (
            savedPosts.map((post) => (
              <PostCard
                key={post.postId}
                post={post}
                userVote={userVotes[post.postId] || null}
                isSaved={true}
                isOwner={post.userId === user.uid}
                onOpenPost={(pid) => onNavigate({ name: 'post', postId: pid })}
                onOpenCommunity={(cid) => onNavigate({ name: 'community', communityId: cid })}
                onSelectHashtag={onSelectHashtag}
                onVote={onVote}
                onToggleSave={onToggleSave}
                onShare={onShare}
                onReport={onReport}
                onEdit={(p) => onNavigate({ name: 'edit', postId: p.postId })}
                onDelete={onRequestDeletePost}
              />
            ))
          )}
        </div>
      )}

      <ConfirmModal
        open={Boolean(commentToDelete)}
        title="Delete Comment"
        description="Are you sure you want to delete this comment? This action cannot be undone."
        confirmLabel="Delete Comment"
        loading={deletingComment}
        onConfirm={handleConfirmDeleteComment}
        onCancel={() => setCommentToDelete(null)}
      />
    </div>
  );
};
