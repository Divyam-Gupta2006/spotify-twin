// ---- AI LLM PLACEHOLDER: screenshot -> structured data ----
export type Extracted = {
  city: string; age: number | null; starSign: string; listensAt: string; joinedSpotify: string;
  artists: string[]; genres: string[]; songs: string[];
};
type Img = { mime: string; b64: string };

const PROMPT = `These are Spotify Wrapped "Audio Twin" screenshots. Return ONLY JSON:
{"city":"","age":null,"starSign":"","listensAt":"","joinedSpotify":"","artists":[],"genres":[],"songs":[]}
artists = every artist named (incl. "hop from X to Y" and song artists). songs = "Title - Artist". genres = up to 5 inferred from the artists. Use "" / [] when unknown.`;

const MOCK: Extracted = {
  city: "San Jose, USA", age: 24, starSign: "Gemini", listensAt: "Early evening", joinedSpotify: "December 2017",
  artists: ["Seedhe Maut", "Ray Charles", "Atif Aslam", "Jal", "Mithoon"],
  genres: ["Hip-Hop", "Soul", "Bollywood"], songs: ["Aadat - Atif Aslam", "I Believe to My Soul - Ray Charles"],
};

export async function extractFromImages(images: Img[]): Promise<Extracted> {
  const provider = process.env.LLM_PROVIDER ?? "mock";
  const key = process.env.LLM_API_KEY;
  if (!key || key.startsWith("YOUR_") || provider === "mock") return MOCK;

  if (provider === "anthropic") {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: process.env.LLM_MODEL, max_tokens: 1000,
        messages: [{ role: "user", content: [
          ...images.map((i) => ({ type: "image", source: { type: "base64", media_type: i.mime, data: i.b64 } })),
          { type: "text", text: PROMPT },
        ] }],
      }),
    });
    if (!r.ok) throw new Error("LLM request failed");
    const data = await r.json();
    const text: string = data.content?.find((c: any) => c.type === "text")?.text ?? "{}";
    return { ...MOCK, ...JSON.parse(text.replace(/```json|```/g, "").trim()) };
  }
  // TODO: implement "openai" (chat.completions + image_url) and "gemini" (generateContent + inlineData)
  throw new Error(`LLM provider "${provider}" not implemented yet`);
}
