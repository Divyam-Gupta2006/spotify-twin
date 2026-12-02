// ---- Vision extraction: screenshot (in memory) -> structured JSON ----
export type Extracted = {
  city: string;
  age: number | null;
  starSign: string;
  listensAt: string;
  joinedSpotify: string;
  artists: string[];
  genres: string[];
  songs: string[];
};

type Img = { mime: string; b64: string };

const PROMPT = `These are Spotify Wrapped "Audio Twin" screenshots. Return ONLY JSON matching this exact shape:
{"city":"","age":null,"starSign":"","listensAt":"","joinedSpotify":"","artists":[],"genres":[],"songs":[]}
Rules:
- artists = every artist named (including "hop from X to Y" and song artists).
- songs = "Title - Artist".
- genres = up to 5 inferred from the artists.
- Do not guess or invent missing values; use "" / null / [] when unknown.`;

const EMPTY: Extracted = {
  city: "",
  age: null,
  starSign: "",
  listensAt: "",
  joinedSpotify: "",
  artists: [],
  genres: [],
  songs: [],
};

const MOCK: Extracted = {
  city: "San Jose, USA",
  age: 24,
  starSign: "Gemini",
  listensAt: "Early evening",
  joinedSpotify: "December 2017",
  artists: ["Seedhe Maut", "Ray Charles", "Atif Aslam", "Jal", "Mithoon"],
  genres: ["Hip-Hop", "Soul", "Bollywood"],
  songs: ["Aadat - Atif Aslam", "I Believe to My Soul - Ray Charles"],
};

const DEFAULT_MODELS: Record<string, string> = {
  groq: "qwen/qwen3.8-27b",
  openai: "gpt-4o-mini",
  anthropic: "claude-3-5-sonnet-latest",
};

const OPENAI_ENDPOINTS: Record<string, string> = {
  groq: "https://api.groq.com/openai/v1/chat/completions",
  openai: "https://api.openai.com/v1/chat/completions",
};

function toStr(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

function toStrList(v: unknown): string[] {
  return Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean) : [];
}

function parseExtracted(raw: string): Extracted {
  const cleaned = raw.replace(/```json|```/gi, "").trim();
  const match = cleaned.match(/\{[\s\S]*\}/);
  const parsed = JSON.parse(match ? match[0] : cleaned) as Record<string, unknown>;
  const ageRaw = parsed.age;
  const age =
    typeof ageRaw === "number" && Number.isFinite(ageRaw)
      ? Math.round(ageRaw)
      : typeof ageRaw === "string" && /^\d+$/.test(ageRaw.trim())
        ? Number(ageRaw.trim())
        : null;

  return {
    ...EMPTY,
    city: toStr(parsed.city),
    age,
    starSign: toStr(parsed.starSign),
    listensAt: toStr(parsed.listensAt),
    joinedSpotify: toStr(parsed.joinedSpotify),
    artists: toStrList(parsed.artists),
    genres: toStrList(parsed.genres),
    songs: toStrList(parsed.songs),
  };
}

async function callOpenAICompatible(url: string, key: string, model: string, images: Img[]): Promise<Extracted> {
  const r = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${key}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.1,
      max_tokens: 1000,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: PROMPT },
            ...images.map((i) => ({
              type: "image_url",
              image_url: { url: `data:${i.mime};base64,${i.b64}` },
            })),
          ],
        },
      ],
    }),
  });
  if (!r.ok) {
    const errText = await r.text().catch(() => "");
    throw new Error(`LLM request failed (${r.status}): ${errText.slice(0, 300)}`);
  }
  const data = await r.json();
  const text: string = data.choices?.[0]?.message?.content ?? "{}";
  return parseExtracted(text);
}

/**
 * Extracts structured Spotify Wrapped Audio Twin data from in-memory screenshots.
 * Defaults to Groq's OpenAI-compatible vision API when configured.
 */
export async function extractFromImages(images: Img[]): Promise<Extracted> {
  const rawProvider = process.env.LLM_PROVIDER?.trim().toLowerCase();
  const provider = rawProvider || (process.env.GROQ_API_KEY ? "groq" : "mock");
  const key = (process.env.LLM_API_KEY || (provider === "groq" ? process.env.GROQ_API_KEY : "") || "").trim();
  if (!key || key.startsWith("YOUR_") || provider === "mock") return MOCK;

  const envModel = process.env.LLM_MODEL?.trim();
  const model = envModel && !envModel.startsWith("YOUR_") ? envModel : DEFAULT_MODELS[provider];

  if (provider === "groq" || provider === "openai") {
    return callOpenAICompatible(OPENAI_ENDPOINTS[provider], key, model, images);
  }

  if (provider === "anthropic") {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model,
        max_tokens: 1000,
        messages: [{ role: "user", content: [
          ...images.map((i) => ({ type: "image", source: { type: "base64", media_type: i.mime, data: i.b64 } })),
          { type: "text", text: PROMPT },
        ] }],
      }),
    });
    if (!r.ok) throw new Error(`LLM request failed (${r.status})`);
    const data = await r.json();
    const text: string = data.content?.find((c: { type?: string }) => c.type === "text")?.text ?? "{}";
    return parseExtracted(text);
  }

  throw new Error(`LLM provider "${provider}" not implemented yet`);
}
