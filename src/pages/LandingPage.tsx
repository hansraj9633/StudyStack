import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, Clock, FileText, Play } from 'lucide-react';
import { AuthModal } from '../components/AuthModal';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { useWorkspace } from '../context/WorkspaceContext';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { enterDemoWorkspace } = useWorkspace();
  const [authOpen, setAuthOpen] = useState(false);

  const handleOpenWorkspace = () => {
    enterDemoWorkspace();
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-[#070D15] text-[#F0F5F7]">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8 border-b border-[#253241]">
        <a href="/" className="text-lg font-semibold tracking-tight text-[#F0F5F7] whitespace-nowrap shrink-0">
          StudyStack
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#91A0B2]" aria-label="Primary">
          <a href="#features" className="hover:text-[#F0F5F7] transition-colors whitespace-nowrap shrink-0">
            Features
          </a>
          <a href="#workflow" className="hover:text-[#F0F5F7] transition-colors whitespace-nowrap shrink-0">
            How It Works
          </a>
          <a href="#workspace-preview" className="hover:text-[#F0F5F7] transition-colors whitespace-nowrap shrink-0">
            Learning Room
          </a>
          <Link to="/privacy" className="hover:text-[#F0F5F7] transition-colors whitespace-nowrap shrink-0">
            Privacy
          </Link>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => setAuthOpen(true)}
            className="px-4 py-2 rounded-xl bg-[#50E79A] text-[#070D15] text-xs font-semibold hover:bg-[#35D9B9] transition-colors whitespace-nowrap shrink-0"
          >
            Sign In
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6">
        {/* Hero Split */}
        <section className="py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <p className="text-xs font-medium text-[#50E79A]">
              Personal video learning platform · Web &amp; PWA
            </p>
            <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.12] text-[#F0F5F7] [text-wrap:balance]">
              One workspace. All your learning.
            </h1>
            <p className="text-base text-[#91A0B2] leading-relaxed max-w-xl">
              Bring educational YouTube videos into one organized study environment. Structure personal courses, write timestamped notes beside the official player, and track steady daily progress across devices.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#50E79A] text-[#070D15] text-sm font-semibold hover:bg-[#35D9B9] transition-colors whitespace-nowrap"
              >
                <span>Start Learning Free</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleOpenWorkspace}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#253241] bg-[#111B28] text-sm font-medium text-[#F0F5F7] hover:bg-[#172231] transition-colors whitespace-nowrap"
              >
                <Play className="w-4 h-4 text-[#50E79A]" />
                <span>Try Interactive Workspace</span>
              </button>
              <PWAInstallButton variant="compact" />
            </div>

            <div className="pt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#91A0B2]">
              <span>Official YouTube embed</span>
              <span aria-hidden="true">·</span>
              <span>Cloud Firestore sync</span>
              <span aria-hidden="true">·</span>
              <span>Dark &amp; Light modes</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-[#253241] bg-[#111B28] relative">
              <img
                src="/src/assets/images/hero_study_workspace_1796113351935.jpg"
                alt="Student studying structural mechanics video lecture in StudyStack"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 p-5 pt-10 bg-gradient-to-t from-[#070D15] via-[#070D15]/85 to-transparent">
                <p className="text-xs font-medium text-[#50E79A]">
                  Continue Learning · RCC Design
                </p>
                <p className="text-sm font-semibold text-[#F0F5F7] mt-0.5">
                  Chapter 2 · Limit State Method — Timestamped notes &amp; progress synced
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities Bento Grid */}
        <section id="features" className="py-12 border-t border-[#253241] space-y-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#F0F5F7]">
              Built for systematic video study
            </h2>
            <p className="text-sm text-[#91A0B2]">
              Replace scattered browser tabs and disconnected notebooks with a single structured learning room.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="md:col-span-2 rounded-2xl border border-[#253241] bg-[#111B28] p-6 space-y-4">
              <div className="flex items-center gap-3 text-[#50E79A]">
                <BookOpen className="w-5 h-5" />
                <h3 className="text-base font-semibold text-[#F0F5F7]">
                  Personal Course &amp; Chapter Architecture
                </h3>
              </div>
              <p className="text-sm text-[#91A0B2] leading-relaxed">
                Group individual YouTube lectures into courses, chapters, and ordered lessons—whether you are preparing for competitive engineering exams, learning machine learning, or mastering CAD.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
                <div className="rounded-xl bg-[#172231] border border-[#253241] p-3.5">
                  <div className="font-semibold text-[#F0F5F7]">Chapter 1: Introduction</div>
                  <div className="text-[#50E79A] mt-1 font-mono">3 / 3 completed</div>
                </div>
                <div className="rounded-xl bg-[#172231] border border-[#253241] p-3.5">
                  <div className="font-semibold text-[#F0F5F7]">Chapter 2: Design Methods</div>
                  <div className="text-[#35D9B9] mt-1 font-mono">In progress</div>
                </div>
                <div className="rounded-xl bg-[#172231] border border-[#253241] p-3.5">
                  <div className="font-semibold text-[#F0F5F7]">Chapter 3: Beam Design</div>
                  <div className="text-[#91A0B2] mt-1 font-mono">Queued next</div>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#253241] bg-[#111B28] p-6 space-y-4">
              <div className="flex items-center gap-3 text-[#50E79A]">
                <FileText className="w-5 h-5" />
                <h3 className="text-base font-semibold text-[#F0F5F7]">
                  Smart Notes &amp; Timestamps
                </h3>
              </div>
              <p className="text-sm text-[#91A0B2] leading-relaxed">
                Write formatted notes with autosave and pin exact moments in any lecture. Click a saved timestamp to jump straight back to that explanation.
              </p>
              <div className="space-y-2 pt-1 text-xs">
                <div className="flex items-center justify-between py-2 border-b border-[#253241]">
                  <span className="text-[#F0F5F7] truncate">Characteristic strength</span>
                  <span className="font-mono text-[#50E79A] ml-2">04:32</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-[#F0F5F7] truncate">Partial safety factor</span>
                  <span className="font-mono text-[#50E79A] ml-2">12:18</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#253241] bg-[#111B28] p-6 space-y-3">
              <div className="flex items-center gap-3 text-[#35D9B9]">
                <Clock className="w-5 h-5" />
                <h3 className="text-base font-semibold text-[#F0F5F7]">
                  Focus Timer &amp; Daily Goals
                </h3>
              </div>
              <p className="text-sm text-[#91A0B2] leading-relaxed">
                Run Quick Study (25/5), Deep Focus (50/10), or custom Pomodoro blocks linked directly to your active course and daily study target.
              </p>
            </div>

            <div className="md:col-span-2 rounded-2xl border border-[#253241] bg-[#111B28] p-6 space-y-3">
              <div className="flex items-center gap-3 text-[#50E79A]">
                <CheckCircle2 className="w-5 h-5" />
                <h3 className="text-base font-semibold text-[#F0F5F7]">
                  Honest Progress Tracking &amp; Study Planner
                </h3>
              </div>
              <p className="text-sm text-[#91A0B2] leading-relaxed">
                Track completed lessons, focus session history, daily streaks, and weekly study schedules in one place—while keeping the official YouTube embedded player and its controls intact.
              </p>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="workflow" className="py-12 border-t border-[#253241] space-y-8">
          <h2 className="text-2xl font-semibold tracking-tight text-[#F0F5F7]">
            How your study workflow works
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                step: '01. Create a Course',
                desc: 'Define a subject, study goal, and chapter outline for your semester or certification.',
              },
              {
                step: '02. Add Video Links',
                desc: 'Paste YouTube lesson URLs into chapters and arrange them in the exact order you want to study.',
              },
              {
                step: '03. Study in the Room',
                desc: 'Watch the official embedded player alongside your rich-text notes and timestamped bookmarks.',
              },
              {
                step: '04. Track & Continue',
                desc: 'Log focus sessions, mark lessons complete, and pick up right where you left off on any device.',
              },
            ].map((item) => (
              <div key={item.step} className="rounded-2xl border border-[#253241] bg-[#111B28] p-5 space-y-2">
                <h3 className="text-sm font-semibold text-[#50E79A]">{item.step}</h3>
                <p className="text-xs text-[#91A0B2] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Learning Room Structural Preview */}
        <section id="workspace-preview" className="py-12 border-t border-[#253241]">
          <div className="rounded-2xl border border-[#253241] bg-[#111B28] p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="text-xl sm:text-2xl font-semibold text-[#F0F5F7]">
                Ready to organize your video lessons?
              </h2>
              <p className="text-sm text-[#91A0B2]">
                Sign in with Google or explore the interactive local workspace immediately with sample courses preloaded.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleOpenWorkspace}
                className="px-5 py-2.5 rounded-xl bg-[#50E79A] text-[#070D15] text-sm font-semibold hover:bg-[#35D9B9] transition-colors whitespace-nowrap"
              >
                Open Learning Dashboard
              </button>
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="px-5 py-2.5 rounded-xl border border-[#253241] bg-[#172231] text-sm font-medium text-[#F0F5F7] hover:bg-[#1e2c3f] transition-colors whitespace-nowrap"
              >
                Sign In / Sync Cloud
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="max-w-7xl mx-auto px-6 py-8 border-t border-[#253241] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#91A0B2]">
        <div>
          <span className="font-semibold text-[#F0F5F7]">StudyStack</span>
          <span className="mx-2" aria-hidden="true">·</span>
          <span>Embedded playback powered by official YouTube Player</span>
        </div>
        <div className="flex items-center gap-5">
          <Link to="/terms" className="hover:text-[#F0F5F7] transition-colors">
            Terms of Service
          </Link>
          <Link to="/privacy" className="hover:text-[#F0F5F7] transition-colors">
            Privacy Policy
          </Link>
          <a
            href="https://www.youtube.com/t/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-[#F0F5F7] transition-colors"
          >
            YouTube Terms
          </a>
        </div>
      </footer>

      <AuthModal
        isOpen={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={() => navigate('/dashboard')}
      />
    </div>
  );
};
