import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { collection, limit, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { COMMUNITIES } from '../data/communities';
import { CommunitySlug, Post, SavedPost, Vote } from '../types';
import { useAuth } from './AuthContext';

interface DataContextValue {
  posts: Post[];
  postsLoading: boolean;
  postsError: string | null;
  userVotes: Record<string, 'up' | 'down'>;
  savedPostIds: Set<string>;
  communityCounts: Record<CommunitySlug, number>;
  trendingHashtags: Array<{ tag: string; count: number }>;
}

const DataContext = createContext<DataContextValue | null>(null);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, authReady } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [postsError, setPostsError] = useState<string | null>(null);
  const [userVotes, setUserVotes] = useState<Record<string, 'up' | 'down'>>({});
  const [savedPostIds, setSavedPostIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(200));
    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const list: Post[] = snapshot.docs.map((d) => d.data() as Post);
        setPosts(list);
        setPostsLoading(false);
        setPostsError(null);
      },
      (err) => {
        setPostsLoading(false);
        setPostsError('Unable to load campus discussions right now.');
        handleFirestoreError(err, OperationType.LIST, 'posts');
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady || !user) {
      setUserVotes({});
      setSavedPostIds(new Set());
      return;
    }

    const votesQuery = query(collection(db, 'votes'), where('userId', '==', user.uid));
    const unsubVotes = onSnapshot(
      votesQuery,
      (snapshot) => {
        const map: Record<string, 'up' | 'down'> = {};
        snapshot.docs.forEach((d) => {
          const vote = d.data() as Vote;
          map[vote.postId] = vote.voteType;
        });
        setUserVotes(map);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'votes')
    );

    const savedQuery = query(collection(db, 'saved_posts'), where('userId', '==', user.uid));
    const unsubSaved = onSnapshot(
      savedQuery,
      (snapshot) => {
        const ids = new Set<string>();
        snapshot.docs.forEach((d) => {
          const item = d.data() as SavedPost;
          ids.add(item.postId);
        });
        setSavedPostIds(ids);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'saved_posts')
    );

    return () => {
      unsubVotes();
      unsubSaved();
    };
  }, [authReady, user]);

  const communityCounts = useMemo(() => {
    const counts = COMMUNITIES.reduce((acc, c) => {
      acc[c.communityId] = 0;
      return acc;
    }, {} as Record<CommunitySlug, number>);

    posts.forEach((post) => {
      if (counts[post.communityId] !== undefined) {
        counts[post.communityId] += 1;
      }
    });
    return counts;
  }, [posts]);

  const trendingHashtags = useMemo(() => {
    const freq: Record<string, number> = {};
    posts.forEach((post) => {
      (post.hashtags || []).forEach((tag) => {
        const clean = tag.startsWith('#') ? tag : `#${tag}`;
        freq[clean] = (freq[clean] || 0) + 1;
      });
    });
    return Object.entries(freq)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [posts]);

  return (
    <DataContext.Provider
      value={{
        posts,
        postsLoading,
        postsError,
        userVotes,
        savedPostIds,
        communityCounts,
        trendingHashtags,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
