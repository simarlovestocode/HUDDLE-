import React, { useState } from 'react';
import {
  Bookmark,
  Compass,
  Hash,
  Home,
  LogIn,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  User as UserIcon,
  X,
} from 'lucide-react';
import { COMMUNITIES, COMMUNITY_MAP, getAvatarSrc } from '../data/communities';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { AppRoute, CommunitySlug } from '../types';
import { formatTimeAgo } from '../utils/safety';
import { CommunityIcon } from './CommunityIcon';

interface LayoutShellProps {
  route: AppRoute;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onNavigate: (route: AppRoute) => void;
  children: React.ReactNode;
}

const DEFAULT_TRENDING_TAGS = ['#Hostel', '#MessFood', '#Placements', '#Academics', '#Exams', '#CampusWiFi'];

export const LayoutShell: React.FC<LayoutShellProps> = ({
  route,
  searchQuery,
  onSearchChange,
  onNavigate,
  children,
}) => {
  const { user, publicProfile, logout } = useAuth();
  const { posts, communityCounts, trendingHashtags } = useData();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const popularCommunities = [...COMMUNITIES]
    .sort((a, b) => (communityCounts[b.communityId] || 0) - (communityCounts[a.communityId] || 0))
    .slice(0, 5);

  const recentlyActivePosts = posts.slice(0, 4);

  const navItems: Array<{
    id: string;
    label: string;
    icon: React.ReactNode;
    active: boolean;
    onClick: () => void;
  }> = [
    {
      id: 'home',
      label: 'Home',
      icon: <Home className="w-4 h-4" />,
      active: route.name === 'home',
      onClick: () => {
        onNavigate({ name: 'home' });
        setMobileMenuOpen(false);
      },
    },
    {
      id: 'communities',
      label: 'All Communities',
      icon: <Compass className="w-4 h-4" />,
      active: route.name === 'communities' || route.name === 'community',
      onClick: () => {
        onNavigate({ name: 'communities' });
        setMobileMenuOpen(false);
      },
    },
    {
      id: 'saved',
      label: 'Saved Posts',
      icon: <Bookmark className="w-4 h-4" />,
      active: route.name === 'saved',
      onClick: () => {
        onNavigate({ name: 'saved' });
        setMobileMenuOpen(false);
      },
    },
    {
      id: 'profile',
      label: 'My Activity',
      icon: <UserIcon className="w-4 h-4" />,
      active: route.name === 'profile',
      onClick: () => {
        onNavigate({ name: 'profile' });
        setMobileMenuOpen(false);
      },
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: <Settings className="w-4 h-4" />,
      active: route.name === 'settings',
      onClick: () => {
        onNavigate({ name: 'settings' });
        setMobileMenuOpen(false);
      },
    },
    {
      id: 'guidelines',
      label: 'Community Guidelines',
      icon: <ShieldCheck className="w-4 h-4" />,
      active: route.name === 'guidelines',
      onClick: () => {
        onNavigate({ name: 'guidelines' });
        setMobileMenuOpen(false);
      },
    },
  ];

  const handleTagClick = (tag: string) => {
    onSearchChange(tag);
    if (route.name !== 'home') {
      onNavigate({ name: 'home' });
    }
    setMobileMenuOpen(false);
  };

  const handleCommunityClick = (communityId: CommunitySlug) => {
    onNavigate({ name: 'community', communityId });
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#0D0D0F] text-[#F5F5F5]">
      {/* Mobile Compact Header (<15% viewport height) */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-[#171719]/95 backdrop-blur border-b border-[#303035] px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="p-2 -ml-2 rounded-lg text-[#A1A1AA] hover:text-[#F5F5F5] hover:bg-[#1E1E21]"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ name: 'home' })}
            className="flex items-center gap-2 text-left"
          >
            <span className="w-7 h-7 rounded-lg bg-[#FF5722] flex items-center justify-center text-white font-display font-extrabold text-sm">
              H
            </span>
            <span className="font-display font-extrabold tracking-tight text-base text-[#F5F5F5]">
              HUDDLE
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'create' })}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FF5722] hover:bg-[#FF6D3F] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Post</span>
          </button>
          {user && publicProfile ? (
            <button
              type="button"
              onClick={() => onNavigate({ name: 'profile' })}
              className="rounded-full border border-[#303035] p-0.5"
              aria-label="My Activity"
            >
              <img
                src={getAvatarSrc(publicProfile.avatar)}
                alt={publicProfile.anonymousUsername}
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded-full object-cover"
              />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate({ name: 'auth' })}
              className="px-3 py-1.5 rounded-lg border border-[#303035] bg-[#1E1E21] text-xs font-medium text-[#F5F5F5] whitespace-nowrap shrink-0"
            >
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#171719] border-r border-[#303035] h-full flex flex-col p-4 overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <button
                type="button"
                onClick={() => {
                  onNavigate({ name: 'home' });
                  setMobileMenuOpen(false);
                }}
                className="flex items-center gap-2.5"
              >
                <span className="w-8 h-8 rounded-lg bg-[#FF5722] flex items-center justify-center text-white font-display font-extrabold text-base">
                  H
                </span>
                <span className="font-display font-extrabold text-lg tracking-tight">HUDDLE</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-[#F5F5F5]"
                aria-label="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    item.active
                      ? 'bg-[#1E1E21] text-[#FF5722] border border-[#303035]'
                      : 'text-[#A1A1AA] hover:text-[#F5F5F5] hover:bg-[#1E1E21]/60'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>

            <div className="mt-6 pt-5 border-t border-[#303035]">
              <h3 className="text-xs font-semibold text-[#A1A1AA] mb-2.5 px-2">
                Campus Communities
              </h3>
              <div className="space-y-1">
                {COMMUNITIES.map((c) => (
                  <button
                    key={c.communityId}
                    type="button"
                    onClick={() => handleCommunityClick(c.communityId)}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-[#A1A1AA] hover:text-[#F5F5F5] hover:bg-[#1E1E21] transition-colors"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <CommunityIcon iconName={c.iconName} className="w-3.5 h-3.5 text-[#FF5722] shrink-0" />
                      <span className="truncate">{c.name}</span>
                    </span>
                    <span className="font-mono tabular-nums text-[11px] text-[#A1A1AA]/80">
                      {communityCounts[c.communityId] || 0}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-auto pt-5 border-t border-[#303035]">
              {user && publicProfile ? (
                <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#1E1E21] border border-[#303035]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={getAvatarSrc(publicProfile.avatar)}
                      alt={publicProfile.anonymousUsername}
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-full object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#F5F5F5] truncate">
                        {publicProfile.anonymousUsername}
                      </div>
                      <div className="text-[11px] text-[#A1A1AA]">Anonymous identity</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="p-1.5 text-[#A1A1AA] hover:text-[#F5F5F5]"
                    title="Log out"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onNavigate({ name: 'auth' });
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#FF5722] hover:bg-[#FF6D3F] text-white text-sm font-semibold transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Sign In / Register</span>
                </button>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* Three-Column Desktop Shell */}
      <div className="max-w-[1380px] mx-auto flex justify-center gap-6 px-3 sm:px-5 lg:px-6">
        {/* LEFT SIDEBAR */}
        <aside className="hidden lg:flex flex-col w-[244px] shrink-0 sticky top-0 h-screen py-5 pr-2">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'home' })}
            className="flex items-center gap-3 px-3 mb-7 text-left group"
          >
            <span className="w-9 h-9 rounded-xl bg-[#FF5722] flex items-center justify-center text-white font-display font-extrabold text-lg">
              H
            </span>
            <div>
              <div className="font-display font-extrabold text-xl tracking-tight text-[#F5F5F5] group-hover:text-[#FF5722] transition-colors">
                HUDDLE
              </div>
              <div className="text-[11px] text-[#A1A1AA] leading-none mt-0.5">
                Anonymous Campus Forum
              </div>
            </div>
          </button>

          <nav className="space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  item.active
                    ? 'bg-[#1E1E21] text-[#FF5722] border border-[#303035]'
                    : 'text-[#A1A1AA] hover:text-[#F5F5F5] hover:bg-[#171719]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="mt-5">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'create' })}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#FF5722] hover:bg-[#FF6D3F] text-white text-sm font-semibold transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Create Post</span>
            </button>
          </div>

          {/* Bottom Account Card */}
          <div className="mt-auto pt-4">
            {user && publicProfile ? (
              <div className="bg-[#171719] border border-[#303035] rounded-xl p-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'profile' })}
                  className="flex items-center gap-2.5 min-w-0 text-left group"
                >
                  <img
                    src={getAvatarSrc(publicProfile.avatar)}
                    alt={publicProfile.anonymousUsername}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full object-cover border border-[#303035] shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#F5F5F5] group-hover:text-[#FF5722] transition-colors truncate">
                      {publicProfile.anonymousUsername}
                    </div>
                    <div className="text-[11px] text-[#A1A1AA] truncate">
                      Identity protected
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="p-2 rounded-lg text-[#A1A1AA] hover:text-[#F5F5F5] hover:bg-[#1E1E21] transition-colors shrink-0"
                  title="Log out"
                  aria-label="Log out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="bg-[#171719] border border-[#303035] rounded-xl p-3.5 space-y-2.5">
                <p className="text-xs text-[#A1A1AA] leading-relaxed">
                  Browse freely as a visitor, or sign in to post, vote, and comment anonymously.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate({ name: 'auth' })}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[#303035] bg-[#1E1E21] hover:border-[#FF5722] text-xs font-semibold text-[#F5F5F5] transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5 text-[#FF5722]" />
                  <span>Sign In / Register</span>
                </button>
              </div>
            )}
          </div>
        </aside>

        {/* MAIN CONTENT COLUMN */}
        <main className="flex-1 min-w-0 max-w-[740px] py-4 sm:py-5">
          {/* Top Search & Action Bar */}
          <div className="flex items-center gap-3 mb-5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#A1A1AA] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  if (route.name !== 'home' && e.target.value.trim().length > 0) {
                    onNavigate({ name: 'home' });
                  }
                }}
                placeholder="Search posts, #hashtags, communities, or keywords..."
                aria-label="Search HUDDLE"
                className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#171719] border border-[#303035] text-sm text-[#F5F5F5] placeholder:text-[#A1A1AA]/70 focus:border-[#FF5722] focus:outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A1A1AA] hover:text-[#F5F5F5]"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => onNavigate({ name: 'create' })}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF5722] hover:bg-[#FF6D3F] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Create Post</span>
            </button>
          </div>

          {children}
        </main>

        {/* RIGHT SIDEBAR */}
        <aside className="hidden xl:flex flex-col w-[300px] shrink-0 sticky top-0 h-screen py-5 pl-2 overflow-y-auto space-y-4">
          {/* HUDDLE Introduction Card */}
          <section className="bg-[#171719] border border-[#303035] rounded-xl p-4 space-y-2.5">
            <h2 className="text-sm font-bold text-[#F5F5F5]">Welcome to HUDDLE</h2>
            <p className="text-xs text-[#A1A1AA] leading-relaxed">
              Your Campus. Your Conversations. Your Community. Share candid college reviews, hostel feedback, and academic advice under an anonymous cartoon identity.
            </p>
            <div className="pt-1 flex items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => onNavigate({ name: 'guidelines' })}
                className="text-[#FF5722] hover:underline font-medium"
              >
                Community Guidelines
              </button>
              <span className="text-[#303035]" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'communities' })}
                className="text-[#A1A1AA] hover:text-[#F5F5F5] font-medium"
              >
                Browse Topics
              </button>
            </div>
          </section>

          {/* Popular Communities */}
          <section className="bg-[#171719] border border-[#303035] rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-[#F5F5F5]">Popular Communities</h2>
              <button
                type="button"
                onClick={() => onNavigate({ name: 'communities' })}
                className="text-xs text-[#FF5722] hover:underline font-medium"
              >
                View all
              </button>
            </div>
            <div className="space-y-1">
              {popularCommunities.map((c) => (
                <button
                  key={c.communityId}
                  type="button"
                  onClick={() => handleCommunityClick(c.communityId)}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg hover:bg-[#1E1E21] text-left transition-colors group"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <CommunityIcon iconName={c.iconName} className="w-4 h-4 text-[#FF5722] shrink-0" />
                    <span className="text-xs font-medium text-[#F5F5F5] group-hover:text-[#FF5722] truncate transition-colors">
                      {c.name}
                    </span>
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-[#A1A1AA] shrink-0">
                    {communityCounts[c.communityId] || 0} posts
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Trending Topics */}
          <section className="bg-[#171719] border border-[#303035] rounded-xl p-4">
            <h2 className="text-sm font-bold text-[#F5F5F5] mb-3">Trending Topics</h2>
            <div className="space-y-1.5">
              {(trendingHashtags.length > 0
                ? trendingHashtags
                : DEFAULT_TRENDING_TAGS.map((tag) => ({ tag, count: 0 }))
              ).map((item) => (
                <button
                  key={item.tag}
                  type="button"
                  onClick={() => handleTagClick(item.tag)}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-[#1E1E21] text-xs transition-colors group"
                >
                  <span className="flex items-center gap-1.5 font-medium text-[#A1A1AA] group-hover:text-[#FF5722] truncate">
                    <Hash className="w-3.5 h-3.5 text-[#FF5722]" />
                    <span>{item.tag.replace(/^#/, '')}</span>
                  </span>
                  {item.count > 0 && (
                    <span className="font-mono tabular-nums text-[11px] text-[#A1A1AA]">
                      {item.count}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </section>

          {/* Recently Active Discussions */}
          <section className="bg-[#171719] border border-[#303035] rounded-xl p-4">
            <h2 className="text-sm font-bold text-[#F5F5F5] mb-3">Recently Active</h2>
            {recentlyActivePosts.length === 0 ? (
              <p className="text-xs text-[#A1A1AA]">
                No discussions yet. Start the first campus thread!
              </p>
            ) : (
              <div className="space-y-3">
                {recentlyActivePosts.map((p) => {
                  const comm = COMMUNITY_MAP[p.communityId];
                  return (
                    <button
                      key={p.postId}
                      type="button"
                      onClick={() => onNavigate({ name: 'post', postId: p.postId })}
                      className="w-full text-left group block border-b border-[#303035] last:border-b-0 pb-2.5 last:pb-0"
                    >
                      <div className="text-xs font-semibold text-[#F5F5F5] group-hover:text-[#FF5722] line-clamp-2 leading-snug transition-colors">
                        {p.title}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1 text-[11px] text-[#A1A1AA]">
                        <span className="truncate">{comm?.name}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                          <MessageSquare className="w-3 h-3" />
                          {p.commentCount}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums whitespace-nowrap">
                          {formatTimeAgo(p.createdAt)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
};
