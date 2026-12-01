import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export const PrivacyPage: React.FC = () => (
  <div className="min-h-screen bg-[#070D15] text-[#F0F5F7] px-6 py-12">
    <div className="max-w-3xl mx-auto space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#50E79A] hover:underline"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to StudyStack</span>
      </Link>
      <h1 className="text-3xl font-semibold">Privacy Policy</h1>
      <div className="space-y-4 text-sm text-[#91A0B2] leading-relaxed">
        <p>
          StudyStack stores your personal courses, chapters, lesson links, rich-text notes, timestamped bookmarks, study timer sessions, and planner items privately under your authenticated account in Cloud Firestore.
        </p>
        <p>
          We do not download, cache, or redistribute YouTube audiovisual content. Embedded video playback is served directly through the official YouTube IFrame Player API and is subject to the{' '}
          <a
            href="https://policies.google.com/privacy"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#50E79A] hover:underline"
          >
            Google Privacy Policy
          </a>
          .
        </p>
        <p>
          You may export a full JSON copy of your personal study data or permanently delete your account and all stored records at any time from Settings.
        </p>
      </div>
    </div>
  </div>
);

export const TermsPage: React.FC = () => (
  <div className="min-h-screen bg-[#070D15] text-[#F0F5F7] px-6 py-12">
    <div className="max-w-3xl mx-auto space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#50E79A] hover:underline"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to StudyStack</span>
      </Link>
      <h1 className="text-3xl font-semibold">Terms of Service</h1>
      <div className="space-y-4 text-sm text-[#91A0B2] leading-relaxed">
        <p>
          StudyStack is a personal learning organization platform. By using embedded video lessons inside your workspace, you agree to be bound by the{' '}
          <a
            href="https://www.youtube.com/t/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#50E79A] hover:underline"
          >
            YouTube Terms of Service
          </a>
          .
        </p>
        <p>
          Study analytics in this application reflect only your own manually completed lessons, personal notes, and focus timer study sessions.
        </p>
      </div>
    </div>
  </div>
);
