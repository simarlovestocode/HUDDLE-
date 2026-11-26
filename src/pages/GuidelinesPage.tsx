import React from 'react';
import { ArrowLeft, EyeOff, Flag, MessageSquareWarning, ShieldCheck, Users } from 'lucide-react';
import { AppRoute } from '../types';

interface GuidelinesPageProps {
  onNavigate: (route: AppRoute) => void;
}

const RULES = [
  {
    icon: EyeOff,
    title: '01. Protect Student Anonymity (Zero Doxxing)',
    body: 'Never post real student names, phone numbers, personal email addresses, dorm room numbers, or identifying photos of individuals without consent. HUDDLE protects your identity—extend the same privacy to peers.',
  },
  {
    icon: MessageSquareWarning,
    title: '02. Honest Reviews Without Personal Attacks',
    body: 'Critique campus infrastructure, mess food, course rigor, and teaching styles constructively. Targeted harassment, hate speech, intimidation, or threats against students, faculty, or staff are strictly prohibited.',
  },
  {
    icon: Users,
    title: '03. Keep Conversations Relevant to Communities',
    body: 'Publish threads in the most appropriate predefined community so classmates can find reliable answers quickly. Avoid duplicate spam, promotional links, or off-topic solicitation.',
  },
  {
    icon: Flag,
    title: '04. Report Harmful Content Promptly',
    body: 'Every post and comment includes a Flag button. Reporting runs privately without revealing your anonymous handle and helps keep campus spaces safe and trustworthy.',
  },
];

export const GuidelinesPage: React.FC<GuidelinesPageProps> = ({ onNavigate }) => {
  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={() => onNavigate({ name: 'home' })}
        className="inline-flex items-center gap-2 text-xs font-medium text-[#A1A1AA] hover:text-[#F5F5F5]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to Feed</span>
      </button>

      <section className="bg-[#171719] border border-[#303035] rounded-xl p-6 space-y-2.5">
        <div className="flex items-center gap-2.5 text-[#FF5722]">
          <ShieldCheck className="w-6 h-6" />
          <h1 className="text-xl font-bold text-[#F5F5F5]">HUDDLE Community Guidelines</h1>
        </div>
        <p className="text-sm text-[#A1A1AA] leading-relaxed">
          HUDDLE exists to give college students a candid, comfortable space to discuss campus life without fear of social pressure. Follow these core principles to keep the platform constructive for everyone.
        </p>
      </section>

      <div className="space-y-3.5">
        {RULES.map((rule) => {
          const Icon = rule.icon;
          return (
            <article
              key={rule.title}
              className="bg-[#1E1E21] border border-[#303035] rounded-xl p-5 flex items-start gap-4"
            >
              <div className="w-10 h-10 rounded-lg bg-[#171719] border border-[#303035] flex items-center justify-center text-[#FF5722] shrink-0">
                <Icon className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-base font-bold text-[#F5F5F5]">{rule.title}</h2>
                <p className="text-sm text-[#A1A1AA] leading-relaxed">{rule.body}</p>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
