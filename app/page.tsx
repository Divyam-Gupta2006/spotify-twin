"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";

const SLOTS = [
  { label: "Your audio twin profile", sample: "/images/twin-profile.jpeg" },
  { label: "How you're connected", sample: "/images/connected.jpeg" },
  { label: "Song from your twin's library", sample: "/images/twin-library.jpeg" },
] as const;
const list = (s: string) => s.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
const empty = { city: "", age: "", starSign: "", joinedSpotify: "", listensAt: "", artists: "", genres: "", songs: "" };

async function compressImage(file: File, maxWidth = 1000, quality = 0.82): Promise<Blob | File> {
  try {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = url;
      });
      const scale = img.width > maxWidth ? maxWidth / img.width : 1;
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) return file;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
      return blob ?? file;
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch {
    return file;
  }
}

function Field({ label, ...p }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <label className="block text-xs font-semibold text-white/70">{label}<input {...p} className="input mt-1" /></label>;
}

export default function Home() {
  const router = useRouter();
  const [step, setStep] = useState<"home" | "upload" | "review">("home");
  const [files, setFiles] = useState<(File | null)[]>([null, null, null]);
  const [d, setD] = useState(empty);
  const [name, setName] = useState("");
  const [instagramId, setInstagramId] = useState("");
  const [discoverable, setDiscoverable] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [sample, setSample] = useState<{ label: string; sample: string } | null>(null);
  const [code, setCode] = useState("");
  useEffect(() => {
    try {
      const saved = localStorage.getItem("spotify_twin_code");
      if (saved) setCode(saved);
    } catch {
      // Ignore storage errors
    }
  }, []);
  useEffect(() => {
    if (!sample) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSample(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sample]);
  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<any>) => setD({ ...d, [k]: e.target.value });

  async function analyze() {
    setBusy(true);
    setErr("");
    try {
      const fd = new FormData();
      const selected = files.filter((f): f is File => Boolean(f));
      const compressed = await Promise.all(selected.map((f) => compressImage(f)));
      compressed.forEach((blob, idx) => fd.append("files", blob, `screenshot-${idx + 1}.jpg`));
      const r = await fetch("/api/extract", { method: "POST", body: fd });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j) {
        setErr(j?.error ?? (r.status === 413 ? "Screenshots were too large. Please try smaller images or fill manually." : "Couldn't read those screenshots. You can fill the details in manually."));
      } else {
        setD({
          ...empty,
          ...j,
          age: j.age ? String(j.age) : "",
          artists: (j.artists ?? []).join(", "),
          genres: (j.genres ?? []).join(", "),
          songs: (j.songs ?? []).join("\n"),
        });
      }
      setStep("review");
    } catch {
      setErr("Network error while reading screenshots. Please try again or fill manually.");
      setStep("review");
    } finally {
      setBusy(false);
    }
  }

  async function register() {
    setBusy(true);
    setErr("");
    try {
      const r = await fetch("/api/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          displayName: name,
          instagramId,
          discoverable,
          city: d.city,
          age: d.age ? Number(d.age) : null,
          starSign: d.starSign,
          joinedSpotify: d.joinedSpotify,
          listensAt: d.listensAt,
          artists: list(d.artists),
          genres: list(d.genres),
          songs: list(d.songs),
        }),
      });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j?.code) {
        setBusy(false);
        setErr(j?.error ?? "Couldn't save your profile. Please try again.");
        return;
      }
      try { localStorage.setItem("spotify_twin_code", j.code); } catch { /* ignore */ }
      router.push(`/twin/${j.code}`);
    } catch {
      setBusy(false);
      setErr("Network error while saving your profile. Please try again.");
    }
  }

  return (
    <>
      <motion.div key={step} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      {step === "home" && (<>
        <h1 className="pt-10 text-5xl font-extrabold leading-tight">Your music taste has a <span className="text-sp">twin.</span> Find them.</h1>
        <p className="text-white/70">Upload your three Wrapped Audio Twin screenshots. No Spotify login, and screenshots are never stored.</p>
        <button className="btn" onClick={() => setStep("upload")}>Find my Spotify Twin</button>
        <div className="rounded-lg bg-card p-4">
          <p className="mb-2 text-sm font-semibold">Already registered? Enter your code</p>
          <div className="flex gap-2">
            <input className="input uppercase" maxLength={6} placeholder="ABC123" value={code} onChange={(e) => setCode(e.target.value)} />
            <button className="btn-ghost" disabled={code.length < 6} onClick={() => router.push(`/twin/${code.toUpperCase()}`)}>Go</button>
          </div>
        </div>
      </>)}

      {step === "upload" && (<>
        <h2 className="pt-6 text-3xl font-extrabold">Add your screenshots</h2>
        <p className="text-sm text-white/70">In Spotify Wrapped, open your Audio Twin story and screenshot these 3 screens. We only extract your music data — screenshots are never stored.</p>
        {SLOTS.map((s, i) => (
          <div key={s.label} className="flex items-center gap-3 rounded-lg bg-card p-4 hover:bg-hover">
            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-4">
              <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-md text-xl ${files[i] ? "bg-sp text-black" : "bg-hover"}`}>{files[i] ? "✓" : i + 1}</span>
              <span className="min-w-0 flex-1"><b className="block">{s.label}</b><span className="block truncate text-xs text-white/60">{files[i]?.name ?? "Tap to choose image"}</span></span>
              <input type="file" accept="image/*" hidden onChange={(e) => setFiles(files.map((f, j) => (j === i ? e.target.files?.[0] ?? null : f)))} />
            </label>
            <button
              type="button"
              aria-label={`See example for ${s.label}`}
              title="See sample screenshot"
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); setSample(s); }}
              className="grid h-10 w-10 shrink-0 touch-manipulation select-none place-items-center rounded-full border border-white/25 text-sm font-bold text-white/80 transition active:scale-95 hover:border-sp hover:text-sp"
            >
              i
            </button>
          </div>
        ))}
        {err && <p className="text-sm text-red-400">{err}</p>}
        <div className="flex gap-3">
          <button className="btn" disabled={busy || !files.some(Boolean)} onClick={analyze}>{busy ? "Reading your screenshots…" : "Continue"}</button>
          <button className="btn-ghost" onClick={() => setStep("review")}>Enter manually</button>
        </div>
      </>)}

      {step === "review" && (<>
        <h2 className="pt-6 text-3xl font-extrabold">Check your details</h2>
        <p className="text-sm text-white/70">AI can make mistakes. Fix anything that looks off.</p>
        {err && <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-400">{err}</p>}
        <div className="grid grid-cols-2 gap-3">
          <Field label="City" value={d.city} onChange={set("city")} />
          <Field label="Age" type="number" value={d.age} onChange={set("age")} />
          <Field label="Star sign" value={d.starSign} onChange={set("starSign")} />
          <Field label="Usually listens" value={d.listensAt} onChange={set("listensAt")} />
          <Field label="Joined Spotify" value={d.joinedSpotify} onChange={set("joinedSpotify")} />
        </div>
        {([["artists", "Artists (comma separated)"], ["genres", "Genres (comma separated)"], ["songs", "Songs (one per line)"]] as const).map(([k, l]) => (
          <label key={k} className="block text-xs font-semibold text-white/70">{l}
            <textarea rows={3} className="input mt-1" value={d[k]} onChange={set(k)} /></label>
        ))}
        <div className="rounded-lg bg-card p-4 space-y-3">
          <Field label="Your display name" placeholder="e.g. Divyam" value={name} onChange={(e) => setName(e.target.value)} />
          <Field label="Instagram ID (so your twin can message you)" placeholder="e.g. @divyam.music" value={instagramId} onChange={(e) => setInstagramId(e.target.value)} />
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={discoverable} onChange={(e) => setDiscoverable(e.target.checked)} className="accent-[#1DB954]" />
            Let others find me as their twin (only your name, Instagram ID, and shared taste are shown)</label>
        </div>
        {err && <p className="text-sm text-red-400">{err}</p>}
        <button className="btn w-full" disabled={busy || name.trim().length < 2} onClick={register}>{busy ? "Finding your twin…" : "Meet my twin"}</button>
      </>)}
      </motion.div>

      {sample && (
        <div
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setSample(null)}
        >
          <div
            className="w-full max-w-sm space-y-3 rounded-2xl bg-card p-4 ring-1 ring-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold">{sample.label}</p>
              <button
                type="button"
                aria-label="Close sample"
                onClick={() => setSample(null)}
                className="grid h-9 w-9 touch-manipulation place-items-center rounded-full bg-hover text-sm text-white/80 hover:text-white"
              >
                ✕
              </button>
            </div>
            <img src={sample.sample} alt={`Sample screenshot for ${sample.label}`} className="mx-auto max-h-[70dvh] w-auto rounded-lg object-contain" />
            <p className="text-center text-xs text-white/50">Example Spotify Wrapped Audio Twin screen</p>
          </div>
        </div>
      )}
    </>
  );
}
