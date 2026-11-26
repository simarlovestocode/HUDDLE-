import React, { useMemo, useState } from 'react';
import { Flame, Loader2, MessageSquarePlus, Sparkles } from 'lucide-react';
import { COMMUNITIES, COMMUNITY_MAP } from '../data/communities';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { populateStarterDiscussions } from '../services/huddleService';
import { AppRoute, CommunitySlug, FeedSort, Post } from '../types';
import { CommunityIcon } from '../components/CommunityIcon';
import { PostCard } from '../components/PostCard';

interface FeedPageProps {
  mode: 'home' | 'community' | 'saved';
  communityId?: CommunitySlug;
  searchQuery: string;
  onClearSearch: () => void;
  onSelectHashtag: (tag: string) => void;
  onNavigate: (route: AppRoute) => void;
  onVote: (post: Post, voteType: 'up' | 'down') => void;
  onToggleSave: (post: Post) => void;
  onShare: (post: Post) => void;
  onReport: (post: Post) => void;
  onRequestDelete: (post: Post) => void;
  onToast: (msg: string) => void;
}

export const FeedPage: React.FC<FeedPageProps> = ({
  mode,
  communityId,
  searchQuery,
  onClearSearch,
  onSelectHashtag,
  onNavigate,
  onVote,
  onToggleSave,
  onShare,
  onReport,
  onRequestDelete,
  onToast,
}) => {
  const { user, publicProfile } = useAuth();
  const { posts, postsLoading, postsError, userVotes, savedPostIds } = useData();
  const [sort, setSort] = useState<FeedSort>('all');
  const [seeding, setSeeding] = useState(false);

  const activeCommunity = communityId ? COMMUNITY_MAP[communityId] : null;

  const filteredPosts = useMemo(() => {
    let list = [...posts];

    if (mode === 'community' && communityId) {
      list = list.filter((p) => p.communityId === communityId);
    }

    if (mode === 'saved') {
      list = list.filter((p) => savedPostIds.has(p.postId));
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter((p) => {
        const commName = COMMUNITY_MAP[p.communityId]?.name.toLowerCase() || '';
        const hashtagMatch = (p.hashtags || []).some((h) => h.toLowerCase().includes(q));
        return (
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          commName.includes(q) ||
          p.authorUsername.toLowerCase().includes(q) ||
          hashtagMatch
        );
      });
    }

    if (sort === 'popular') {
      list.sort((a, b) => {
        const scoreA = a.upvotes - a.downvotes + a.commentCount * 2;
        const scoreB = b.upvotes - b.downvotes + b.commentCount * 2;
        return scoreB - scoreA;
      });
    } else if (sort === 'recent') {
      list.sort((a, b) => {
        const msA = a.createdAt?.toMillis() ?? 0;
        const msB = b.createdAt?.toMillis() ?? 0;
        return msB - msA;
      });
    }

    return list;
  }, [posts, mode, communityId, savedPostIds, searchQuery, sort]);

  const matchingCommunities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || mode !== 'home') return [];
    return COMMUNITIES.filter(
      (c) => c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)
    );
  }, [searchQuery, mode]);

  const handleSeedStarters = async () => {
    if (!user || !publicProfile) {
      onNavigate({ name: 'auth' });
      return;
    }
    setSeeding(true);
    try {
      await populateStarterDiscussions({
        userId: user.uid,
        authorUsername: publicProfile.anonymousUsername,
        authorAvatar: publicProfile.avatar,
      });
      onToast('Starter campus discussions added.');
    } catch {
      onToast('Could not add sample discussions.');
    } finally {
      setSeeding(false);
    }
  };

  if (mode === 'saved' && !user) {
    return (
      <div className="bg-[#1E1E21] border border-[#303035] rounded-xl p-8 text-center space-y-3">
        <h1 className="text-xl font-bold text-[#F5F5F5]">Sign in to view Saved Posts</h1>
        <p className="text-sm text-[#A1A1AA] max-w-md mx-auto">
          Your bookmarked campus threads are private to your anonymous account.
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

  return (
    <div className="space-y-4">
      {/* Community Header Banner */}
      {mode === 'community' && activeCommunity && (
        <section className="bg-[#171719] border border-[#303035] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#1E1E21] border border-[#303035] flex items-center justify-center text-[#FF5722] shrink-0">
              <CommunityIcon iconName={activeCommunity.iconName} className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#F5F5F5]">{activeCommunity.name}</h1>
              <p className="text-xs sm:text-sm text-[#A1A1AA] mt-1 leading-relaxed">
                {activeCommunity.description}
              </p>
              <div className="flex items-center gap-2 mt-2 text-xs text-[#A1A1AA]">
                <span className="font-mono tabular-nums text-[#F5F5F5] font-medium">
                  {filteredPosts.length}
                </span>
                <span>discussions</span>
                <span aria-hidden="true">·</span>
                <span>System-curated community</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              onNavigate({ name: 'create', preselectedCommunity: activeCommunity.communityId })
            }
            className="px-4 py-2 rounded-lg bg-[#FF5722] hover:bg-[#FF6D3F] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            New Post Here
          </button>
        </section>
      )}

      {/* Saved Header */}
      {mode === 'saved' && (
        <section className="bg-[#171719] border border-[#303035] rounded-xl p-5">
          <h1 className="text-xl font-bold text-[#F5F5F5]">Saved Posts</h1>
          <p className="text-xs sm:text-sm text-[#A1A1AA] mt-1">
            Private bookmarks only visible to your account.
          </p>
        </section>
      )}

      {/* Search Results Header */}
      {searchQuery.trim() && (
        <div className="space-y-3">
          <div className="flex items-center justify-between bg-[#171719] border border-[#303035] rounded-xl px-4 py-3">
            <div className="text-sm text-[#F5F5F5]">
              Results for <span className="font-semibold text-[#FF5722]">"{searchQuery}"</span>{' '}
              <span className="text-xs text-[#A1A1AA] font-mono tabular-nums">
                ({filteredPosts.length} posts)
              </span>
            </div>
            <button
              type="button"
              onClick={onClearSearch}
              className="text-xs text-[#A1A1AA] hover:text-[#F5F5F5] font-medium"
            >
              Clear filter
            </button>
          </div>

          {matchingCommunities.length > 0 && (
            <div className="bg-[#171719] border border-[#303035] rounded-xl p-4">
              <div className="text-xs font-semibold text-[#A1A1AA] mb-2.5">
                Matching Communities
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {matchingCommunities.map((c) => (
                  <button
                    key={c.communityId}
                    type="button"
                    onClick={() => onNavigate({ name: 'community', communityId: c.communityId })}
                    className="flex items-center gap-2.5 p-2.5 rounded-lg bg-[#1E1E21] border border-[#303035] hover:border-[#FF5722] text-left transition-colors"
                  >
                    <CommunityIcon iconName={c.iconName} className="w-4 h-4 text-[#FF5722] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#F5F5F5] truncate">{c.name}</div>
                      <div className="text-[11px] text-[#A1A1AA] truncate">{c.description}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Feed Navigation Tabs (All | Popular | Recent) */}
      <div className="flex items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#171719] border border-[#303035]">
          {(['all', 'popular', 'recent'] as FeedSort[]).map((tab) => {
            const active = sort === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setSort(tab)}
                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#FF5722] text-white'
                    : 'text-[#A1A1AA] hover:text-[#F5F5F5]'
                }`}
              >
                {tab === 'popular' && <Flame className="w-3.5 h-3.5" />}
                <span>{tab}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onNavigate({ name: 'communities' })}
          className="lg:hidden text-xs font-medium text-[#A1A1AA] hover:text-[#FF5722]"
        >
          Browse Communities
        </button>
      </div>

      {/* Loading State */}
      {postsLoading && (
        <div className="space-y-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="bg-[#1E1E21] border border-[#303035] rounded-xl p-5 space-y-3 animate-pulse"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-[#303035]" />
                <div className="h-3 w-40 rounded bg-[#303035]" />
              </div>
              <div className="h-5 w-3/4 rounded bg-[#303035]" />
              <div className="h-3.5 w-full rounded bg-[#303035]" />
              <div className="h-3.5 w-2/3 rounded bg-[#303035]" />
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {!postsLoading && postsError && (
        <div className="bg-[#1E1E21] border border-red-500/40 rounded-xl p-6 text-center space-y-2">
          <p className="text-sm font-medium text-red-400">{postsError}</p>
        </div>
      )}

      {/* Empty State */}
      {!postsLoading && !postsError && filteredPosts.length === 0 && (
        <div className="bg-[#1E1E21] border border-[#303035] rounded-xl p-8 text-center space-y-4">
          <div className="w-11 h-11 rounded-xl bg-[#171719] border border-[#303035] flex items-center justify-center mx-auto text-[#FF5722]">
            <MessageSquarePlus className="w-5 h-5" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-bold text-[#F5F5F5]">
              {searchQuery
                ? 'No matching discussions found'
                : mode === 'saved'
                ? 'No saved posts yet'
                : 'No campus discussions yet'}
            </h2>
            <p className="text-sm text-[#A1A1AA] max-w-md mx-auto">
              {searchQuery
                ? 'Try a different keyword, community name, or hashtag.'
                : mode === 'saved'
                ? 'Click Save on any post in the feed to bookmark it here for quick access.'
                : 'Be the first student to start an anonymous conversation on HUDDLE.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {searchQuery ? (
              <button
                type="button"
                onClick={onClearSearch}
                className="px-4 py-2 rounded-lg border border-[#303035] bg-[#171719] text-sm font-medium text-[#F5F5F5]"
              >
                Reset Search
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate({
                      name: 'create',
                      preselectedCommunity: communityId,
                    })
                  }
                  className="px-4 py-2 rounded-lg bg-[#FF5722] hover:bg-[#FF6D3F] text-white text-sm font-semibold transition-colors"
                >
                  Create First Post
                </button>
                {mode === 'home' && posts.length === 0 && (
                  <button
                    type="button"
                    onClick={handleSeedStarters}
                    disabled={seeding}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#303035] bg-[#171719] hover:border-[#FF5722] text-sm font-medium text-[#F5F5F5] transition-colors disabled:opacity-50"
                  >
                    {seeding ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4 text-[#FF5722]" />
                    )}
                    <span>
                      {user ? 'Load Sample Campus Threads' : 'Sign In to Populate Samples'}
                    </span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* Posts List */}
      {!postsLoading && !postsError && filteredPosts.length > 0 && (
        <div className="space-y-3.5">
          {filteredPosts.map((post) => (
            <PostCard
              key={post.postId}
              post={post}
              userVote={userVotes[post.postId] || null}
              isSaved={savedPostIds.has(post.postId)}
              isOwner={Boolean(user && user.uid === post.userId)}
              onOpenPost={(postId) => onNavigate({ name: 'post', postId })}
              onOpenCommunity={(cid) => onNavigate({ name: 'community', communityId: cid })}
              onSelectHashtag={onSelectHashtag}
              onVote={onVote}
              onToggleSave={onToggleSave}
              onShare={onShare}
              onReport={onReport}
              onEdit={(p) => onNavigate({ name: 'edit', postId: p.postId })}
              onDelete={onRequestDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
};
