"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ARTISTS,
  DEFAULT_ARTIST_ID,
  DEFAULT_VIBE_ID,
  VIBES,
  getArtist,
} from "@/lib/artists";
import { LyricSheet } from "./LyricSheet";

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
};

const SEEDS = [
  "hook about outgrowing the block but still calling it home",
  "a verse where the flex is paying off my mom's mortgage",
  "3am studio, everybody left, the beat is still running",
  "turning a rejection email into a victory lap",
];

function newId() {
  return Math.random().toString(36).slice(2);
}

export function Chat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [artistId, setArtistId] = useState(DEFAULT_ARTIST_ID);
  const [vibeId, setVibeId] = useState(DEFAULT_VIBE_ID);
  const [explicit, setExplicit] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const artist = getArtist(artistId);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || busy) return;

      const userMessage: Message = { id: newId(), role: "user", content: text };
      const assistantId = newId();
      const history = [...messages, userMessage];

      setMessages([...history, { id: assistantId, role: "assistant", content: "" }]);
      setInput("");
      setBusy(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            messages: history.map(({ role, content }) => ({ role, content })),
            artistId,
            vibeId,
            explicit,
          }),
        });

        if (!res.ok || !res.body) {
          const detail = await res.json().catch(() => null);
          throw new Error(detail?.error ?? `Request failed (${res.status}).`);
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let acc = "";

        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          acc += decoder.decode(value, { stream: true });
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, content: acc } : m)),
          );
        }
      } catch (error) {
        if ((error as Error).name === "AbortError") {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId ? { ...m, content: `${m.content}\n\n_(stopped)_` } : m,
            ),
          );
        } else {
          const message = error instanceof Error ? error.message : "Something went wrong.";
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, content: `**${message}**` } : m)),
          );
        }
      } finally {
        setBusy(false);
        abortRef.current = null;
      }
    },
    [artistId, busy, explicit, messages, vibeId],
  );

  const copy = async (message: Message) => {
    await navigator.clipboard.writeText(message.content);
    setCopiedId(message.id);
    setTimeout(() => setCopiedId((id) => (id === message.id ? null : id)), 1600);
  };

  const download = (message: Message) => {
    const blob = new Blob([message.content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hgc-${artist.id}-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto flex h-dvh max-w-5xl flex-col gap-4 px-4 py-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="grid h-11 w-11 place-items-center rounded-xl border border-edge bg-panel text-lg font-black tracking-tight"
            style={{ color: artist.accent }}
          >
            H
          </div>
          <div>
            <h1 className="text-xl font-black tracking-tight">
              HGC<span style={{ color: artist.accent }}>.ai</span>
            </h1>
            <p className="text-xs text-muted">Hip-Hop Generation Console</p>
          </div>
        </div>
        <label className="flex cursor-pointer items-center gap-2 rounded-full border border-edge bg-panel px-3 py-1.5 text-xs text-muted">
          <input
            type="checkbox"
            checked={explicit}
            onChange={(e) => setExplicit(e.target.checked)}
            className="h-3.5 w-3.5 accent-[color:var(--color-neon)]"
          />
          Explicit lyrics
        </label>
      </header>

      <section className="rounded-2xl border border-edge bg-panel/70 p-3 backdrop-blur">
        <p className="mb-2 text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-muted">
          Style reference
        </p>
        <div className="flex flex-wrap gap-2">
          {ARTISTS.map((a) => {
            const active = a.id === artistId;
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => setArtistId(a.id)}
                title={a.tag}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "border-transparent text-ink"
                    : "border-edge text-muted hover:border-neon hover:text-white"
                }`}
                style={active ? { background: a.accent } : undefined}
              >
                {a.name}
              </button>
            );
          })}
        </div>

        <p className="mb-2 mt-4 text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-muted">
          Vibe
        </p>
        <div className="flex flex-wrap gap-2">
          {VIBES.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setVibeId(v.id)}
              title={v.hint}
              className={`rounded-lg border px-3 py-1.5 text-xs transition ${
                v.id === vibeId
                  ? "border-neon bg-neon/15 text-white"
                  : "border-edge text-muted hover:text-white"
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      </section>

      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto rounded-2xl border border-edge bg-panel/40 p-4"
      >
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-5 text-center">
            <div className="flex items-end gap-1" aria-hidden>
              {[0, 1, 2, 3, 4].map((i) => (
                <span
                  key={i}
                  className="eq-bar w-1.5 rounded-full"
                  style={{
                    height: 26 + (i % 3) * 12,
                    background: artist.accent,
                    animationDelay: `${i * 0.12}s`,
                  }}
                />
              ))}
            </div>
            <div>
              <h2 className="text-lg font-bold">Drop a line. Get a song.</h2>
              <p className="mt-1 max-w-md text-sm text-muted">
                Type lyrics, a hook idea, or just a mood. HGC.ai writes an original track in{" "}
                <span style={{ color: artist.accent }}>{artist.name}</span>&rsquo;s style — hook,
                verses, and production notes.
              </p>
            </div>
            <div className="flex max-w-lg flex-wrap justify-center gap-2">
              {SEEDS.map((seed) => (
                <button
                  key={seed}
                  type="button"
                  onClick={() => send(seed)}
                  className="rounded-full border border-edge px-3 py-1.5 text-xs text-muted transition hover:border-neon hover:text-white"
                >
                  {seed}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {messages.map((m) =>
              m.role === "user" ? (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[80%] rounded-2xl rounded-br-sm bg-neon/20 px-4 py-2.5 text-sm">
                    {m.content}
                  </div>
                </div>
              ) : (
                <div key={m.id} className="rounded-2xl border border-edge bg-panel-2 p-4">
                  {m.content ? (
                    <>
                      <LyricSheet text={m.content} />
                      {!busy && (
                        <div className="mt-4 flex gap-2 border-t border-edge pt-3">
                          <button
                            type="button"
                            onClick={() => copy(m)}
                            className="rounded-md border border-edge px-2.5 py-1 text-[0.7rem] text-muted transition hover:text-white"
                          >
                            {copiedId === m.id ? "Copied" : "Copy"}
                          </button>
                          <button
                            type="button"
                            onClick={() => download(m)}
                            className="rounded-md border border-edge px-2.5 py-1 text-[0.7rem] text-muted transition hover:text-white"
                          >
                            Download .txt
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-sm text-muted">Writing bars&hellip;</p>
                  )}
                </div>
              ),
            )}
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="flex items-end gap-2 rounded-2xl border border-edge bg-panel p-2"
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send(input);
            }
          }}
          rows={2}
          placeholder={`Type a lyric, hook, or mood — ${artist.name} style…`}
          className="max-h-40 flex-1 resize-none bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted"
        />
        {busy ? (
          <button
            type="button"
            onClick={() => abortRef.current?.abort()}
            className="rounded-xl border border-edge px-4 py-2.5 text-sm font-semibold text-muted transition hover:text-white"
          >
            Stop
          </button>
        ) : (
          <button
            type="submit"
            disabled={!input.trim()}
            className="rounded-xl px-5 py-2.5 text-sm font-bold text-ink transition disabled:cursor-not-allowed disabled:opacity-40"
            style={{ background: artist.accent }}
          >
            Write it
          </button>
        )}
      </form>

      <p className="pb-1 text-center text-[0.65rem] text-muted">
        Artist names are style references only. Every lyric is generated original work — not
        affiliated with, endorsed by, or reproducing the work of any artist.
      </p>
    </div>
  );
}
