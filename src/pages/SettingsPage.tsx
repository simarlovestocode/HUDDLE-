import React, { useEffect, useState } from 'react';
import { KeyRound, Mail, RefreshCw, ShieldAlert, Trash2 } from 'lucide-react';
import { AVATAR_OPTIONS, generateAnonymousIdentity } from '../data/communities';
import { useAuth } from '../contexts/AuthContext';
import { AppRoute } from '../types';
import { ConfirmModal } from '../components/ConfirmModal';

interface SettingsPageProps {
  onNavigate: (route: AppRoute) => void;
  onToast: (msg: string) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ onNavigate, onToast }) => {
  const {
    user,
    publicProfile,
    privateProfile,
    saveProfileUpdates,
    updateAccountEmail,
    sendPasswordReset,
    deleteAccount,
    logout,
  } = useAuth();

  const [username, setUsername] = useState(publicProfile?.anonymousUsername || '');
  const [avatar, setAvatar] = useState(publicProfile?.avatar || AVATAR_OPTIONS[0].id);
  const [bio, setBio] = useState(publicProfile?.bio || '');
  const [emailInput, setEmailInput] = useState(privateProfile?.email || user?.email || '');

  const [savingIdentity, setSavingIdentity] = useState(false);
  const [savingEmail, setSavingEmail] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (publicProfile) {
      setUsername(publicProfile.anonymousUsername);
      setAvatar(publicProfile.avatar);
      setBio(publicProfile.bio);
    }
    if (privateProfile || user) {
      setEmailInput(privateProfile?.email || user?.email || '');
    }
  }, [publicProfile, privateProfile, user]);

  if (!user || !publicProfile) {
    return (
      <div className="bg-[#1E1E21] border border-[#303035] rounded-xl p-8 text-center space-y-4">
        <h1 className="text-xl font-bold text-[#F5F5F5]">Account Settings</h1>
        <p className="text-sm text-[#A1A1AA]">
          Sign in to customize your anonymous cartoon avatar, handle, and account preferences.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'auth' })}
          className="px-5 py-2.5 rounded-lg bg-[#FF5722] text-white text-sm font-semibold"
        >
          Sign In / Register
        </button>
      </div>
    );
  }

  const handleRandomizeHandle = () => {
    const generated = generateAnonymousIdentity();
    setUsername(generated.anonymousUsername);
    setAvatar(generated.avatar);
  };

  const handleSaveIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = username.trim();
    if (!/^[a-zA-Z0-9_]{3,32}$/.test(trimmed)) {
      setError('Anonymous username must be 3–32 characters using only letters, numbers, and underscores.');
      return;
    }
    setSavingIdentity(true);
    try {
      await saveProfileUpdates({
        anonymousUsername: trimmed,
        avatar,
        bio: bio.trim(),
      });
      onToast('Anonymous identity saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update identity.');
    } finally {
      setSavingIdentity(false);
    }
  };

  const handleSaveEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavingEmail(true);
    try {
      await updateAccountEmail(emailInput);
      onToast('Account email updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update email.');
    } finally {
      setSavingEmail(false);
    }
  };

  const handleSendPasswordReset = async () => {
    const targetEmail = privateProfile?.email || user.email;
    if (!targetEmail) return;
    setSendingReset(true);
    const ok = await sendPasswordReset(targetEmail);
    setSendingReset(false);
    if (ok) {
      onToast(`Password reset email sent to ${targetEmail}.`);
    } else {
      setError('Could not send password reset email for this sign-in method.');
    }
  };

  const handleDeleteAccount = async () => {
    setDeletingAccount(true);
    setError(null);
    try {
      await deleteAccount();
      setConfirmDeleteOpen(false);
      onToast('Your account has been permanently deleted.');
      onNavigate({ name: 'home' });
    } catch (err) {
      setConfirmDeleteOpen(false);
      setError(err instanceof Error ? err.message : 'Account deletion failed.');
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="bg-[#171719] border border-[#303035] rounded-xl p-5">
        <h1 className="text-xl font-bold text-[#F5F5F5]">Settings & Anonymity</h1>
        <p className="text-xs sm:text-sm text-[#A1A1AA] mt-1">
          Manage your cartoon mascot, anonymous handle, bio, and private account credentials.
        </p>
      </section>

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-300">
          {error}
        </div>
      )}

      {/* Anonymous Identity Form */}
      <form
        onSubmit={handleSaveIdentity}
        className="bg-[#1E1E21] border border-[#303035] rounded-xl p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-[#F5F5F5]">Anonymous Identity</h2>
          <button
            type="button"
            onClick={handleRandomizeHandle}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#303035] bg-[#171719] hover:border-[#FF5722] text-xs font-medium text-[#F5F5F5] transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#FF5722]" />
            <span>Randomize</span>
          </button>
        </div>

        {/* Cartoon Avatar Picker */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold text-[#F5F5F5]">
            Choose Cartoon Avatar
          </label>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {AVATAR_OPTIONS.map((opt) => {
              const selected = avatar === opt.id || avatar === opt.src;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAvatar(opt.id)}
                  className={`flex flex-col items-center gap-1.5 p-2.5 rounded-xl border transition-colors ${
                    selected
                      ? 'border-[#FF5722] bg-[#FF5722]/15'
                      : 'border-[#303035] bg-[#171719] hover:border-[#4A4A52]'
                  }`}
                >
                  <img
                    src={opt.src}
                    alt={opt.label}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-full object-cover"
                  />
                  <span className="text-[11px] font-medium text-[#F5F5F5] truncate max-w-full">
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="settings-username" className="block text-xs font-semibold text-[#F5F5F5]">
            Anonymous Username
          </label>
          <input
            id="settings-username"
            type="text"
            minLength={3}
            maxLength={32}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full rounded-lg border border-[#303035] bg-[#171719] px-3.5 py-2.5 text-sm text-[#F5F5F5] focus:border-[#FF5722] focus:outline-none"
          />
          <p className="text-[11px] text-[#A1A1AA]">
            Letters, numbers, and underscores only. Never use your real name.
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label htmlFor="settings-bio" className="block text-xs font-semibold text-[#F5F5F5]">
              Bio
            </label>
            <span className="text-[11px] font-mono tabular-nums text-[#A1A1AA]">
              {bio.length}/300
            </span>
          </div>
          <textarea
            id="settings-bio"
            rows={3}
            maxLength={300}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full rounded-lg border border-[#303035] bg-[#171719] px-3.5 py-2.5 text-sm text-[#F5F5F5] focus:border-[#FF5722] focus:outline-none"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingIdentity}
            className="px-4 py-2 rounded-lg bg-[#FF5722] hover:bg-[#FF6D3F] text-white text-xs font-semibold transition-colors disabled:opacity-50"
          >
            {savingIdentity ? 'Saving...' : 'Save Identity'}
          </button>
        </div>
      </form>

      {/* Account Email & Security */}
      <form
        onSubmit={handleSaveEmail}
        className="bg-[#1E1E21] border border-[#303035] rounded-xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Mail className="w-4 h-4 text-[#FF5722]" />
          <h2 className="text-base font-bold text-[#F5F5F5]">Private Account & Security</h2>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="settings-email" className="block text-xs font-semibold text-[#F5F5F5]">
            Account Email (Private)
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              id="settings-email"
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              className="flex-1 rounded-lg border border-[#303035] bg-[#171719] px-3.5 py-2.5 text-sm text-[#F5F5F5] focus:border-[#FF5722] focus:outline-none"
            />
            <button
              type="submit"
              disabled={savingEmail}
              className="px-4 py-2.5 rounded-lg border border-[#303035] bg-[#171719] hover:border-[#FF5722] text-xs font-semibold text-[#F5F5F5] transition-colors shrink-0"
            >
              {savingEmail ? 'Updating...' : 'Update Email'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#303035]">
          <button
            type="button"
            onClick={handleSendPasswordReset}
            disabled={sendingReset}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#303035] bg-[#171719] hover:border-[#4A4A52] text-xs font-medium text-[#F5F5F5]"
          >
            <KeyRound className="w-3.5 h-3.5 text-[#FF5722]" />
            <span>{sendingReset ? 'Sending...' : 'Send Password Reset Email'}</span>
          </button>

          <button
            type="button"
            onClick={() => void logout()}
            className="px-3.5 py-2 rounded-lg border border-[#303035] bg-[#171719] text-xs font-medium text-[#A1A1AA] hover:text-[#F5F5F5]"
          >
            Log Out
          </button>
        </div>
      </form>

      {/* Danger Zone */}
      <section className="bg-[#1E1E21] border border-red-500/35 rounded-xl p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2 text-red-400">
          <ShieldAlert className="w-4 h-4" />
          <h2 className="text-base font-bold">Delete Account</h2>
        </div>
        <p className="text-xs text-[#A1A1AA] leading-relaxed">
          Permanently remove your HUDDLE account, anonymous profile, posts, comments, votes, saved posts, and reports, and update affected discussion counters. This cannot be undone.
        </p>
        <button
          type="button"
          onClick={() => setConfirmDeleteOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete My Account</span>
        </button>
      </section>

      <ConfirmModal
        open={confirmDeleteOpen}
        title="Delete HUDDLE Account"
        description="Are you sure you want to permanently delete your account along with all of your posts, comments, votes, saved posts, and reports? This action cannot be undone."
        confirmLabel="Delete Permanently"
        loading={deletingAccount}
        onConfirm={handleDeleteAccount}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  );
};
