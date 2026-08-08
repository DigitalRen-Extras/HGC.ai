import Anthropic from "@anthropic-ai/sdk";
import { NextRequest } from "next/server";
import { ARTISTS, VIBES, DEFAULT_ARTIST_ID, DEFAULT_VIBE_ID } from "@/lib/artists";
import { SYSTEM_PROMPT, buildTurnDirective } from "@/lib/prompt";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Opus 5 — the strongest model for long-form creative writing. */
const MODEL = "claude-opus-5";
const MAX_TOKENS = 8000;
const MAX_HISTORY_MESSAGES = 24;
const MAX_INPUT_CHARS = 4000;

type ClientMessage = {
  role: "user" | "assistant";
  content: string;
};

type ChatBody = {
  messages?: ClientMessage[];
  artistId?: string;
  vibeId?: string;
  explicit?: boolean;
};

function bad(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}

function sanitizeHistory(messages: ClientMessage[]): Anthropic.MessageParam[] {
  const cleaned = messages
    .filter(
      (m): m is ClientMessage =>
        !!m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim().length > 0,
    )
    .slice(-MAX_HISTORY_MESSAGES)
    .map((m) => ({
      role: m.role,
      content: m.content.slice(0, MAX_INPUT_CHARS),
    }));

  // The API requires the conversation to open on a user turn.
  while (cleaned.length > 0 && cleaned[0].role !== "user") {
    cleaned.shift();
  }

  return cleaned;
}

export async function POST(req: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return bad(
      "ANTHROPIC_API_KEY is not set. Add it to .env.local (see .env.example) and restart the server.",
      500,
    );
  }

  let body: ChatBody;
  try {
    body = await req.json();
  } catch {
    return bad("Request body must be JSON.");
  }

  const messages = sanitizeHistory(body.messages ?? []);
  if (messages.length === 0) {
    return bad("Send at least one user message.");
  }
  if (messages[messages.length - 1].role !== "user") {
    return bad("The last message must come from the user.");
  }

  const artistId = ARTISTS.some((a) => a.id === body.artistId)
    ? body.artistId!
    : DEFAULT_ARTIST_ID;
  const vibeId = VIBES.some((v) => v.id === body.vibeId) ? body.vibeId! : DEFAULT_VIBE_ID;
  const explicit = body.explicit === true;

  const client = new Anthropic();

  const directiveText = buildTurnDirective({ artistId, vibeId, explicit });

  // The per-turn style directive rides as a mid-conversation system message so
  // the cached system-prompt prefix stays byte-identical across turns, and so
  // the user can switch artist or vibe mid-conversation without a reset. Models
  // that don't support the system role reject it with a 400 — `openStream`
  // falls back to folding the directive into the final user turn.
  const withSystemDirective: Anthropic.MessageParam[] = [
    ...messages,
    { role: "system", content: directiveText },
  ];
  const withInlineDirective: Anthropic.MessageParam[] = messages.map((m, i) =>
    i === messages.length - 1
      ? {
          ...m,
          content: `${m.content}\n\n<style_directive>\n${directiveText}\n</style_directive>`,
        }
      : m,
  );

  const openStream = (turns: Anthropic.MessageParam[]) =>
    client.messages.stream({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      output_config: { effort: "medium" },
      system: [
        {
          type: "text",
          text: SYSTEM_PROMPT,
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: turns,
    });

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let emittedAnything = false;

      const run = async (turns: Anthropic.MessageParam[]) => {
        const anthropicStream = openStream(turns);
        for await (const event of anthropicStream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            emittedAnything = true;
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        return anthropicStream.finalMessage();
      };

      try {
        let final;
        try {
          final = await run(withSystemDirective);
        } catch (error) {
          // A 400 before any output almost always means this model rejects the
          // mid-conversation system role. Retry once with the inline form.
          if (!(error instanceof Anthropic.BadRequestError) || emittedAnything) throw error;
          final = await run(withInlineDirective);
        }

        if (final.stop_reason === "max_tokens") {
          controller.enqueue(
            encoder.encode("\n\n_(Hit the length limit — ask me to finish the last section.)_"),
          );
        }
      } catch (error) {
        console.error("[hgc.ai] generation failed:", error);
        const message =
          error instanceof Anthropic.AuthenticationError
            ? "Authentication failed — check ANTHROPIC_API_KEY."
            : error instanceof Anthropic.RateLimitError
              ? "Rate limited. Give it a few seconds and run it back."
              : "Something broke while writing that. Try again.";
        controller.enqueue(encoder.encode(`\n\n**${message}**`));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Accel-Buffering": "no",
    },
  });
}
