'use client';

import { useCallback, useRef, useState } from 'react';
import type { Critique, Feedback, Pushback } from '@/lib/types';

type PushbackThread = {
  userText: string;
  reply: Pushback | null;
  loading: boolean;
  error: string | null;
};

type FeedbackUI = Feedback & {
  open: boolean;
  draft: string;
  thread: PushbackThread | null;
};

const REGISTER_LABEL: Record<Feedback['register'], string> = {
  observation: 'observation',
  question: 'question',
  suggestion: 'suggestion',
};

const REGISTER_COLOR: Record<Feedback['register'], string> = {
  observation: 'text-amber-400',
  question: 'text-sky-400',
  suggestion: 'text-emerald-400',
};

const STANCE_LABEL: Record<Pushback['stance'], string> = {
  concede: 'conceded',
  defend: 'defended',
  refine: 'refined',
};

const STANCE_COLOR: Record<Pushback['stance'], string> = {
  concede: 'text-zinc-400',
  defend: 'text-rose-400',
  refine: 'text-violet-400',
};

export default function Page() {
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [framing, setFraming] = useState<string | undefined>(undefined);
  const [feedback, setFeedback] = useState<FeedbackUI[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const onFile = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Drop an image (PNG, JPEG, GIF, or WebP).');
      return;
    }
    if (file.size > 9 * 1024 * 1024) {
      setError('Image is over 9 MB. Try a smaller export.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImageDataUrl(reader.result as string);
      setFeedback(null);
      setFraming(undefined);
      setError(null);
    };
    reader.readAsDataURL(file);
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer.files?.[0];
      if (file) onFile(file);
    },
    [onFile],
  );

  const requestCritique = useCallback(async () => {
    if (!imageDataUrl) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/critique', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUrl }),
      });
      const json = (await res.json()) as { critique?: Critique; error?: string };
      if (!res.ok || !json.critique) {
        throw new Error(json.error || 'Something went wrong.');
      }
      setFraming(json.critique.framing);
      setFeedback(
        json.critique.feedback.map((f) => ({
          ...f,
          open: false,
          draft: '',
          thread: null,
        })),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [imageDataUrl]);

  const submitPushback = useCallback(
    async (idx: number) => {
      if (!imageDataUrl || !feedback) return;
      const f = feedback[idx];
      if (!f.draft.trim()) return;

      setFeedback((prev) =>
        prev
          ? prev.map((x, i) =>
              i === idx
                ? {
                    ...x,
                    thread: { userText: f.draft, reply: null, loading: true, error: null },
                  }
                : x,
            )
          : prev,
      );

      try {
        const res = await fetch('/api/pushback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageDataUrl,
            feedbackTitle: f.title,
            feedbackBody: f.body,
            pushback: f.draft,
          }),
        });
        const json = (await res.json()) as { reply?: Pushback; error?: string };
        if (!res.ok || !json.reply) {
          throw new Error(json.error || 'Pushback failed.');
        }
        setFeedback((prev) =>
          prev
            ? prev.map((x, i) =>
                i === idx
                  ? {
                      ...x,
                      thread: {
                        userText: x.thread?.userText ?? '',
                        reply: json.reply!,
                        loading: false,
                        error: null,
                      },
                    }
                  : x,
              )
            : prev,
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        setFeedback((prev) =>
          prev
            ? prev.map((x, i) =>
                i === idx && x.thread
                  ? { ...x, thread: { ...x.thread, loading: false, error: msg } }
                  : x,
              )
            : prev,
        );
      }
    },
    [imageDataUrl, feedback],
  );

  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <header className="mb-12">
        <h1 className="font-serif text-4xl tracking-tight text-zinc-100">Second Pair</h1>
        <p className="mt-2 text-sm text-zinc-400">
          A design crit, on demand. Drop a screenshot — get three pointed pieces of feedback the way
          a senior designer would in a 1:1.
        </p>
      </header>

      {!imageDataUrl ? (
        <div
          onDrop={onDrop}
          onDragOver={(e) => e.preventDefault()}
          onClick={() => fileInputRef.current?.click()}
          className="flex h-72 cursor-pointer items-center justify-center rounded-md border border-dashed border-zinc-700 bg-zinc-950/50 transition hover:border-zinc-500 hover:bg-zinc-900/40"
        >
          <div className="text-center">
            <p className="text-sm text-zinc-300">Drop a screenshot of your design</p>
            <p className="mt-1 text-xs text-zinc-500">
              or click to browse — PNG, JPEG, GIF, WebP, up to 9 MB
            </p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/gif,image/webp"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onFile(file);
            }}
          />
        </div>
      ) : (
        <div>
          <div className="overflow-hidden rounded-md border border-zinc-800 bg-zinc-950">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageDataUrl} alt="Your design" className="block w-full" />
          </div>

          <div className="mt-4 flex items-center gap-3">
            <button
              onClick={requestCritique}
              disabled={loading}
              className="rounded-md bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-900 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? 'Looking…' : feedback ? 'Critique again' : 'Critique'}
            </button>
            <button
              onClick={() => {
                setImageDataUrl(null);
                setFeedback(null);
                setFraming(undefined);
                setError(null);
              }}
              className="text-sm text-zinc-500 transition hover:text-zinc-300"
            >
              Use a different image
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-6 rounded-md border border-rose-900/50 bg-rose-950/30 px-4 py-3 text-sm text-rose-300">
          {error}
        </div>
      )}

      {framing && feedback && (
        <p className="mt-10 font-serif text-lg italic text-zinc-300">{framing}</p>
      )}

      {feedback && (
        <ol className="mt-8 space-y-4">
          {feedback.map((f, idx) => (
            <li
              key={idx}
              className="rounded-md border border-zinc-800 bg-zinc-950/60 p-5"
            >
              <div className="flex items-start gap-4">
                <span className="mt-1 text-xs text-zinc-600">{idx + 1}</span>
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <span
                      className={`font-mono text-[11px] uppercase tracking-wider ${REGISTER_COLOR[f.register]}`}
                    >
                      {REGISTER_LABEL[f.register]}
                    </span>
                    {f.pointsTo && (
                      <span className="text-xs text-zinc-500">→ {f.pointsTo}</span>
                    )}
                  </div>
                  <h3 className="mt-2 text-base font-medium text-zinc-100">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-300">{f.body}</p>

                  {!f.thread && !f.open && (
                    <button
                      onClick={() =>
                        setFeedback((prev) =>
                          prev
                            ? prev.map((x, i) => (i === idx ? { ...x, open: true } : x))
                            : prev,
                        )
                      }
                      className="mt-3 text-xs text-zinc-500 transition hover:text-zinc-300"
                    >
                      Push back →
                    </button>
                  )}

                  {f.open && !f.thread && (
                    <div className="mt-3">
                      <textarea
                        value={f.draft}
                        onChange={(e) =>
                          setFeedback((prev) =>
                            prev
                              ? prev.map((x, i) =>
                                  i === idx ? { ...x, draft: e.target.value } : x,
                                )
                              : prev,
                          )
                        }
                        placeholder="Why don't you agree?"
                        rows={3}
                        className="w-full resize-none rounded-md border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-200 placeholder:text-zinc-600 focus:border-zinc-600 focus:outline-none"
                      />
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          onClick={() => submitPushback(idx)}
                          disabled={!f.draft.trim()}
                          className="rounded-md bg-zinc-100 px-3 py-1.5 text-xs font-medium text-zinc-900 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          Send
                        </button>
                        <button
                          onClick={() =>
                            setFeedback((prev) =>
                              prev
                                ? prev.map((x, i) =>
                                    i === idx ? { ...x, open: false, draft: '' } : x,
                                  )
                                : prev,
                            )
                          }
                          className="text-xs text-zinc-500 transition hover:text-zinc-300"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {f.thread && (
                    <div className="mt-4 border-l-2 border-zinc-800 pl-4">
                      <p className="text-sm italic text-zinc-400">"{f.thread.userText}"</p>
                      {f.thread.loading && (
                        <p className="mt-3 text-xs text-zinc-500">Thinking…</p>
                      )}
                      {f.thread.error && (
                        <p className="mt-3 text-xs text-rose-400">{f.thread.error}</p>
                      )}
                      {f.thread.reply && (
                        <div className="mt-3">
                          <span
                            className={`font-mono text-[11px] uppercase tracking-wider ${STANCE_COLOR[f.thread.reply.stance]}`}
                          >
                            {STANCE_LABEL[f.thread.reply.stance]}
                          </span>
                          <p className="mt-2 text-sm leading-relaxed text-zinc-200">
                            {f.thread.reply.body}
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}

      <footer className="mt-24 border-t border-zinc-900 pt-6 text-xs text-zinc-600">
        <p>
          Built on a simple idea: that great feedback isn&apos;t a checklist — it&apos;s a
          conversation. Second Pair is where that conversation starts. A native Figma version is
          what comes next.
        </p>
      </footer>
    </main>
  );
}
