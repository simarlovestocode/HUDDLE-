import React, { useState } from 'react';
import { Flag, X } from 'lucide-react';
import { ReportReason } from '../types';

interface ReportModalProps {
  open: boolean;
  targetType: 'post' | 'comment';
  loading?: boolean;
  onSubmit: (reason: ReportReason, details: string) => Promise<void>;
  onClose: () => void;
}

const REASONS: Array<{ value: ReportReason; label: string }> = [
  { value: 'harassment', label: 'Personal attack, harassment, or threats' },
  { value: 'pii_doxxing', label: 'Exposes real names, phone numbers, or private info' },
  { value: 'hate_speech', label: 'Hate speech or discriminatory content' },
  { value: 'spam', label: 'Spam, advertising, or repetitive promotion' },
  { value: 'misinformation', label: 'Deliberately false campus information' },
  { value: 'other', label: 'Other Community Guidelines violation' },
];

export const ReportModal: React.FC<ReportModalProps> = ({
  open,
  targetType,
  loading = false,
  onSubmit,
  onClose,
}) => {
  const [reason, setReason] = useState<ReportReason>('harassment');
  const [details, setDetails] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit(reason, details);
    setDetails('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-[#1E1E21] border border-[#303035] rounded-xl p-6 space-y-4"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Flag className="w-5 h-5 text-[#FF5722]" />
            <h2 id="report-modal-title" className="text-lg font-bold text-[#F5F5F5]">
              Report {targetType === 'post' ? 'Post' : 'Comment'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-[#A1A1AA] hover:text-[#F5F5F5] p-1 rounded-md transition-colors"
            aria-label="Close report dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#A1A1AA] leading-relaxed">
          Help keep HUDDLE constructive and anonymous. Reports are logged privately without revealing your identity.
        </p>

        <div className="space-y-2">
          <label className="block text-xs font-medium text-[#F5F5F5]">Reason</label>
          <div className="space-y-1.5">
            {REASONS.map((item) => (
              <label
                key={item.value}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg border text-sm cursor-pointer transition-colors ${
                  reason === item.value
                    ? 'border-[#FF5722] bg-[#FF5722]/10 text-[#F5F5F5]'
                    : 'border-[#303035] bg-[#171719] text-[#A1A1AA] hover:text-[#F5F5F5]'
                }`}
              >
                <input
                  type="radio"
                  name="reportReason"
                  value={item.value}
                  checked={reason === item.value}
                  onChange={() => setReason(item.value)}
                  className="accent-[#FF5722]"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="report-details" className="block text-xs font-medium text-[#F5F5F5]">
            Additional context (optional)
          </label>
          <textarea
            id="report-details"
            rows={3}
            maxLength={500}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Share specific details for moderation review..."
            className="w-full rounded-lg border border-[#303035] bg-[#171719] px-3 py-2 text-sm text-[#F5F5F5] placeholder:text-[#A1A1AA]/60 focus:border-[#FF5722] focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 rounded-lg border border-[#303035] bg-[#171719] text-sm font-medium text-[#F5F5F5] hover:border-[#4A4A52] transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 rounded-lg bg-[#FF5722] hover:bg-[#FF6D3F] text-sm font-semibold text-white transition-colors disabled:opacity-50"
          >
            {loading ? 'Submitting...' : 'Submit Report'}
          </button>
        </div>
      </form>
    </div>
  );
};
