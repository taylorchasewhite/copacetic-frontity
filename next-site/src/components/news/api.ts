const BASE = '/news';

export function apiUrl(path: string): string {
  return `${BASE}${path.startsWith('/') ? path : `/${path}`}`;
}

export function wsUrl(path: string): string {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}${apiUrl(path)}`;
}

export const TAG_COLORS: readonly string[] = [
  '#0085f2',
  '#6a4ce0',
  '#19c295',
  '#ff9200',
  '#d94e6f',
  '#00bfd4',
  '#b429cc',
  '#69c300',
  '#24a4ee',
  '#f4c100',
];

export function tagColor(tag: string): string {
  let hash = 0;
  for (let i = 0; i < tag.length; i++) {
    hash = (hash * 31 + tag.charCodeAt(i)) | 0;
  }
  return TAG_COLORS[Math.abs(hash) % TAG_COLORS.length];
}

export interface CurrentUser {
  id: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  isAdmin: boolean;
}

export type DigestFrequency = 'Daily' | 'Weekly';
export type FeedbackSentiment = 'MoreLikeThis' | 'LessLikeThis' | 'ToneAdjustment' | 'General';

export interface StoryNote {
  id: string;
  newsStoryId: string;
  authorEmail: string;
  content: string;
  createdAt: string;
}

export interface NewsStory {
  id: string;
  newsDigestId: string;
  title: string;
  sourceName: string;
  sourceUrl: string;
  publishedAt?: string;
  summary: string;
  whyItMatters?: string;
  tags: string[];
  relevanceScore: number;
  displayOrder: number;
  notes: StoryNote[];
}

export interface NewsDigest {
  id: string;
  title: string;
  editionDate: string;
  frequency: DigestFrequency;
  status: string;
  summaryMarkdown: string;
  scriptText: string;
  voiceUsed: string;
  hasAudio: boolean;
  audioSizeBytes: number;
  audioDurationSeconds: number;
  profileVersionUsed: number;
  errorMessage?: string;
  createdAt: string;
  stories: NewsStory[];
}

export interface VoiceOption {
  id: string;
  label: string;
  tier: 'primary' | 'secondary' | string;
  engine: 'openai-audio' | 'voicelive-azure' | 'openai-tts' | string;
  description: string;
  supportsVoiceLive: boolean;
}

export interface NewsProfile {
  id: string;
  version: number;
  preferredVoice: string;
  frequency: DigestFrequency;
  weeklyDayOfWeek: string;
  generateHourLocal: number;
  timeZoneId: string;
  isScheduleEnabled: boolean;
  topicsCsv: string;
  domainsCsv: string;
  exclusionsCsv: string;
  toneInstructions: string;
  lastGeneratedAt?: string;
  updatedAt: string;
  availableVoices: string[];
  voiceOptions?: VoiceOption[];
}

export interface ProfileRevision {
  id: string;
  version: number;
  triggerSource: string;
  summaryOfChange: string;
  createdByEmail: string;
  createdAt: string;
}

export interface FeedSource {
  id: string;
  name: string;
  url: string;
  category: string;
  isEnabled: boolean;
  lastFetchedAt?: string;
  lastError?: string;
}

export interface FeedbackEntry {
  id: string;
  newsDigestId?: string;
  newsStoryId?: string;
  authorEmail: string;
  sentiment: FeedbackSentiment;
  comment: string;
  appliedToProfileVersion?: number;
  aiRefinementSummary?: string;
  createdAt: string;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(apiUrl(path), {
    credentials: 'include',
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${res.status}: ${text || res.statusText}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export const api = {
  getMe: () => request<CurrentUser>('/api/auth/me'),
  logout: () => request<void>('/api/auth/logout', { method: 'POST' }),
  getDigests: () => request<NewsDigest[]>('/api/digests'),
  generateDigest: () => request<NewsDigest>('/api/digests/generate', { method: 'POST' }),
  deleteDigest: (id: string) => request<void>(`/api/digests/${id}`, { method: 'DELETE' }),
  getProfile: () => request<NewsProfile>('/api/profile'),
  updateProfile: (
    payload: Omit<NewsProfile, 'id' | 'version' | 'lastGeneratedAt' | 'updatedAt' | 'availableVoices' | 'voiceOptions'> & { changeNote?: string }
  ) => request<NewsProfile>('/api/profile', { method: 'PUT', body: JSON.stringify(payload) }),
  getRevisions: () => request<ProfileRevision[]>('/api/profile/revisions'),
  restoreRevision: (version: number) =>
    request<NewsProfile>(`/api/profile/revisions/${version}/restore`, { method: 'POST' }),
  getFeeds: () => request<FeedSource[]>('/api/feeds'),
  createFeed: (payload: { name: string; url: string; category: string }) =>
    request<FeedSource>('/api/feeds', { method: 'POST', body: JSON.stringify(payload) }),
  toggleFeed: (id: string) => request<FeedSource>(`/api/feeds/${id}/toggle`, { method: 'PATCH' }),
  deleteFeed: (id: string) => request<void>(`/api/feeds/${id}`, { method: 'DELETE' }),
  addNote: (storyId: string, content: string) =>
    request<StoryNote>(`/api/stories/${storyId}/notes`, { method: 'POST', body: JSON.stringify({ content }) }),
  deleteNote: (noteId: string) => request<void>(`/api/notes/${noteId}`, { method: 'DELETE' }),
  getFeedback: () => request<FeedbackEntry[]>('/api/feedback'),
  submitFeedback: (payload: {
    newsDigestId?: string;
    newsStoryId?: string;
    sentiment: FeedbackSentiment;
    comment: string;
  }) => request<FeedbackEntry>('/api/feedback', { method: 'POST', body: JSON.stringify(payload) }),
  previewVoice: async (voice: string): Promise<string> => {
    const res = await fetch(apiUrl('/api/voice-preview'), {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ voice }),
    });
    if (!res.ok) throw new Error(`Voice preview failed (${res.status})`);
    const blob = await res.blob();
    return URL.createObjectURL(blob);
  },
};
