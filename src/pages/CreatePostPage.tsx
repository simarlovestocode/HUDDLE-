import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ImagePlus, Loader2, ShieldCheck, Sparkles, X } from 'lucide-react';
import {
  assignCommunityFromHashtags,
  COMMUNITIES,
  COMMUNITY_MAP,
  getAvatarSrc,
} from '../data/communities';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { createPost, updatePost } from '../services/huddleService';
import { AppRoute, CommunitySlug } from '../types';
import { detectFacesInFile } from '../utils/faceDetection';
import { checkContentSafety, compressImageToDataUrl, normalizeHashtags } from '../utils/safety';
import { CommunityIcon } from '../components/CommunityIcon';

interface CreatePostPageProps {
  editPostId?: string;
  preselectedCommunity?: CommunitySlug;
  onNavigate: (route: AppRoute) => void;
  onToast: (msg: string) => void;
}

export const CreatePostPage: React.FC<CreatePostPageProps> = ({
  editPostId,
  preselectedCommunity,
  onNavigate,
  onToast,
}) => {
  const { user, publicProfile } = useAuth();
  const { posts } = useData();

  const existingPost = editPostId ? posts.find((p) => p.postId === editPostId) : undefined;
  const isEditMode = Boolean(editPostId);

  const initialHashtags = existingPost?.hashtags?.length
    ? existingPost.hashtags.join(' ')
    : preselectedCommunity
    ? COMMUNITY_MAP[preselectedCommunity].suggestedHashtags[0] || ''
    : '';

  const [title, setTitle] = useState(existingPost?.title || '');
  const [description, setDescription] = useState(existingPost?.description || '');
  const [hashtagInput, setHashtagInput] = useState(initialHashtags);
  const [imageUrl, setImageUrl] = useState(existingPost?.imageUrl || '');
  const [imageChecking, setImageChecking] = useState(false);
  const [imageStatusMsg, setImageStatusMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (existingPost) {
      setTitle(existingPost.title);
      setDescription(existingPost.description);
      setHashtagInput((existingPost.hashtags || []).join(' '));
      setImageUrl(existingPost.imageUrl || '');
    }
  }, [existingPost]);

  const currentHashtags = useMemo(() => normalizeHashtags(hashtagInput), [hashtagInput]);
  const assignment = useMemo(
    () => assignCommunityFromHashtags(currentHashtags),
    [currentHashtags]
  );
  const assignedCommunity = COMMUNITY_MAP[assignment.communityId];

  if (!user || !publicProfile) {
    return (
      <div className="bg-[#1E1E21] border border-[#303035] rounded-xl p-8 text-center space-y-4">
        <h1 className="text-xl font-bold text-[#F5F5F5]">Sign in to post anonymously</h1>
        <p className="text-sm text-[#A1A1AA] max-w-md mx-auto">
          You must authenticate before publishing a post. Your real name and email are never shown on your posts.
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

  if (isEditMode && existingPost && existingPost.userId !== user.uid) {
    return (
      <div className="bg-[#1E1E21] border border-[#303035] rounded-xl p-8 text-center space-y-3">
        <h1 className="text-lg font-bold text-[#F5F5F5]">Permission Denied</h1>
        <p className="text-sm text-[#A1A1AA]">You can only edit posts you created.</p>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'home' })}
          className="px-4 py-2 rounded-lg bg-[#FF5722] text-white text-sm font-semibold"
        >
          Return Home
        </button>
      </div>
    );
  }

  const handleToggleSuggestedTag = (tag: string) => {
    const cleanTag = tag.startsWith('#') ? tag : `#${tag}`;
    if (currentHashtags.includes(cleanTag)) {
      const next = currentHashtags.filter((t) => t !== cleanTag);
      setHashtagInput(next.join(' '));
    } else if (currentHashtags.length < 8) {
      setHashtagInput([...currentHashtags, cleanTag].join(' '));
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError(null);
    setImageStatusMsg(null);
    setImageChecking(true);

    try {
      const faceResult = await detectFacesInFile(file);
      if (faceResult.hasFaces) {
        setError('Images containing faces cannot be posted to protect student anonymity.');
        return;
      }

      const compressed = await compressImageToDataUrl(file);
      setImageUrl(compressed);
      setImageStatusMsg('No faces detected. Image ready to attach.');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to process image right now. Please try again.'
      );
    } finally {
      setImageChecking(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();

    if (trimmedTitle.length < 5) {
      setError('Title must be at least 5 characters.');
      return;
    }
    if (trimmedDesc.length < 10) {
      setError('Description must be at least 10 characters.');
      return;
    }

    const titleSafety = checkContentSafety(trimmedTitle);
    if (!titleSafety.ok) {
      setError(titleSafety.reason || 'Title violates safety rules.');
      return;
    }
    const bodySafety = checkContentSafety(trimmedDesc);
    if (!bodySafety.ok) {
      setError(bodySafety.reason || 'Description violates safety rules.');
      return;
    }

    setSubmitting(true);
    try {
      const tags = normalizeHashtags(hashtagInput);
      const { communityId } = assignCommunityFromHashtags(tags);

      if (isEditMode && editPostId) {
        await updatePost(editPostId, {
          communityId,
          title: trimmedTitle,
          description: trimmedDesc,
          imageUrl,
          hashtags: tags,
        });
        onToast('Post updated.');
        onNavigate({ name: 'post', postId: editPostId });
      } else {
        const newId = await createPost({
          userId: user.uid,
          authorUsername: publicProfile.anonymousUsername,
          authorAvatar: publicProfile.avatar,
          communityId,
          title: trimmedTitle,
          description: trimmedDesc,
          imageUrl,
          hashtags: tags,
        });
        onToast(`Anonymous post published to ${COMMUNITY_MAP[communityId].name}.`);
        onNavigate({ name: 'post', postId: newId });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save post.');
    } finally {
      setSubmitting(false);
    }
  };

  const quickTags = COMMUNITIES.map((c) => c.suggestedHashtags[0]);

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => onNavigate({ name: 'home' })}
        className="inline-flex items-center gap-2 text-xs font-medium text-[#A1A1AA] hover:text-[#F5F5F5]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Feed</span>
      </button>

      <form
        onSubmit={handleSubmit}
        className="bg-[#1E1E21] border border-[#303035] rounded-xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#303035]">
          <div>
            <h1 className="text-xl font-bold text-[#F5F5F5]">
              {isEditMode ? 'Edit Anonymous Post' : 'Create Anonymous Post'}
            </h1>
            <p className="text-xs text-[#A1A1AA] mt-1">
              Your real identity stays hidden. Community placement is matched automatically from your hashtags.
            </p>
          </div>
          <div className="flex items-center gap-2 bg-[#171719] border border-[#303035] rounded-lg px-3 py-1.5 shrink-0 self-start">
            <img
              src={getAvatarSrc(publicProfile.avatar)}
              alt={publicProfile.anonymousUsername}
              referrerPolicy="no-referrer"
              className="w-6 h-6 rounded-full object-cover"
            />
            <span className="text-xs font-semibold text-[#F5F5F5]">
              {publicProfile.anonymousUsername}
            </span>
          </div>
        </div>

        {/* Title */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="post-title" className="block text-xs font-semibold text-[#F5F5F5]">
              Post Title
            </label>
            <span className="text-[11px] font-mono tabular-nums text-[#A1A1AA]">
              {title.length}/160
            </span>
          </div>
          <input
            id="post-title"
            type="text"
            required
            minLength={5}
            maxLength={160}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Summarize your topic, question, or campus review clearly..."
            className="w-full rounded-lg border border-[#303035] bg-[#171719] px-3.5 py-2.5 text-sm text-[#F5F5F5] placeholder:text-[#A1A1AA]/60 focus:border-[#FF5722] focus:outline-none"
          />
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="post-desc" className="block text-xs font-semibold text-[#F5F5F5]">
              Description
            </label>
            <span className="text-[11px] font-mono tabular-nums text-[#A1A1AA]">
              {description.length}/5000
            </span>
          </div>
          <textarea
            id="post-desc"
            required
            minLength={10}
            maxLength={5000}
            rows={6}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Share details, context, pros/cons, or tips. Avoid sharing real student names, phone numbers, emails, or unverified accusations."
            className="w-full rounded-lg border border-[#303035] bg-[#171719] px-3.5 py-2.5 text-sm text-[#F5F5F5] placeholder:text-[#A1A1AA]/60 focus:border-[#FF5722] focus:outline-none"
          />
        </div>

        {/* Hashtags & Live Community Assignment Preview */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label htmlFor="post-tags" className="block text-xs font-semibold text-[#F5F5F5]">
              Hashtags (up to 8 — routes your post automatically)
            </label>
            <span className="text-[11px] font-mono tabular-nums text-[#A1A1AA]">
              {currentHashtags.length}/8
            </span>
          </div>
          <input
            id="post-tags"
            type="text"
            value={hashtagInput}
            onChange={(e) => setHashtagInput(e.target.value)}
            placeholder="#Hostel #MessFood #Placements #Exams"
            className="w-full rounded-lg border border-[#303035] bg-[#171719] px-3.5 py-2.5 text-sm text-[#F5F5F5] placeholder:text-[#A1A1AA]/60 focus:border-[#FF5722] focus:outline-none"
          />

          {/* Live Community Preview */}
          <div className="rounded-lg border border-[#303035] bg-[#171719] p-3.5 flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-[#1E1E21] border border-[#303035] flex items-center justify-center text-[#FF5722] shrink-0">
              <CommunityIcon iconName={assignedCommunity.iconName} className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs text-[#A1A1AA]">
                This post will go to:{' '}
                <strong className="text-[#F5F5F5] font-semibold">{assignedCommunity.name}</strong>
              </div>
              <div className="text-[11px] text-[#A1A1AA] mt-0.5">
                {assignment.matchedTags.length > 0
                  ? `Matched hashtags: ${assignment.matchedTags.join(', ')}`
                  : 'No community-specific hashtags matched yet — defaults to General Discussions.'}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs text-[#A1A1AA]">
              <Sparkles className="w-3.5 h-3.5 text-[#FF5722]" />
              <span>Quick topic hashtags (click to toggle):</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {Array.from(new Set([...assignedCommunity.suggestedHashtags, ...quickTags])).map(
                (tag) => {
                  const selected = currentHashtags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleToggleSuggestedTag(tag)}
                      className={`px-2.5 py-1 rounded-md border text-xs font-medium transition-colors ${
                        selected
                          ? 'border-[#FF5722] bg-[#FF5722]/15 text-[#FF5722]'
                          : 'border-[#303035] bg-[#171719] text-[#A1A1AA] hover:text-[#F5F5F5]'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                }
              )}
            </div>
          </div>
        </div>

        {/* Image Upload Only (Scanned for Faces) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-xs font-semibold text-[#F5F5F5]">
              Image Upload (optional)
            </label>
            <span className="inline-flex items-center gap-1 text-[11px] text-[#A1A1AA]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#FF5722]" />
              <span>Scanned locally for faces</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label
              className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#303035] bg-[#171719] hover:border-[#FF5722] text-xs font-medium text-[#F5F5F5] cursor-pointer transition-colors ${
                imageChecking ? 'opacity-60 pointer-events-none' : ''
              }`}
            >
              {imageChecking ? (
                <Loader2 className="w-4 h-4 text-[#FF5722] animate-spin" />
              ) : (
                <ImagePlus className="w-4 h-4 text-[#FF5722]" />
              )}
              <span>{imageChecking ? 'Checking image…' : 'Upload Image'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
                disabled={imageChecking}
              />
            </label>

            {imageStatusMsg && !error && (
              <span className="text-xs text-[#A1A1AA]">{imageStatusMsg}</span>
            )}
          </div>

          {imageUrl && (
            <div className="relative rounded-lg overflow-hidden border border-[#303035] bg-[#171719]">
              <img
                src={imageUrl}
                alt="Attachment preview"
                referrerPolicy="no-referrer"
                className="w-full max-h-72 object-cover"
              />
              <button
                type="button"
                onClick={() => {
                  setImageUrl('');
                  setImageStatusMsg(null);
                }}
                className="absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-black/75 text-white hover:bg-black"
                aria-label="Remove attached image"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-300">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#303035]">
          <button
            type="button"
            onClick={() => onNavigate({ name: 'home' })}
            className="px-4 py-2.5 rounded-lg border border-[#303035] bg-[#171719] text-sm font-medium text-[#F5F5F5]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || imageChecking}
            className="px-5 py-2.5 rounded-lg bg-[#FF5722] hover:bg-[#FF6D3F] text-white text-sm font-semibold transition-colors disabled:opacity-50"
          >
            {submitting
              ? isEditMode
                ? 'Saving...'
                : 'Publishing...'
              : isEditMode
              ? 'Save Changes'
              : 'Publish Anonymously'}
          </button>
        </div>
      </form>
    </div>
  );
};
