import {
  collection,
  deleteDoc,
  doc,
  DocumentReference,
  getDoc,
  getDocs,
  increment,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { generateAnonymousIdentity } from '../data/communities';
import {
  Comment,
  CommentVote,
  CommunitySlug,
  Post,
  PrivateUser,
  PublicUser,
  ReportReason,
  Vote,
} from '../types';

function createId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export async function ensureUserProfile(user: User): Promise<{
  publicProfile: PublicUser;
  privateProfile: PrivateUser;
}> {
  const publicRef = doc(db, 'users_public', user.uid);
  const privateRef = doc(db, 'users_private', user.uid);

  let publicSnap;
  try {
    publicSnap = await getDoc(publicRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users_public/${user.uid}`);
  }

  let privateSnap;
  try {
    privateSnap = await getDoc(privateRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users_private/${user.uid}`);
  }

  if (!publicSnap.exists()) {
    const generated = generateAnonymousIdentity(user.uid);
    const payload = {
      userId: user.uid,
      anonymousUsername: generated.anonymousUsername,
      avatar: generated.avatar,
      bio: 'Campus member sharing honest student perspectives.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(publicRef, payload);
      publicSnap = await getDoc(publicRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users_public/${user.uid}`);
    }
  }

  if (!privateSnap.exists()) {
    const privatePayload = {
      userId: user.uid,
      email: user.email || 'no-email@campus.local',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(privateRef, privatePayload);
      privateSnap = await getDoc(privateRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users_private/${user.uid}`);
    }
  }

  return {
    publicProfile: publicSnap.data() as PublicUser,
    privateProfile: privateSnap.data() as PrivateUser,
  };
}

export async function updatePublicProfile(
  uid: string,
  updates: { anonymousUsername: string; avatar: string; bio: string }
): Promise<void> {
  const ref = doc(db, 'users_public', uid);
  try {
    await updateDoc(ref, {
      anonymousUsername: updates.anonymousUsername.trim(),
      avatar: updates.avatar,
      bio: updates.bio.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users_public/${uid}`);
  }
}

export async function updatePrivateEmailRecord(uid: string, email: string): Promise<void> {
  const ref = doc(db, 'users_private', uid);
  try {
    await updateDoc(ref, {
      email: email.trim(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users_private/${uid}`);
  }
}

async function deleteRefsInChunks(refs: DocumentReference[]): Promise<void> {
  const CHUNK_SIZE = 450;
  for (let i = 0; i < refs.length; i += CHUNK_SIZE) {
    const batch = writeBatch(db);
    for (const ref of refs.slice(i, i + CHUNK_SIZE)) {
      batch.delete(ref);
    }
    await batch.commit();
  }
}

export async function deleteEntireUserAccountData(uid: string): Promise<void> {
  try {
    const [
      postsSnap,
      commentsSnap,
      votesSnap,
      commentVotesSnap,
      savedSnap,
      reportsSnap,
    ] = await Promise.all([
      getDocs(query(collection(db, 'posts'), where('userId', '==', uid))),
      getDocs(query(collection(db, 'comments'), where('userId', '==', uid))),
      getDocs(query(collection(db, 'votes'), where('userId', '==', uid))),
      getDocs(query(collection(db, 'comment_votes'), where('userId', '==', uid))),
      getDocs(query(collection(db, 'saved_posts'), where('userId', '==', uid))),
      getDocs(query(collection(db, 'reports'), where('reporterId', '==', uid))),
    ]);

    const ownPostIds = new Set(postsSnap.docs.map((d) => d.id));
    const ownCommentIds = new Set(commentsSnap.docs.map((d) => d.id));

    // 1. Delete user's post votes and decrement upvotes/downvotes on other users' existing posts atomically
    for (const voteDoc of votesSnap.docs) {
      const vote = voteDoc.data() as Vote;
      const batch = writeBatch(db);
      batch.delete(voteDoc.ref);

      if (!ownPostIds.has(vote.postId)) {
        const postRef = doc(db, 'posts', vote.postId);
        const postSnap = await getDoc(postRef);
        if (postSnap.exists()) {
          const post = postSnap.data() as Post;
          if (vote.voteType === 'up' && post.upvotes > 0) {
            batch.update(postRef, { upvotes: increment(-1) });
          } else if (vote.voteType === 'down' && post.downvotes > 0) {
            batch.update(postRef, { downvotes: increment(-1) });
          }
        }
      }
      await batch.commit();
    }

    // 2. Delete user's comment votes and decrement upvotes on other users' existing comments atomically
    for (const cvDoc of commentVotesSnap.docs) {
      const cv = cvDoc.data() as CommentVote;
      const batch = writeBatch(db);
      batch.delete(cvDoc.ref);

      if (!ownCommentIds.has(cv.commentId)) {
        const commentRef = doc(db, 'comments', cv.commentId);
        const commentSnap = await getDoc(commentRef);
        if (commentSnap.exists()) {
          const comment = commentSnap.data() as Comment;
          if (comment.upvotes > 0) {
            batch.update(commentRef, { upvotes: increment(-1) });
          }
        }
      }
      await batch.commit();
    }

    // 3. Delete user's comments and decrement commentCount by 1 per comment on other users' existing posts
    for (const commentDoc of commentsSnap.docs) {
      const comment = commentDoc.data() as Comment;
      const batch = writeBatch(db);
      batch.delete(commentDoc.ref);

      if (!ownPostIds.has(comment.postId)) {
        const postRef = doc(db, 'posts', comment.postId);
        const postSnap = await getDoc(postRef);
        if (postSnap.exists()) {
          const post = postSnap.data() as Post;
          if (post.commentCount > 0) {
            batch.update(postRef, { commentCount: increment(-1) });
          }
        }
      }
      await batch.commit();
    }

    // 4. Delete user's own posts, saved_posts, reports, and public/private profile docs
    const remainingRefs: DocumentReference[] = [
      ...postsSnap.docs.map((d) => d.ref),
      ...savedSnap.docs.map((d) => d.ref),
      ...reportsSnap.docs.map((d) => d.ref),
      doc(db, 'users_public', uid),
      doc(db, 'users_private', uid),
    ];

    await deleteRefsInChunks(remainingRefs);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `users_public/${uid}`);
  }
}

export async function createPost(params: {
  userId: string;
  authorUsername: string;
  authorAvatar: string;
  communityId: CommunitySlug;
  title: string;
  description: string;
  imageUrl: string;
  hashtags: string[];
}): Promise<string> {
  const postId = createId('post');
  const postRef = doc(db, 'posts', postId);
  try {
    await setDoc(postRef, {
      postId,
      userId: params.userId,
      authorUsername: params.authorUsername,
      authorAvatar: params.authorAvatar,
      communityId: params.communityId,
      title: params.title.trim().slice(0, 160),
      description: params.description.trim().slice(0, 5000),
      imageUrl: params.imageUrl.trim().slice(0, 450000),
      hashtags: params.hashtags.slice(0, 8),
      upvotes: 0,
      downvotes: 0,
      commentCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return postId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `posts/${postId}`);
  }
}

export async function updatePost(
  postId: string,
  updates: {
    communityId: CommunitySlug;
    title: string;
    description: string;
    imageUrl: string;
    hashtags: string[];
  }
): Promise<void> {
  const postRef = doc(db, 'posts', postId);
  try {
    await updateDoc(postRef, {
      communityId: updates.communityId,
      title: updates.title.trim().slice(0, 160),
      description: updates.description.trim().slice(0, 5000),
      imageUrl: updates.imageUrl.trim().slice(0, 450000),
      hashtags: updates.hashtags.slice(0, 8),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `posts/${postId}`);
  }
}

export async function deletePost(postId: string): Promise<void> {
  const postRef = doc(db, 'posts', postId);
  try {
    await deleteDoc(postRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `posts/${postId}`);
  }
}

export async function castPostVote(params: {
  postId: string;
  userId: string;
  targetVote: 'up' | 'down';
  currentVote: 'up' | 'down' | null;
}): Promise<void> {
  const { postId, userId, targetVote, currentVote } = params;
  const voteId = `${postId}_${userId}`;
  const voteRef = doc(db, 'votes', voteId);
  const postRef = doc(db, 'posts', postId);
  const batch = writeBatch(db);

  if (currentVote === targetVote) {
    // Toggle off existing vote
    batch.delete(voteRef);
    batch.update(postRef, {
      upvotes: targetVote === 'up' ? increment(-1) : increment(0),
      downvotes: targetVote === 'down' ? increment(-1) : increment(0),
    });
  } else if (currentVote === null) {
    // Fresh vote
    batch.set(voteRef, {
      voteId,
      postId,
      userId,
      voteType: targetVote,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(postRef, {
      upvotes: targetVote === 'up' ? increment(1) : increment(0),
      downvotes: targetVote === 'down' ? increment(1) : increment(0),
    });
  } else {
    // Flip vote between up and down
    batch.update(voteRef, {
      voteType: targetVote,
      updatedAt: serverTimestamp(),
    });
    batch.update(postRef, {
      upvotes: targetVote === 'up' ? increment(1) : increment(-1),
      downvotes: targetVote === 'down' ? increment(1) : increment(-1),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `votes/${voteId}`);
  }
}

export async function toggleSavePost(params: {
  postId: string;
  userId: string;
  isCurrentlySaved: boolean;
}): Promise<boolean> {
  const savedId = `${params.userId}_${params.postId}`;
  const ref = doc(db, 'saved_posts', savedId);
  try {
    if (params.isCurrentlySaved) {
      await deleteDoc(ref);
      return false;
    } else {
      await setDoc(ref, {
        savedId,
        userId: params.userId,
        postId: params.postId,
        savedAt: serverTimestamp(),
      });
      return true;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `saved_posts/${savedId}`);
  }
}

export async function createComment(params: {
  postId: string;
  userId: string;
  authorUsername: string;
  authorAvatar: string;
  content: string;
}): Promise<string> {
  const commentId = createId('cmt');
  const commentRef = doc(db, 'comments', commentId);
  const postRef = doc(db, 'posts', params.postId);

  const batch = writeBatch(db);
  batch.set(commentRef, {
    commentId,
    postId: params.postId,
    userId: params.userId,
    authorUsername: params.authorUsername,
    authorAvatar: params.authorAvatar,
    content: params.content.trim().slice(0, 2000),
    upvotes: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.update(postRef, {
    commentCount: increment(1),
  });

  try {
    await batch.commit();
    return commentId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `comments/${commentId}`);
  }
}

export async function updateComment(commentId: string, content: string): Promise<void> {
  const ref = doc(db, 'comments', commentId);
  try {
    await updateDoc(ref, {
      content: content.trim().slice(0, 2000),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `comments/${commentId}`);
  }
}

export async function deleteComment(commentId: string, postId: string): Promise<void> {
  const commentRef = doc(db, 'comments', commentId);
  const postRef = doc(db, 'posts', postId);
  const batch = writeBatch(db);
  batch.delete(commentRef);
  batch.update(postRef, {
    commentCount: increment(-1),
  });
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `comments/${commentId}`);
  }
}

export async function toggleCommentVote(params: {
  commentId: string;
  userId: string;
  isVoted: boolean;
}): Promise<void> {
  const voteId = `${params.commentId}_${params.userId}`;
  const voteRef = doc(db, 'comment_votes', voteId);
  const commentRef = doc(db, 'comments', params.commentId);
  const batch = writeBatch(db);

  if (params.isVoted) {
    batch.delete(voteRef);
    batch.update(commentRef, { upvotes: increment(-1) });
  } else {
    batch.set(voteRef, {
      voteId,
      commentId: params.commentId,
      userId: params.userId,
      createdAt: serverTimestamp(),
    });
    batch.update(commentRef, { upvotes: increment(1) });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `comment_votes/${voteId}`);
  }
}

export async function submitReport(params: {
  reporterId: string;
  targetType: 'post' | 'comment';
  targetId: string;
  postId: string;
  reason: ReportReason;
  details: string;
}): Promise<void> {
  const reportId = createId('rpt');
  const ref = doc(collection(db, 'reports'), reportId);
  try {
    await setDoc(ref, {
      reportId,
      reporterId: params.reporterId,
      targetType: params.targetType,
      targetId: params.targetId,
      postId: params.postId,
      reason: params.reason,
      details: params.details.trim().slice(0, 500),
      status: 'pending',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `reports/${reportId}`);
  }
}

export async function populateStarterDiscussions(params: {
  userId: string;
  authorUsername: string;
  authorAvatar: string;
}): Promise<void> {
  const starters: Array<{
    communityId: CommunitySlug;
    title: string;
    description: string;
    hashtags: string[];
  }> = [
    {
      communityId: 'hostel-life',
      title: 'North Block 3rd floor Wi-Fi finally fixed — speed test update',
      description:
        'For everyone in North Block struggling with disconnects during evening lab submissions: IT replaced the corridor access point this morning. Latency dropped from 180ms to 14ms and download speeds are steady around 95 Mbps. If your wing still has dead zones, log a ticket with your floor wing number.',
      hashtags: ['#Hostel', '#CampusWiFi', '#HostelExperience'],
    },
    {
      communityId: 'mess-food',
      title: 'Honest review of the new South Mess breakfast rotation',
      description:
        'Tried the updated Tuesday and Thursday breakfast spread this week. The masala dosa and sambar are noticeably warmer now that they moved the counter closer to the kitchen, though filter coffee still runs out by 8:45 AM. Worth arriving before 8:20 if you have a 9 AM lecture.',
      hashtags: ['#MessFood', '#FoodReview', '#Cafeteria'],
    },
    {
      communityId: 'placements-internships',
      title: 'Summer internship OA breakdown & what actually helped',
      description:
        'Finished three product engineering OAs this month. Most questions focused on sliding window, graph BFS/DFS, and clean SQL joins rather than obscure dynamic programming. Practicing timed 60-minute sets and writing clean edge-case tests helped far more than memorizing solutions.',
      hashtags: ['#Placements', '#Internships', '#Interviews'],
    },
    {
      communityId: 'academics',
      title: 'CS304 Distributed Systems vs. CS312 Computer Vision — which elective?',
      description:
        'Looking for honest student feedback before add/drop closes on Friday. I am balancing two heavy core labs this semester and want an elective with clear project milestones rather than surprise pop quizzes. How manageable are the weekly assignments in both?',
      hashtags: ['#Academics', '#Electives', '#Coursework'],
    },
    {
      communityId: 'campus-facilities',
      title: 'Central Library 24/7 reading room power outlets & quiet zone tips',
      description:
        'With midterms around the corner, the third-floor quiet wing fills up by 10 AM. Pro tip: the mezzanine study booths behind the periodicals section have working power strips at every seat and stay noticeably cooler in the afternoon.',
      hashtags: ['#CampusFacilities', '#Library', '#ExamPrep'],
    },
  ];

  const batch = writeBatch(db);
  starters.forEach((item, index) => {
    const postId = `starter_${Date.now()}_${index}`;
    batch.set(doc(db, 'posts', postId), {
      postId,
      userId: params.userId,
      authorUsername: params.authorUsername,
      authorAvatar: params.authorAvatar,
      communityId: item.communityId,
      title: item.title,
      description: item.description,
      imageUrl: '',
      hashtags: item.hashtags,
      upvotes: 0,
      downvotes: 0,
      commentCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'posts');
  }
}
