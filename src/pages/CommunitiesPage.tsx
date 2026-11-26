import React from 'react';
import { ArrowRight, Lock } from 'lucide-react';
import { COMMUNITIES } from '../data/communities';
import { useData } from '../contexts/DataContext';
import { AppRoute } from '../types';
import { formatTimeAgo } from '../utils/safety';
import { CommunityIcon } from '../components/CommunityIcon';

interface CommunitiesPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const CommunitiesPage: React.FC<CommunitiesPageProps> = ({ onNavigate }) => {
  const { posts, communityCounts } = useData();

  return (
    <div className="space-y-5">
      <section className="bg-[#171719] border border-[#303035] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#F5F5F5]">All Campus Communities</h1>
          <p className="text-sm text-[#A1A1AA] mt-1">
            Explore dedicated student spaces across academics, hostels, dining, faculty, and careers.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 text-xs text-[#A1A1AA] shrink-0">
          <Lock className="w-3.5 h-3.5 text-[#FF5722]" />
          <span>Curated system communities</span>
        </div>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {COMMUNITIES.map((community) => {
          const count = communityCounts[community.communityId] || 0;
          const latestPost = posts.find((p) => p.communityId === community.communityId);

          return (
            <button
              key={community.communityId}
              type="button"
              onClick={() =>
                onNavigate({ name: 'community', communityId: community.communityId })
              }
              className="bg-[#1E1E21] border border-[#303035] hover:border-[#FF5722] rounded-xl p-5 text-left transition-colors flex flex-col justify-between gap-4 group"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-[#171719] border border-[#303035] flex items-center justify-center text-[#FF5722] shrink-0">
                      <CommunityIcon iconName={community.iconName} className="w-5 h-5" />
                    </div>
                    <h2 className="text-base font-bold text-[#F5F5F5] group-hover:text-[#FF5722] transition-colors truncate">
                      {community.name}
                    </h2>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#A1A1AA] group-hover:text-[#FF5722] shrink-0 transition-colors" />
                </div>

                <p className="text-xs text-[#A1A1AA] leading-relaxed">
                  {community.description}
                </p>
              </div>

              <div className="pt-3 border-t border-[#303035] space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[#A1A1AA]">
                  <span className="font-mono tabular-nums text-[#F5F5F5] font-medium">
                    {count} {count === 1 ? 'discussion' : 'discussions'}
                  </span>
                  {latestPost && (
                    <span className="font-mono tabular-nums">
                      Active {formatTimeAgo(latestPost.createdAt)}
                    </span>
                  )}
                </div>
                {latestPost ? (
                  <p className="text-xs text-[#A1A1AA] truncate">
                    Latest: <span className="text-[#F5F5F5]">{latestPost.title}</span>
                  </p>
                ) : (
                  <p className="text-xs text-[#A1A1AA]/70">No posts yet — start a thread</p>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
