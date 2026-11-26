import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { DataProvider, useData } from './contexts/DataContext';
import { COMMUNITIES } from './data/communities';
import {
  castPostVote,
  deletePost,
  submitReport,
  toggleSavePost,
} from './services/huddleService';
import { AppRoute, Comment, CommunitySlug, Post, ReportReason } from './types';
import { ConfirmModal } from './components/ConfirmModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LayoutShell } from './components/LayoutShell';
import { ReportModal } from './components/ReportModal';
import { AuthPage } from './pages/AuthPage';
import { CommunitiesPage } from './pages/CommunitiesPage';
import { CreatePostPage } from './pages/CreatePostPage';
import { FeedPage } from './pages/FeedPage';
import { GuidelinesPage } from './pages/GuidelinesPage';
import { PostDetailPage } from './pages/PostDetailPage';
import { ProfilePage } from './pages/ProfilePage';
import { SettingsPage } from './pages/SettingsPage';

function parseHashRoute(): AppRoute {
  const hash = window.location.hash.replace(/^#/, '') || '/';
  const parts = hash.split('/').filter(Boolean);

  if (parts.length === 0) return { name: 'home' };
  if (parts[0] === 'communities') return { name: 'communities' };
  if (parts[0] === 'c' && parts[1]) {
    const valid = COMMUNITIES.some((c) => c.communityId === parts[1]);
    if (valid) return { name: 'community', communityId: parts[1] as CommunitySlug };
  }
  if (parts[0] === 'post' && parts[1]) return { name: 'post', postId: parts[1] };
  if (parts[0] === 'create') return { name: 'create' };
  if (parts[0] === 'edit' && parts[1]) return { name: 'edit', postId: parts[1] };
  if (parts[0] === 'saved') return { name: 'saved' };
  if (parts[0] === 'profile') return { name: 'profile' };
  if (parts[0] === 'settings') return { name: 'settings' };
  if (parts[0] === 'guidelines') return { name: 'guidelines' };
  if (parts[0] === 'auth') return { name: 'auth' };
  return { name: 'home' };
}

function routeToHash(route: AppRoute): string {
  switch (route.name) {
    case 'home':
      return '#/';
    case 'communities':
      return '#/communities';
    case 'community':
      return `#/c/${route.communityId}`;
    case 'post':
      return `#/post/${route.postId}`;
    case 'create':
      return '#/create';
    case 'edit':
      return `#/edit/${route.postId}`;
    case 'saved':
      return '#/saved';
    case 'profile':
      return '#/profile';
    case 'settings':
      return '#/settings';
    case 'guidelines':
      return '#/guidelines';
    case 'auth':
      return '#/auth';
  }
}

const HuddleAppContent: React.FC = () => {
  const { user } = useAuth();
  const { userVotes, savedPostIds } = useData();

  const [route, setRoute] = useState<AppRoute>(() => parseHashRoute());
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [postToDelete, setPostToDelete] = useState<Post | null>(null);
  const [deletingPost, setDeletingPost] = useState(false);

  const [reportTarget, setReportTarget] = useState<{
    targetType: 'post' | 'comment';
    targetId: string;
    postId: string;
  } | null>(null);
  const [submittingReport, setSubmittingReport] = useState(false);

  useEffect(() => {
    const onHashChange = () => setRoute(parseHashRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const navigate = useCallback((next: AppRoute) => {
    setRoute(next);
    const nextHash = routeToHash(next);
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectHashtag = useCallback(
    (tag: string) => {
      const normalized = tag.startsWith('#') ? tag : `#${tag}`;
      setSearchQuery(normalized);
      navigate({ name: 'home' });
    },
    [navigate]
  );

  const handleVote = useCallback(
    async (post: Post, targetVote: 'up' | 'down') => {
      if (!user) {
        showToast('Sign in to vote on campus posts.');
        navigate({ name: 'auth' });
        return;
      }
      const currentVote = userVotes[post.postId] || null;
      await castPostVote({
        postId: post.postId,
        userId: user.uid,
        targetVote,
        currentVote,
      });
    },
    [user, userVotes, navigate, showToast]
  );

  const handleToggleSave = useCallback(
    async (post: Post) => {
      if (!user) {
        showToast('Sign in to bookmark posts.');
        navigate({ name: 'auth' });
        return;
      }
      const saved = await toggleSavePost({
        postId: post.postId,
        userId: user.uid,
        isCurrentlySaved: savedPostIds.has(post.postId),
      });
      showToast(saved ? 'Post saved to bookmarks.' : 'Removed from saved posts.');
    },
    [user, savedPostIds, navigate, showToast]
  );

  const handleShare = useCallback(
    async (post: Post) => {
      const url = `${window.location.origin}${window.location.pathname}#/post/${post.postId}`;
      try {
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(url);
          showToast('Post link copied to clipboard.');
        } else {
          showToast('Link ready in address bar.');
        }
      } catch {
        showToast('Could not copy link automatically.');
      }
    },
    [showToast]
  );

  const handleOpenReportPost = useCallback(
    (post: Post) => {
      if (!user) {
        showToast('Sign in to submit a moderation report.');
        navigate({ name: 'auth' });
        return;
      }
      setReportTarget({
        targetType: 'post',
        targetId: post.postId,
        postId: post.postId,
      });
    },
    [user, navigate, showToast]
  );

  const handleOpenReportComment = useCallback(
    (comment: Comment) => {
      if (!user) {
        showToast('Sign in to submit a moderation report.');
        navigate({ name: 'auth' });
        return;
      }
      setReportTarget({
        targetType: 'comment',
        targetId: comment.commentId,
        postId: comment.postId,
      });
    },
    [user, navigate, showToast]
  );

  const handleSubmitReport = async (reason: ReportReason, details: string) => {
    if (!user || !reportTarget) return;
    setSubmittingReport(true);
    try {
      await submitReport({
        reporterId: user.uid,
        targetType: reportTarget.targetType,
        targetId: reportTarget.targetId,
        postId: reportTarget.postId,
        reason,
        details,
      });
      setReportTarget(null);
      showToast('Report submitted confidentially. Thank you for keeping HUDDLE safe.');
    } catch {
      showToast('Could not submit report. Please try again.');
    } finally {
      setSubmittingReport(false);
    }
  };

  const handleConfirmDeletePost = async () => {
    if (!postToDelete) return;
    setDeletingPost(true);
    try {
      await deletePost(postToDelete.postId);
      const deletedId = postToDelete.postId;
      setPostToDelete(null);
      showToast('Post deleted.');
      if (route.name === 'post' && route.postId === deletedId) {
        navigate({ name: 'home' });
      }
    } catch {
      showToast('Failed to delete post.');
    } finally {
      setDeletingPost(false);
    }
  };

  return (
    <>
      <LayoutShell
        route={route}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onNavigate={navigate}
      >
        {route.name === 'home' && (
          <FeedPage
            mode="home"
            searchQuery={searchQuery}
            onClearSearch={() => setSearchQuery('')}
            onSelectHashtag={handleSelectHashtag}
            onNavigate={navigate}
            onVote={handleVote}
            onToggleSave={handleToggleSave}
            onShare={handleShare}
            onReport={handleOpenReportPost}
            onRequestDelete={setPostToDelete}
            onToast={showToast}
          />
        )}

        {route.name === 'communities' && <CommunitiesPage onNavigate={navigate} />}

        {route.name === 'community' && (
          <FeedPage
            mode="community"
            communityId={route.communityId}
            searchQuery={searchQuery}
            onClearSearch={() => setSearchQuery('')}
            onSelectHashtag={handleSelectHashtag}
            onNavigate={navigate}
            onVote={handleVote}
            onToggleSave={handleToggleSave}
            onShare={handleShare}
            onReport={handleOpenReportPost}
            onRequestDelete={setPostToDelete}
            onToast={showToast}
          />
        )}

        {route.name === 'saved' && (
          <FeedPage
            mode="saved"
            searchQuery={searchQuery}
            onClearSearch={() => setSearchQuery('')}
            onSelectHashtag={handleSelectHashtag}
            onNavigate={navigate}
            onVote={handleVote}
            onToggleSave={handleToggleSave}
            onShare={handleShare}
            onReport={handleOpenReportPost}
            onRequestDelete={setPostToDelete}
            onToast={showToast}
          />
        )}

        {route.name === 'post' && (
          <PostDetailPage
            postId={route.postId}
            onNavigate={navigate}
            onSelectHashtag={handleSelectHashtag}
            onVote={handleVote}
            onToggleSave={handleToggleSave}
            onShare={handleShare}
            onReportPost={handleOpenReportPost}
            onReportComment={handleOpenReportComment}
            onRequestDeletePost={setPostToDelete}
            onToast={showToast}
          />
        )}

        {route.name === 'create' && (
          <CreatePostPage
            preselectedCommunity={route.preselectedCommunity}
            onNavigate={navigate}
            onToast={showToast}
          />
        )}

        {route.name === 'edit' && (
          <CreatePostPage
            editPostId={route.postId}
            onNavigate={navigate}
            onToast={showToast}
          />
        )}

        {route.name === 'profile' && (
          <ProfilePage
            onNavigate={navigate}
            onSelectHashtag={handleSelectHashtag}
            onVote={handleVote}
            onToggleSave={handleToggleSave}
            onShare={handleShare}
            onReport={handleOpenReportPost}
            onRequestDeletePost={setPostToDelete}
            onToast={showToast}
          />
        )}

        {route.name === 'settings' && (
          <SettingsPage onNavigate={navigate} onToast={showToast} />
        )}

        {route.name === 'guidelines' && <GuidelinesPage onNavigate={navigate} />}

        {route.name === 'auth' && <AuthPage onNavigate={navigate} onToast={showToast} />}
      </LayoutShell>

      <ConfirmModal
        open={Boolean(postToDelete)}
        title="Delete Post"
        description="Are you sure you want to permanently delete this post? This action cannot be undone."
        confirmLabel="Delete Post"
        loading={deletingPost}
        onConfirm={handleConfirmDeletePost}
        onCancel={() => setPostToDelete(null)}
      />

      <ReportModal
        open={Boolean(reportTarget)}
        targetType={reportTarget?.targetType || 'post'}
        loading={submittingReport}
        onSubmit={handleSubmitReport}
        onClose={() => setReportTarget(null)}
      />

      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-[#1E1E21] border border-[#303035] text-[#F5F5F5] px-4 py-3 rounded-xl shadow-lg text-xs font-medium max-w-sm"
        >
          <CheckCircle2 className="w-4 h-4 text-[#FF5722] shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <DataProvider>
          <HuddleAppContent />
        </DataProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
