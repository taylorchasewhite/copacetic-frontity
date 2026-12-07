"use client";

import { useEffect, useMemo, useRef, useState } from 'react';
import { Mic, PhoneOff, Sparkles, Volume2 } from 'lucide-react';
import { wsUrl, type VoiceOption } from './api';

interface TranscriptTurn {
  speaker: 'user' | 'assistant';
  text: string;
}

interface VoiceLiveDiscussionProps {
  digestId: string;
  digestTitle: string;
  defaultVoice?: string;
  voiceOptions?: VoiceOption[];
}

export function VoiceLiveDiscussion({
  digestId,
  digestTitle,
  defaultVoice,
  voiceOptions,
}: VoiceLiveDiscussionProps) {
  const liveVoices = useMemo(
    () => (voiceOptions ?? []).filter((v) => v.supportsVoiceLive),
    [voiceOptions]
  );

  const primaryVoices = useMemo(
    () => liveVoices.filter((v) => v.tier === 'primary'),
    [liveVoices]
  );
  const secondaryVoices = useMemo(
    () => liveVoices.filter((v) => v.tier !== 'primary'),
    [liveVoices]
  );

  const initialVoice = useMemo(() => {
    if (defaultVoice && liveVoices.some((v) => v.id === defaultVoice)) return defaultVoice;
    return primaryVoices[0]?.id ?? 'marin';
  }, [defaultVoice, liveVoices, primaryVoices]);

  const [open, setOpen] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState<string>(initialVoice);
  const [active, setActive] = useState(false);
  const [status, setStatus] = useState('Ready to discuss today’s briefing');
  const [transcripts, setTranscripts] = useState<TranscriptTurn[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const nextPlayTimeRef = useRef<number>(0);

  useEffect(() => {
    setSelectedVoice(initialVoice);
  }, [initialVoice]);

  const stopPlayback = () => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // ignore already-stopped nodes
      }
    }
    activeSourcesRef.current = [];
    if (audioCtxRef.current) {
      nextPlayTimeRef.current = audioCtxRef.current.currentTime;
    }
  };

  const stopSession = () => {
    stopPlayback();
    wsRef.current?.close();
    wsRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    audioCtxRef.current?.close();
    audioCtxRef.current = null;
    setActive(false);
  };

  useEffect(() => {
    return () => stopSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [digestId]);

  const startSession = async () => {
    setOpen(true);
    setStatus('Connecting to Voice Live…');
    setTranscripts([]);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { sampleRate: 24000, channelCount: 1, echoCancellation: true, noiseSuppression: true },
      });
      streamRef.current = stream;

      const query = selectedVoice ? `?voice=${encodeURIComponent(selectedVoice)}` : '';
      const ws = new WebSocket(wsUrl(`/api/digests/${digestId}/voice-live${query}`));
      ws.binaryType = 'arraybuffer';
      wsRef.current = ws;

      const audioCtx = new AudioContext({ sampleRate: 24000 });
      audioCtxRef.current = audioCtx;
      nextPlayTimeRef.current = audioCtx.currentTime;

      ws.onopen = () => {
        setActive(true);
        setStatus('Connected — interrupt anytime to ask about a story');
        const source = audioCtx.createMediaStreamSource(stream);
        const processor = audioCtx.createScriptProcessor(4096, 1, 1);
        source.connect(processor);
        processor.connect(audioCtx.destination);

        processor.onaudioprocess = (ev) => {
          if (ws.readyState !== WebSocket.OPEN) return;
          const float32 = ev.inputBuffer.getChannelData(0);
          const pcm16 = new Int16Array(float32.length);
          for (let i = 0; i < float32.length; i++) {
            const s = Math.max(-1, Math.min(1, float32[i]));
            pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
          }
          ws.send(pcm16.buffer);
        };
      };

      ws.onmessage = (ev) => {
        if (typeof ev.data === 'string') {
          try {
            const msg = JSON.parse(ev.data);
            if (msg.type === 'clear_playback') {
              stopPlayback();
            } else if (msg.type === 'transcript' && msg.isFinal && msg.text) {
              setTranscripts((prev) => [
                ...prev,
                { speaker: msg.speaker === 'user' ? 'user' : 'assistant', text: msg.text },
              ]);
            } else if (msg.type === 'status' && msg.status) {
              setStatus(msg.status);
            }
          } catch {
            // ignore malformed frames
          }
        } else if (ev.data instanceof ArrayBuffer && audioCtxRef.current) {
          const ctx = audioCtxRef.current;
          const pcm16 = new Int16Array(ev.data);
          const float32 = new Float32Array(pcm16.length);
          for (let i = 0; i < pcm16.length; i++) float32[i] = pcm16[i] / 0x8000;
          const buf = ctx.createBuffer(1, float32.length, 24000);
          buf.copyToChannel(float32, 0);
          const src = ctx.createBufferSource();
          src.buffer = buf;
          src.connect(ctx.destination);
          const startAt = Math.max(ctx.currentTime, nextPlayTimeRef.current);
          src.start(startAt);
          nextPlayTimeRef.current = startAt + buf.duration;
          activeSourcesRef.current.push(src);
          src.onended = () => {
            activeSourcesRef.current = activeSourcesRef.current.filter((n) => n !== src);
          };
        }
      };

      ws.onclose = () => {
        stopSession();
        setStatus('Session ended');
      };
      ws.onerror = () => {
        setStatus('Could not connect to Voice Live. Please try again.');
        stopSession();
      };
    } catch {
      setStatus('Microphone permission is required for Voice Live.');
      stopSession();
    }
  };

  if (!open) {
    return (
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#0085f2]/25 bg-[#e6f3fe]/45 px-4 py-3">
        <div className="flex items-center gap-2.5 text-xs text-[#004f82]">
          <Sparkles className="h-4 w-4 shrink-0 text-[#0085f2]" />
          <span>
            <strong className="font-semibold">Live Briefing Mode (Private):</strong> Ask follow-up questions or dive deeper into any story with Voice Live.
          </span>
        </div>
        <button
          type="button"
          onClick={startSession}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#0085f2] px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0070cc]"
        >
          <Mic className="h-3.5 w-3.5" />
          Discuss Today&apos;s Briefing
        </button>
      </div>
    );
  }

  return (
    <div className="mt-4 rounded-md border border-[#0085f2]/30 bg-[#f5faff] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span
            className={`inline-block h-2.5 w-2.5 rounded-full ${
              active ? 'animate-pulse bg-emerald-500' : 'bg-slate-300'
            }`}
          />
          <span className="text-xs font-semibold text-[#004f82]">
            Voice Live · {digestTitle}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {liveVoices.length > 0 && (
            <select
              value={selectedVoice}
              disabled={active}
              onChange={(e) => setSelectedVoice(e.target.value)}
              aria-label="Voice Live voice"
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-[#323c34] disabled:opacity-60"
            >
              {primaryVoices.length > 0 && (
                <optgroup label="Recommended · Conversational AI">
                  {primaryVoices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </optgroup>
              )}
              {secondaryVoices.length > 0 && (
                <optgroup label="Second Tier · Voice Live (Azure Neural)">
                  {secondaryVoices.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          )}

          {active ? (
            <button
              type="button"
              onClick={stopSession}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700"
            >
              <PhoneOff className="h-3.5 w-3.5" />
              End Discussion
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={startSession}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#0085f2] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0070cc]"
              >
                <Mic className="h-3.5 w-3.5" />
                Reconnect
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#555f58] hover:bg-slate-50"
              >
                Close
              </button>
            </>
          )}
        </div>
      </div>

      <div className="mt-2 flex items-center gap-1.5 text-xs text-[#555f58]">
        <Volume2 className="h-3.5 w-3.5 text-[#0085f2]" />
        <span>{status}</span>
      </div>

      {transcripts.length > 0 && (
        <div className="mt-3 max-h-48 space-y-2 overflow-y-auto border-t border-[#0085f2]/15 pt-3 text-xs">
          {transcripts.map((t, idx) => (
            <div
              key={idx}
              className={`rounded-lg px-3 py-2 ${
                t.speaker === 'user'
                  ? 'ml-8 bg-[#0085f2] text-white'
                  : 'mr-8 bg-white text-[#323c34] shadow-sm'
              }`}
            >
              <span className="mr-1.5 font-semibold opacity-75">
                {t.speaker === 'user' ? 'You:' : 'Host:'}
              </span>
              {t.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
