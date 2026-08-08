/**
 * Artist style presets.
 *
 * These describe *stylistic* qualities — flow, cadence, subject matter, era —
 * so the model can write ORIGINAL lyrics in a comparable style. They are not
 * meant for reproducing any artist's actual copyrighted lyrics, and the system
 * prompt in `lib/prompt.ts` forbids that explicitly.
 */

export type Artist = {
  id: string;
  name: string;
  /** Short label shown on the picker chip. */
  tag: string;
  /** Prompt fragment describing the sonic + writing style. */
  style: string;
  accent: string;
};

export const ARTISTS: Artist[] = [
  {
    id: "kendrick",
    name: "Kendrick Lamar",
    tag: "West Coast · conscious",
    accent: "#e6b800",
    style:
      "dense West Coast storytelling with shifting vocal registers, internal rhyme chains that run three or four deep, moral tension and self-interrogation, jazz-inflected pocket, verses that reframe their own thesis by the last bar",
  },
  {
    id: "drake",
    name: "Drake",
    tag: "Toronto · melodic",
    accent: "#4aa3ff",
    style:
      "melodic Toronto cadence that slides between rapping and singing, conversational asides, status and loyalty and late-night ambivalence, quotable one-liners built for captions, hooks that repeat a short emotional phrase",
  },
  {
    id: "nicki",
    name: "Nicki Minaj",
    tag: "Queens · technical",
    accent: "#ff5fbd",
    style:
      "high-velocity Queens delivery with abrupt character and accent switches, aggressive punchline stacking, playful and combative wordplay, bar-to-bar tempo changes, unapologetic confidence",
  },
  {
    id: "cole",
    name: "J. Cole",
    tag: "Carolina · introspective",
    accent: "#7ad17a",
    style:
      "plainspoken introspective writing, long narrative arcs across a verse, soul-sample warmth, wrestling with success and its costs, a steady unhurried pocket that lets the story land",
  },
  {
    id: "travis",
    name: "Travis Scott",
    tag: "Houston · psychedelic",
    accent: "#a06bff",
    style:
      "atmospheric Houston psychedelia, ad-lib heavy, short repeated phrases used as texture more than statement, night-drive and party imagery, hooks that float rather than resolve",
  },
  {
    id: "megan",
    name: "Megan Thee Stallion",
    tag: "Houston · commanding",
    accent: "#ff8a3d",
    style:
      "commanding Houston bounce, hard consonant landings on the beat, self-possessed and explicit confidence, call-and-response chants, punchlines that end the argument",
  },
  {
    id: "eminem",
    name: "Eminem",
    tag: "Detroit · technical",
    accent: "#c9d1d9",
    style:
      "extreme multisyllabic rhyme density, rapid triple-time runs, self-deprecating and confrontational humor, syllables bent to force a rhyme, verses that escalate in speed and intensity",
  },
  {
    id: "cardi",
    name: "Cardi B",
    tag: "Bronx · brash",
    accent: "#ff4d6d",
    style:
      "brash Bronx delivery with a spoken-word bluntness, comedic timing, direct and unfiltered brags, chant-ready hooks, ad-libs that punctuate every other bar",
  },
  {
    id: "future",
    name: "Future",
    tag: "Atlanta · melodic trap",
    accent: "#57e0d1",
    style:
      "melodic Atlanta trap cadence, auto-tuned slurred phrasing, triplet flows over hi-hat rolls, hedonism shadowed by exhaustion, hooks built from a repeated two-word motif",
  },
  {
    id: "jayz",
    name: "JAY-Z",
    tag: "Brooklyn · classic",
    accent: "#d4af37",
    style:
      "measured Brooklyn authority, double entendres about business and legacy, laid-back-behind-the-beat pocket, sparse but precise imagery, closing bars that land like a verdict",
  },
  {
    id: "doja",
    name: "Doja Cat",
    tag: "LA · playful",
    accent: "#ff9ecb",
    style:
      "genre-blurring LA pop-rap, sing-rap switching mid-bar, surreal and funny imagery, sticky earworm hooks, technically sharp verses hidden inside a pop shell",
  },
  {
    id: "wayne",
    name: "Lil Wayne",
    tag: "New Orleans · punchline",
    accent: "#8fd14f",
    style:
      "New Orleans punchline barrage, simile stacked on simile, absurdist non-sequiturs that resolve into a joke, croaky elastic delivery, ad-libs answering his own bars",
  },
];

export const DEFAULT_ARTIST_ID = "kendrick";

export function getArtist(id: string): Artist {
  return ARTISTS.find((a) => a.id === id) ?? ARTISTS[0];
}

export type Vibe = {
  id: string;
  label: string;
  hint: string;
};

export const VIBES: Vibe[] = [
  { id: "hype", label: "Hype", hint: "high energy, arena-sized, chant hooks" },
  { id: "introspective", label: "Introspective", hint: "reflective, slower, personal detail" },
  { id: "romantic", label: "Romantic", hint: "warm, melodic, relationship-focused" },
  { id: "gritty", label: "Gritty", hint: "hard-edged, sparse, street-level imagery" },
  { id: "victory", label: "Victory", hint: "triumphant, celebratory, come-up narrative" },
  { id: "late-night", label: "Late Night", hint: "hazy, atmospheric, after-hours mood" },
];

export const DEFAULT_VIBE_ID = "hype";

export function getVibe(id: string): Vibe {
  return VIBES.find((v) => v.id === id) ?? VIBES[0];
}
