# HGC.ai — Hip-Hop Generation Console

An AI chatbot that turns a lyric, a hook idea, or just a mood into a **complete, original hip-hop song** written in the style of a mainstream artist — hook, verses, bridge, and production notes.

Built with Next.js 15 (App Router), TypeScript, Tailwind CSS v4, and the Anthropic TypeScript SDK streaming Claude Opus 5.

---

## What it does

- **Type anything** — a bar you already wrote, a hook concept, a story, or one word.
- **Pick a style reference** — 12 mainstream artists (Kendrick Lamar, Drake, Nicki Minaj, J. Cole, Travis Scott, Megan Thee Stallion, Eminem, Cardi B, Future, JAY-Z, Doja Cat, Lil Wayne), each encoded as a description of flow, cadence, rhyme density, and subject matter.
- **Set the vibe** — Hype, Introspective, Romantic, Gritty, Victory, Late Night.
- **Toggle explicit lyrics** on or off.
- **Get a full song, streamed live** — Title, Hook, Verse 1, Hook, Verse 2, Bridge/Outro, and Production Notes (BPM, drum feel, sample palette, vocal placement).
- **Keep the conversation going** — "make verse 2 harder," "same song but Drake style," "give me an alt hook." The model revises instead of starting over.
- **Copy or download** any song as plain text.

### A note on how artists are used

Artist names are **style references only**. Each preset describes *stylistic* qualities — flow, cadence, rhyme scheme, era, thematic territory — so the model can write comparable original work. The system prompt explicitly forbids reproducing, quoting, or closely paraphrasing any real song's lyrics, and forbids impersonating an artist as a person or making claims about their real life. Everything the app outputs is newly generated. This is the same distinction as writing "a song in the style of West Coast conscious rap" rather than covering someone's record.

---

## Quick start

```bash
git clone https://github.com/DigitalRen-Extras/HGC.ai.git
cd HGC.ai
npm install

cp .env.example .env.local     # then paste your key into .env.local
npm run dev                    # http://localhost:3000
```

You need an Anthropic API key from [console.anthropic.com](https://console.anthropic.com/settings/keys):

```
ANTHROPIC_API_KEY=sk-ant-...
```

The key is only ever read server-side in the API route — it is never sent to the browser.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint via `next lint` |

---

## Deploying

**Vercel** is the shortest path, since this is a standard Next.js app:

1. Push this repo to GitHub (already done if you're reading this there).
2. Import the repo at [vercel.com/new](https://vercel.com/new).
3. Add `ANTHROPIC_API_KEY` under **Settings → Environment Variables**.
4. Deploy. Every push to the default branch redeploys.

Any Node host works too — `npm run build && npm run start` behind a reverse proxy. The chat route streams, so if you put it behind nginx, disable response buffering for `/api/chat` (the route already sends `X-Accel-Buffering: no`).

---

## How it's wired

```
app/
  page.tsx              # renders <Chat />
  layout.tsx            # metadata + global styles
  globals.css           # Tailwind v4 theme, lyric-sheet typography
  api/chat/route.ts     # streaming endpoint (server-only; holds the API key)
components/
  Chat.tsx              # the whole client UI: controls, message list, streaming reader
  LyricSheet.tsx        # tiny Markdown-subset renderer (no HTML injection surface)
lib/
  artists.ts            # artist + vibe style presets
  prompt.ts             # system prompt and per-turn style directive
```

### The API route

`POST /api/chat` takes `{ messages, artistId, vibeId, explicit }` and returns a `text/plain` stream of the response as it is generated.

A few decisions worth knowing about:

- **Model:** `claude-opus-5` with `effort: "medium"` — the strongest model for long-form creative writing, at an effort level that keeps first-token latency reasonable for a chat UI.
- **Per-turn style directive as a system message.** The artist/vibe/explicit settings are appended to `messages` as a `{ role: "system" }` turn rather than being baked into the top-level system prompt. That keeps the cached system prefix byte-identical across turns (so prompt caching keeps paying off) and lets a user switch artist mid-conversation without resetting the chat. If the model rejects the system role with a 400 before any output, the route retries once with the directive folded into the final user turn.
- **Prompt caching** is enabled on the system prompt via `cache_control`.
- **Input is bounded** — history is capped at 24 messages and each message at 4,000 characters, and the conversation is normalized to open on a user turn.
- **Errors surface in the stream.** Auth failures, rate limits, and truncation at `max_tokens` are written into the response text so the user sees a real message instead of a dead spinner.

---

## Configuring the roster

Artists and vibes are plain data in `lib/artists.ts`. To add one:

```ts
{
  id: "your-id",
  name: "Artist Name",
  tag: "Region · descriptor",
  accent: "#hexcolor",              // drives the accent color when selected
  style: "flow, cadence, rhyme density, subject matter, era — the more specific the better",
}
```

The `style` string is injected straight into the per-turn directive, so concrete craft description ("triplet flows over hi-hat rolls, hooks built from a repeated two-word motif") produces far better results than vague adjectives ("cool, fire").

---

## License

MIT. Generated lyrics are yours. Artist names appear as stylistic references and imply no affiliation with or endorsement by any artist.
