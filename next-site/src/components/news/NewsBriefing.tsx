"use client";

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  ExternalLink,
  Headphones,
  History,
  LogIn,
  LogOut,
  MessageSquarePlus,
  Newspaper,
  Plus,
  RefreshCw,
  RotateCcw,
  Rss,
  Save,
  Settings,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Volume2,
} from 'lucide-react';
import {
  api,
  apiUrl,
  tagColor,
  type CurrentUser,
  type DigestFrequency,
  type FeedbackEntry,
  type FeedbackSentiment,
  type FeedSource,
  type NewsDigest,
  type NewsProfile,
  type ProfileRevision,
} from './api';
import { VoiceLiveDiscussion } from './VoiceLiveDiscussion';

type Tab = 'briefing' | 'settings';
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function NewsBriefing() {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [tab, setTab] = useState<Tab>('briefing');
  const [digests, setDigests] = useState<NewsDigest[]>([]);
  const [selectedDigestId, setSelectedDigestId] = useState<string | null>(null);
  const [deletingDigestId, setDeletingDigestId] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string>('');
  const [showScript, setShowScript] = useState(false);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [rssCopied, setRssCopied] = useState(false);

  const [profile, setProfile] = useState<NewsProfile | null>(null);
  const [revisions, setRevisions] = useState<ProfileRevision[]>([]);
  const [feeds, setFeeds] = useState<FeedSource[]>([]);
  const [feedbackList, setFeedbackList] = useState<FeedbackEntry[]>([]);
  const [previewAudioUrl, setPreviewAudioUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [digestFeedbackText, setDigestFeedbackText] = useState('');
  const [digestFeedbackSentiment, setDigestFeedbackSentiment] = useState<FeedbackSentiment>('ToneAdjustment');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  const [newFeedName, setNewFeedName] = useState('');
  const [newFeedUrl, setNewFeedUrl] = useState('');
  const [newFeedCategory, setNewFeedCategory] = useState('Tech & AI');

  const loadPublic = useCallback(async () => {
    setLoading(true);
    try {
      const list = await api.getDigests();
      setDigests(list);
      const urlDigest = new URLSearchParams(window.location.search).get('digest');
      if (urlDigest && list.some((d) => d.id === urlDigest)) {
        setSelectedDigestId(urlDigest);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const loadPrivate = useCallback(async () => {
    const [p, revs, fds, fbs] = await Promise.all([
      api.getProfile(),
      api.getRevisions(),
      api.getFeeds(),
      api.getFeedback(),
    ]);
    setProfile(p);
    setRevisions(revs);
    setFeeds(fds);
    setFeedbackList(fbs);
  }, []);

  useEffect(() => {
    loadPublic();
    api
      .getMe()
      .then((me) => {
        setUser(me);
        return loadPrivate();
      })
      .catch(() => setUser(null));
  }, [loadPublic, loadPrivate]);

  const hasGenerating = digests.some((d) => d.status === 'Generating');
  useEffect(() => {
    if (!hasGenerating) return;
    const timer = window.setInterval(() => {
      api.getDigests().then((list) => setDigests(list)).catch(() => {});
    }, 4000);
    return () => window.clearInterval(timer);
  }, [hasGenerating]);

  const activeDigest = useMemo(
    () => (selectedDigestId ? digests.find((d) => d.id === selectedDigestId) ?? null : null),
    [digests, selectedDigestId]
  );

  function openDigest(id: string) {
    setSelectedDigestId(id);
    setSelectedTag('');
    setShowScript(false);
    const url = new URL(window.location.href);
    url.searchParams.set('digest', id);
    window.history.replaceState({}, '', url.toString());
  }

  function closeDigest() {
    setSelectedDigestId(null);
    setSelectedTag('');
    setShowScript(false);
    const url = new URL(window.location.href);
    url.searchParams.delete('digest');
    window.history.replaceState({}, '', url.toString());
  }

  async function handleDeleteDigest(digest: NewsDigest) {
    if (!window.confirm(`Delete "${digest.title}" (${digest.editionDate})? This also removes its audio and stories.`)) {
      return;
    }
    setDeletingDigestId(digest.id);
    try {
      await api.deleteDigest(digest.id);
      setDigests((prev) => prev.filter((d) => d.id !== digest.id));
      if (selectedDigestId === digest.id) {
        closeDigest();
      }
      setToast(`Deleted "${digest.title}".`);
    } catch (err) {
      setToast(err instanceof Error ? `Delete failed: ${err.message}` : 'Delete failed');
    } finally {
      setDeletingDigestId(null);
    }
  }

  const allTags = useMemo(() => {
    if (!activeDigest) return [];
    const set = new Set<string>();
    activeDigest.stories.forEach((s) => s.tags.forEach((t) => set.add(t)));
    return Array.from(set).sort();
  }, [activeDigest]);

  const filteredStories = useMemo(() => {
    if (!activeDigest) return [];
    if (!selectedTag) return activeDigest.stories;
    return activeDigest.stories.filter((s) =>
      s.tags.some((t) => t.toLowerCase() === selectedTag.toLowerCase())
    );
  }, [activeDigest, selectedTag]);

  async function copyRss() {
    const rssUrl = `${window.location.origin}${apiUrl('/rss.xml')}`;
    await navigator.clipboard.writeText(rssUrl);
    setRssCopied(true);
    setTimeout(() => setRssCopied(false), 2000);
  }

  async function handleGenerate() {
    setGenerating(true);
    setToast(null);
    try {
      const queued = await api.generateDigest();
      await loadPublic();
      closeDigest();
      setTab('briefing');
      setToast(`Briefing generation started for ${queued.editionDate} — this page will update automatically once stories and audio are ready.`);
    } catch (err) {
      setToast(err instanceof Error ? `Generation error: ${err.message}` : 'Generation failed');
    } finally {
      setGenerating(false);
    }
  }

  async function handleQuickFeedback(
    sentiment: FeedbackSentiment,
    comment: string,
    newsDigestId?: string,
    newsStoryId?: string
  ) {
    setSubmittingFeedback(true);
    try {
      const res = await api.submitFeedback({ newsDigestId, newsStoryId, sentiment, comment });
      setToast(`AI refined your News Profile to v${res.appliedToProfileVersion}: ${res.aiRefinementSummary}`);
      await loadPrivate();
    } catch (err) {
      setToast(err instanceof Error ? `Feedback error: ${err.message}` : 'Feedback failed');
    } finally {
      setSubmittingFeedback(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    try {
      const updated = await api.updateProfile({
        preferredVoice: profile.preferredVoice,
        frequency: profile.frequency,
        weeklyDayOfWeek: profile.weeklyDayOfWeek,
        generateHourLocal: profile.generateHourLocal,
        timeZoneId: profile.timeZoneId,
        isScheduleEnabled: profile.isScheduleEnabled,
        topicsCsv: profile.topicsCsv,
        domainsCsv: profile.domainsCsv,
        exclusionsCsv: profile.exclusionsCsv,
        toneInstructions: profile.toneInstructions,
      });
      setProfile(updated);
      await loadPrivate();
      setToast(`Saved News Profile v${updated.version} (voice: ${updated.preferredVoice}, ${updated.frequency}).`);
    } catch (err) {
      setToast(err instanceof Error ? `Save error: ${err.message}` : 'Save failed');
    }
  }

  async function handlePreviewVoice(voice: string) {
    setPreviewLoading(true);
    try {
      const url = await api.previewVoice(voice);
      setPreviewAudioUrl(url);
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Preview unavailable');
    } finally {
      setPreviewLoading(false);
    }
  }

  return (
    <div data-app-surface="news" className="mx-auto w-[92%] max-w-[1040px] space-y-6 py-6 sm:py-8">
      <section data-news-header className="rounded-md border border-primary-100 bg-white px-6 pt-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5">
          <div className="flex items-center gap-3.5">
            <div data-badge className="flex h-11 w-11 items-center justify-center rounded-md bg-accent-50 text-accent-600">
              <Headphones className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary-400">
                Audio Briefing &amp; Curated Feed
              </p>
              <h1 className="font-heading text-2xl font-semibold text-primary-800 sm:text-3xl">
                Daily News Briefing
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={copyRss}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-[#323c34] transition hover:bg-slate-50"
            >
              {rssCopied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Rss className="h-3.5 w-3.5 text-[#ff9200]" />}
              {rssCopied ? 'RSS Copied!' : 'Podcast RSS'}
            </button>

            {user ? (
              <>
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={generating}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0085f2] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0070cc] disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${generating ? 'animate-spin' : ''}`} />
                  {generating ? 'Generating...' : 'Generate Now'}
                </button>
                <div className="ml-1 flex items-center gap-2 border-l border-slate-200 pl-3">
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.displayName} className="h-8 w-8 rounded-full" />
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700">
                      {user.displayName[0]}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      await api.logout();
                      setUser(null);
                      setTab('briefing');
                      await loadPublic();
                    }}
                    title="Sign out"
                    className="rounded-full p-1.5 text-[#6d7972] transition hover:bg-slate-100 hover:text-[#323c34]"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              </>
            ) : (
              <a
                href={apiUrl('/api/auth/login')}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#0085f2]/40 bg-[#e6f3fe]/60 px-4 py-2 text-xs font-semibold text-[#006fb4] transition hover:bg-[#e6f3fe]"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign in (Editor)
              </a>
            )}
          </div>
        </div>

        <div className="-mx-6 flex gap-1 border-t border-primary-100 px-6">
          <button
            type="button"
            data-tab-btn={tab === 'briefing' ? 'active' : 'inactive'}
            onClick={() => {
              setTab('briefing');
              closeDigest();
            }}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition ${
              tab === 'briefing'
                ? 'border-accent-500 text-accent-600'
                : 'border-transparent text-primary-400 hover:text-primary-800'
            }`}
          >
            <Newspaper className="h-4 w-4" />
            Briefings ({digests.length})
          </button>

          {user && (
            <button
              type="button"
              data-tab-btn={tab === 'settings' ? 'active' : 'inactive'}
              onClick={() => setTab('settings')}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition ${
                tab === 'settings'
                  ? 'border-accent-500 text-accent-600'
                  : 'border-transparent text-primary-400 hover:text-primary-800'
              }`}
            >
              <Settings className="h-4 w-4" />
              Voice, Schedule &amp; AI Profile {profile ? `(v${profile.version})` : ''}
            </button>
          )}
        </div>
      </section>

      {toast && (
        <div className="flex items-center justify-between rounded-2xl border border-[#0085f2]/20 bg-[#e6f3fe]/80 px-5 py-3.5 text-sm text-[#004f82]">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="text-xs font-semibold underline">
            Dismiss
          </button>
        </div>
      )}

      {tab === 'briefing' && (
        <>
          {loading ? (
            <div className="flex h-48 items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#0085f2] border-t-transparent" />
            </div>
          ) : digests.length === 0 ? (
            <section data-news-card className="rounded-md border border-primary-100 bg-white p-10 text-center shadow-sm">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e6f3fe] text-[#0085f2]">
                <Headphones className="h-7 w-7" />
              </div>
              <h2 className="font-serif-display text-2xl text-[#232924]">No briefings generated yet</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#6d7972]">
                {user
                  ? 'Click "Generate Now" above to pull your RSS feeds and synthesize your first spoken audio briefing.'
                  : 'Check back soon for the next scheduled briefing, or subscribe via Podcast RSS.'}
              </p>
            </section>
          ) : !activeDigest ? (
            <section className="space-y-4">
              {digests.map((digest) => (
                <article
                  key={digest.id}
                  className="rounded-md border border-primary-100 bg-white p-6 shadow-sm transition hover:border-accent-200 hover:shadow-md sm:p-7"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-primary-400">
                        <span className="rounded-full bg-accent-50 px-2.5 py-0.5 font-medium text-accent-700">
                          {digest.frequency} Edition
                        </span>
                        <span>{digest.editionDate}</span>
                        <span>·</span>
                        <span>Voice: {digest.voiceUsed}</span>
                        <span>·</span>
                        <span>Profile v{digest.profileVersionUsed}</span>
                        {digest.stories.length > 0 && (
                          <>
                            <span>·</span>
                            <span>{digest.stories.length} stories</span>
                          </>
                        )}
                      </div>
                      <h2 className="font-heading mt-2.5 text-xl font-semibold text-primary-800 sm:text-2xl">
                        <button
                          type="button"
                          data-link-btn
                          onClick={() => openDigest(digest.id)}
                          className="text-left transition hover:text-accent-500"
                        >
                          {digest.title}
                        </button>
                      </h2>
                    </div>

                    {user && (
                      <button
                        type="button"
                        disabled={deletingDigestId === digest.id}
                        onClick={() => handleDeleteDigest(digest)}
                        title="Delete briefing"
                        className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-xs font-medium text-[#6d7972] transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {deletingDigestId === digest.id ? 'Deleting...' : 'Delete'}
                      </button>
                    )}
                  </div>

                  {digest.summaryMarkdown && (
                    <p className="mt-3 text-[15px] leading-relaxed text-[#555f58]">{digest.summaryMarkdown}</p>
                  )}

                  {digest.status === 'Generating' && (
                    <div className="mt-4 flex items-center gap-3 rounded-xl border border-[#0085f2]/20 bg-[#e6f3fe]/60 px-4 py-3 text-sm text-[#004f82]">
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#0085f2] border-t-transparent" />
                      <span>Fetching RSS feeds, curating stories, and synthesizing audio briefing in the background…</span>
                    </div>
                  )}

                  {digest.status === 'Failed' && digest.errorMessage && (
                    <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                      Generation failed: {digest.errorMessage}
                    </div>
                  )}

                  {digest.hasAudio && (
                    <div data-news-panel className="mt-4 rounded-md border border-primary-100 bg-primary-50/40 p-4">
                      <div className="mb-2 flex items-center justify-between text-xs font-medium text-primary-700">
                        <span className="inline-flex items-center gap-1.5">
                          <Volume2 className="h-4 w-4 text-accent-500" />
                          Listen to Briefing ({Math.max(1, Math.round(digest.audioDurationSeconds / 60))} min)
                        </span>
                      </div>
                      <audio key={digest.id} controls preload="metadata" className="w-full" src={apiUrl(`/api/digests/${digest.id}/audio`)} />
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-primary-100 pt-4">
                    <button
                      type="button"
                      data-link-btn
                      onClick={() => openDigest(digest.id)}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent-600 transition hover:text-accent-700"
                    >
                      {digest.stories.length > 0
                        ? `Open Briefing & ${digest.stories.length} Articles`
                        : 'Open Briefing Details'}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              ))}
            </section>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={closeDigest}
                  className="inline-flex items-center gap-1.5 rounded-full border border-primary-100 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#323c34] shadow-sm transition hover:border-accent-200 hover:text-[#0085f2]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  All Briefings
                </button>
                {user && (
                  <button
                    type="button"
                    disabled={deletingDigestId === activeDigest.id}
                    onClick={() => handleDeleteDigest(activeDigest)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-[#6d7972] transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {deletingDigestId === activeDigest.id ? 'Deleting...' : 'Delete Briefing'}
                  </button>
                )}
              </div>

              <section className="rounded-md border border-primary-100 bg-white p-6 shadow-sm sm:p-7">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-primary-400">
                      <span className="rounded-full bg-accent-50 px-2.5 py-0.5 font-medium text-accent-700">
                        {activeDigest.frequency} Edition
                      </span>
                      <span>{activeDigest.editionDate}</span>
                      <span>·</span>
                      <span>Voice: {activeDigest.voiceUsed}</span>
                      <span>·</span>
                      <span>Profile v{activeDigest.profileVersionUsed}</span>
                    </div>
                    <h2 className="font-heading mt-2.5 text-2xl font-semibold text-primary-800 sm:text-3xl">
                      {activeDigest.title}
                    </h2>
                  </div>
                </div>

                <p className="mt-3 text-[15px] leading-relaxed text-primary-600">{activeDigest.summaryMarkdown}</p>

                {activeDigest.status === 'Generating' && (
                  <div className="mt-4 flex items-center gap-3 rounded-2xl border border-[#0085f2]/20 bg-[#e6f3fe]/60 px-4 py-3 text-sm text-[#004f82]">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#0085f2] border-t-transparent" />
                    <span>Fetching RSS feeds, curating stories, and synthesizing audio briefing in the background…</span>
                  </div>
                )}

                {activeDigest.status === 'Failed' && activeDigest.errorMessage && (
                  <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                    Generation failed: {activeDigest.errorMessage}
                  </div>
                )}

                {activeDigest.hasAudio && (
                  <div data-news-panel className="mt-5 rounded-md border border-primary-100 bg-primary-50/40 p-4">
                    <div className="mb-2.5 flex items-center justify-between text-xs font-medium text-primary-700">
                      <span className="inline-flex items-center gap-1.5">
                        <Volume2 className="h-4 w-4 text-accent-500" />
                        Listen to Briefing ({Math.max(1, Math.round(activeDigest.audioDurationSeconds / 60))} min)
                      </span>
                      <button
                        type="button"
                        data-link-btn
                        onClick={() => setShowScript((s) => !s)}
                        className="font-semibold text-accent-600 hover:underline"
                      >
                        {showScript ? 'Hide transcript' : 'Read transcript'}
                      </button>
                    </div>
                    <audio key={activeDigest.id} controls preload="metadata" className="w-full" src={apiUrl(`/api/digests/${activeDigest.id}/audio`)} />
                    {showScript && (
                      <div className="mt-4 max-h-64 overflow-y-auto border-t border-slate-200/70 pt-3 text-sm leading-relaxed whitespace-pre-wrap text-[#323c34]">
                        {activeDigest.scriptText}
                      </div>
                    )}
                  </div>
                )}

                {user && activeDigest.status === 'Ready' && (
                  <VoiceLiveDiscussion
                    digestId={activeDigest.id}
                    digestTitle={activeDigest.title}
                    defaultVoice={profile?.preferredVoice}
                    voiceOptions={profile?.voiceOptions}
                  />
                )}

                {user && (
                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-[#006fb4]">
                      <Sparkles className="h-3.5 w-3.5" />
                      Train Future Briefings (Private AI Feedback)
                    </div>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!digestFeedbackText.trim()) return;
                        await handleQuickFeedback(digestFeedbackSentiment, digestFeedbackText.trim(), activeDigest.id);
                        setDigestFeedbackText('');
                      }}
                      className="flex flex-wrap gap-2"
                    >
                      <select
                        value={digestFeedbackSentiment}
                        onChange={(e) => setDigestFeedbackSentiment(e.target.value as FeedbackSentiment)}
                        className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-[#323c34]"
                      >
                        <option value="ToneAdjustment">Adjust Tone / Style</option>
                        <option value="MoreLikeThis">More Like This</option>
                        <option value="LessLikeThis">Less Like This</option>
                        <option value="General">General Feedback</option>
                      </select>
                      <input
                        type="text"
                        value={digestFeedbackText}
                        onChange={(e) => setDigestFeedbackText(e.target.value)}
                        placeholder="e.g., Go deeper on freight spot rates, keep macro shorter..."
                        className="min-w-[240px] flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#0085f2] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={submittingFeedback || !digestFeedbackText.trim()}
                        className="rounded-full bg-[#0085f2] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0070cc] disabled:opacity-50"
                      >
                        Apply to AI Profile
                      </button>
                    </form>
                  </div>
                )}
              </section>

              {allTags.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedTag('')}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      !selectedTag ? 'bg-[#0085f2] text-white shadow-sm' : 'border border-slate-200 bg-white text-[#555f58] hover:bg-slate-50'
                    }`}
                  >
                    All Stories ({activeDigest.stories.length})
                  </button>
                  {allTags.map((tag) => {
                    const active = selectedTag === tag;
                    const color = tagColor(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setSelectedTag(active ? '' : tag)}
                        className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition"
                        style={
                          active
                            ? { backgroundColor: color, borderColor: color, color: '#ffffff' }
                            : { backgroundColor: '#ffffff', borderColor: '#e2e8f0', color: '#323c34' }
                        }
                      >
                        {!active && <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />}
                        {tag}
                      </button>
                    );
                  })}
                </div>
              )}

              <section className="space-y-4">
                {filteredStories.map((story) => (
                  <article
                    key={story.id}
                    className="rounded-md border border-primary-100 bg-white p-5 shadow-sm transition hover:border-accent-200 hover:shadow-md sm:p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-primary-400">
                          <span className="font-semibold text-primary-700">{story.sourceName}</span>
                          {story.tags.map((t) => (
                            <span key={t} data-badge className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold" style={{ backgroundColor: `${tagColor(t)}16`, color: tagColor(t) }}>
                              {t}
                            </span>
                          ))}
                        </div>
                        <h3 className="font-heading mt-2 text-lg font-semibold text-primary-800">
                          <a href={story.sourceUrl} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1.5 transition hover:text-accent-500">
                            {story.title}
                            <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-50" />
                          </a>
                        </h3>
                      </div>

                      {user && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={submittingFeedback}
                            onClick={() => handleQuickFeedback('MoreLikeThis', `Want more stories like "${story.title}" (${story.tags.join(', ')})`, activeDigest.id, story.id)}
                            title="More stories like this"
                            className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-2.5 py-1.5 text-xs text-[#555f58] transition hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-700"
                          >
                            <ThumbsUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={submittingFeedback}
                            onClick={() => handleQuickFeedback('LessLikeThis', `Want fewer stories like "${story.title}" (${story.tags.join(', ')})`, activeDigest.id, story.id)}
                            title="Less like this"
                            className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-2.5 py-1.5 text-xs text-[#555f58] transition hover:border-rose-400 hover:bg-rose-50 hover:text-rose-700"
                          >
                            <ThumbsDown className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    <p className="mt-2.5 text-sm leading-relaxed text-[#555f58]">{story.summary}</p>
                    {story.whyItMatters && (
                      <p className="mt-3 rounded-xl bg-[#f8fafd] px-3.5 py-2.5 text-xs leading-relaxed text-[#555f58]">
                        <span className="font-semibold text-[#323c34]">Why it matters:</span> {story.whyItMatters}
                      </p>
                    )}

                    {user && (
                      <div className="mt-4 border-t border-slate-100 pt-3.5">
                        {story.notes.length > 0 && (
                          <div className="mb-2.5 space-y-1.5">
                            {story.notes.map((n) => (
                              <div key={n.id} className="flex items-start justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2 text-xs text-[#323c34]">
                                <span>{n.content}</span>
                                <button type="button" onClick={async () => { await api.deleteNote(n.id); await loadPublic(); }} className="text-slate-400 hover:text-rose-600">
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            const content = (noteDrafts[story.id] ?? '').trim();
                            if (!content) return;
                            await api.addNote(story.id, content);
                            setNoteDrafts((d) => ({ ...d, [story.id]: '' }));
                            await loadPublic();
                          }}
                          className="flex gap-2"
                        >
                          <input
                            type="text"
                            value={noteDrafts[story.id] ?? ''}
                            onChange={(e) => setNoteDrafts((d) => ({ ...d, [story.id]: e.target.value }))}
                            placeholder="Add a private note / future blog or letter-to-the-editor thought..."
                            className="flex-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:border-[#0085f2] focus:outline-none"
                          />
                          <button type="submit" className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#323c34] transition hover:bg-slate-50">
                            <MessageSquarePlus className="h-3.5 w-3.5 text-[#0085f2]" />
                            Save Note
                          </button>
                        </form>
                      </div>
                    )}
                  </article>
                ))}
              </section>
            </>
          )}
        </>
      )}

      {tab === 'settings' && user && profile && (
        <div className="space-y-6">
          <form onSubmit={handleSaveProfile} className="space-y-6">
            <section data-news-card className="rounded-md border border-primary-100 bg-white p-6 shadow-sm">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif-display text-xl text-[#232924]">Voice &amp; Delivery Schedule</h2>
                  <p className="text-xs text-[#6d7972]">Applies to all future generated audio briefings (currently Profile v{profile.version})</p>
                </div>
                <button type="submit" className="inline-flex items-center gap-1.5 rounded-full bg-[#0085f2] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0070cc]">
                  <Save className="h-3.5 w-3.5" /> Save Profile
                </button>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div className="min-w-0">
                  <label className="mb-1.5 block text-xs font-semibold text-[#555f58]">Preferred Narrator Voice</label>
                  <div className="flex min-w-0 items-center gap-2">
                    <select
                      value={profile.preferredVoice}
                      onChange={(e) => setProfile({ ...profile, preferredVoice: e.target.value })}
                      className="min-w-0 flex-1 truncate rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-[#323c34]"
                    >
                      {profile.voiceOptions && profile.voiceOptions.length > 0 ? (
                        <>
                          <optgroup label="Recommended · Conversational AI">
                            {profile.voiceOptions
                              .filter((v) => v.tier === 'primary')
                              .map((v) => (
                                <option key={v.id} value={v.id}>
                                  {v.label}{v.id === 'marin' || v.id === 'cedar' ? ' (Flagship)' : ''}
                                </option>
                              ))}
                          </optgroup>
                          <optgroup label="Second Tier · Voice Live (Azure Neural)">
                            {profile.voiceOptions
                              .filter((v) => v.engine === 'voicelive-azure')
                              .map((v) => (
                                <option key={v.id} value={v.id}>
                                  [2nd Tier] {v.label}
                                </option>
                              ))}
                          </optgroup>
                          <optgroup label="Second Tier · Standard TTS">
                            {profile.voiceOptions
                              .filter((v) => v.engine === 'openai-tts')
                              .map((v) => (
                                <option key={v.id} value={v.id}>
                                  [2nd Tier] {v.label}
                                </option>
                              ))}
                          </optgroup>
                        </>
                      ) : (
                        profile.availableVoices.map((v) => <option key={v} value={v}>{v}</option>)
                      )}
                    </select>
                    <button
                      type="button"
                      disabled={previewLoading}
                      onClick={() => handlePreviewVoice(profile.preferredVoice)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#0085f2]/30 bg-[#e6f3fe]/60 px-3.5 py-2 text-xs font-semibold text-[#006fb4] transition hover:bg-[#e6f3fe]"
                    >
                      <Volume2 className="h-3.5 w-3.5" /> {previewLoading ? '...' : 'Preview'}
                    </button>
                  </div>
                  {(() => {
                    const selectedOpt = profile.voiceOptions?.find((v) => v.id === profile.preferredVoice);
                    if (!selectedOpt) return null;
                    const isPrimary = selectedOpt.tier === 'primary';
                    return (
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#6d7972]">
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            isPrimary
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {isPrimary ? 'Tier 1 · Conversational AI' : 'Second Tier'}
                        </span>
                        <span className="min-w-0">{selectedOpt.description}</span>
                      </div>
                    );
                  })()}
                  {previewAudioUrl && <audio controls autoPlay src={previewAudioUrl} className="mt-2.5 h-8 w-full" />}
                </div>

                <div className="min-w-0">
                  <label className="mb-1.5 block text-xs font-semibold text-[#555f58]">Cadence &amp; Schedule</label>
                  <div className="grid grid-cols-3 gap-2">
                    <select value={profile.frequency} onChange={(e) => setProfile({ ...profile, frequency: e.target.value as DigestFrequency })} className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-sm">
                      <option value="Daily">Daily</option>
                      <option value="Weekly">Weekly</option>
                    </select>
                    {profile.frequency === 'Weekly' ? (
                      <select value={profile.weeklyDayOfWeek} onChange={(e) => setProfile({ ...profile, weeklyDayOfWeek: e.target.value })} className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-sm">
                        {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
                      </select>
                    ) : (
                      <div className="flex items-center justify-center rounded-xl border border-slate-200/70 bg-slate-50 px-2 text-xs text-[#6d7972]">Every day</div>
                    )}
                    <select value={profile.generateHourLocal} onChange={(e) => setProfile({ ...profile, generateHourLocal: Number(e.target.value) })} className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-sm">
                      {Array.from({ length: 24 }, (_, h) => (
                        <option key={h} value={h}>{h === 0 ? '12:00 AM' : h < 12 ? `${h}:00 AM` : h === 12 ? '12:00 PM' : `${h - 12}:00 PM`}</option>
                      ))}
                    </select>
                  </div>
                  <label className="mt-2.5 flex items-center gap-2 text-xs text-[#555f58]">
                    <input type="checkbox" checked={profile.isScheduleEnabled} onChange={(e) => setProfile({ ...profile, isScheduleEnabled: e.target.checked })} className="accent-[#0085f2]" />
                    <Clock className="h-3.5 w-3.5 text-[#6d7972]" />
                    Auto-generate on schedule ({profile.timeZoneId})
                  </label>
                </div>
              </div>
            </section>

            <section data-news-card className="rounded-md border border-primary-100 bg-white p-6 shadow-sm">
              <h2 className="font-serif-display mb-4 text-xl text-[#232924]">AI Editorial Profile</h2>
              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#555f58]">Topics You Care About</label>
                  <textarea rows={2} value={profile.topicsCsv} onChange={(e) => setProfile({ ...profile, topicsCsv: e.target.value })} className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-[#0085f2] focus:outline-none" />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#555f58]">Preferred Domains / Publications</label>
                  <textarea rows={2} value={profile.domainsCsv} onChange={(e) => setProfile({ ...profile, domainsCsv: e.target.value })} className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-[#0085f2] focus:outline-none" />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#555f58]">Strict Exclusions (Topics to Filter Out)</label>
                  <textarea rows={2} value={profile.exclusionsCsv} onChange={(e) => setProfile({ ...profile, exclusionsCsv: e.target.value })} className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-[#0085f2] focus:outline-none" />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#555f58]">LLM Tone &amp; Briefing Instructions</label>
                  <textarea rows={4} value={profile.toneInstructions} onChange={(e) => setProfile({ ...profile, toneInstructions: e.target.value })} className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-[#0085f2] focus:outline-none" />
                </div>
              </div>
            </section>
          </form>

          <section data-news-card className="rounded-md border border-primary-100 bg-white p-6 shadow-sm">
            <h2 className="font-serif-display mb-1 text-xl text-[#232924]">RSS Feed Sources</h2>
            <p className="mb-4 text-xs text-[#6d7972]">Feeds ingested before AI filtering &amp; ranking</p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newFeedName.trim() || !newFeedUrl.trim()) return;
                await api.createFeed({ name: newFeedName, url: newFeedUrl, category: newFeedCategory });
                setNewFeedName('');
                setNewFeedUrl('');
                await loadPrivate();
              }}
              className="mb-4 flex flex-wrap gap-2"
            >
              <input type="text" placeholder="Feed Name" value={newFeedName} onChange={(e) => setNewFeedName(e.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              <input type="url" placeholder="https://example.com/rss.xml" value={newFeedUrl} onChange={(e) => setNewFeedUrl(e.target.value)} className="min-w-[240px] flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              <input type="text" placeholder="Category" value={newFeedCategory} onChange={(e) => setNewFeedCategory(e.target.value)} className="w-32 rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              <button type="submit" className="inline-flex items-center gap-1 rounded-full bg-[#0085f2] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0070cc]">
                <Plus className="h-3.5 w-3.5" /> Add Feed
              </button>
            </form>
            <div className="divide-y divide-slate-100">
              {feeds.map((f) => (
                <div key={f.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <input type="checkbox" checked={f.isEnabled} onChange={async () => { await api.toggleFeed(f.id); await loadPrivate(); }} className="accent-[#0085f2]" />
                      <span className="font-semibold text-[#323c34]">{f.name}</span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] text-[#6d7972]">{f.category}</span>
                    </div>
                    <div className="truncate pl-6 text-xs text-[#87938b]">{f.url}</div>
                    {f.lastError && <div className="pl-6 text-xs text-rose-600">{f.lastError}</div>}
                  </div>
                  <button type="button" onClick={async () => { await api.deleteFeed(f.id); await loadPrivate(); }} className="rounded-full p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section data-news-card className="rounded-md border border-primary-100 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <History className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-serif-display text-xl text-[#232924]">Profile Version History</h2>
                <p className="text-xs text-[#6d7972]">Every manual edit and AI feedback refinement is versioned and restorable</p>
              </div>
            </div>
            <div className="divide-y divide-slate-100">
              {revisions.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-[#e6f3fe] px-2.5 py-0.5 font-mono text-xs font-bold text-[#006fb4]">v{r.version}</span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-[#555f58]">{r.triggerSource}</span>
                      <span className="text-xs text-[#87938b]">{new Date(r.createdAt).toLocaleString()}</span>
                    </div>
                    <p className="mt-1 text-xs text-[#323c34]">{r.summaryOfChange}</p>
                  </div>
                  {r.version !== profile.version && (
                    <button
                      type="button"
                      onClick={async () => {
                        const restored = await api.restoreRevision(r.version);
                        setProfile(restored);
                        await loadPrivate();
                        setToast(`Restored profile v${r.version} as v${restored.version}.`);
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-[#323c34] hover:bg-slate-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Restore
                    </button>
                  )}
                </div>
              ))}
            </div>
            {feedbackList.length > 0 && (
              <div className="mt-4 border-t border-slate-100 pt-4">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#6d7972]">
                  Recent Feedback Applied ({feedbackList.length})
                </h3>
                <div className="space-y-1.5 text-xs text-[#555f58]">
                  {feedbackList.slice(0, 8).map((f) => (
                    <div key={f.id} className="rounded-xl bg-slate-50 px-3.5 py-2">
                      <span className="font-semibold text-[#323c34]">{f.sentiment}</span>: &quot;{f.comment}&quot; →{' '}
                      <span className="font-semibold text-[#0085f2]">v{f.appliedToProfileVersion}</span> ({f.aiRefinementSummary})
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
