"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    try {
      const el = document.createElement("textarea");
      el.value = value;
      el.setAttribute("readonly", "");
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(el);
      return ok;
    } catch {
      return false;
    }
  }
}

export default function Actions({ code, text }: { code: string; text: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [deleting, setDeleting] = useState(false);

  async function share() {
    setErr("");
    setMsg("");
    const url = window.location.origin;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "Spotify Twin", text, url });
        setMsg("Shared!");
        return;
      } catch (e) {
        if (e instanceof Error && e.name === "AbortError") return;
      }
    }
    const copied = await copyText(`${text} ${url}`);
    if (copied) setMsg("Share link copied to clipboard");
    else setErr("Couldn't copy link. Copy the URL from your browser.");
  }

  async function saveCode() {
    setErr("");
    setMsg("");
    try {
      localStorage.setItem("spotify_twin_code", code);
    } catch {
      // Ignore storage errors in private browsing
    }
    const returnUrl = `${window.location.origin}/twin/${code}`;
    const copied = await copyText(`My Spotify Twin code is ${code} — ${returnUrl}`);
    setMsg(copied ? `Saved! Code ${code} & return link copied.` : `Code ${code} saved on this browser.`);
  }

  async function del() {
    if (deleting) return;
    if (!confirm("Delete your profile and all its data?")) return;
    setDeleting(true);
    setErr("");
    setMsg("");
    try {
      const res = await fetch(`/api/profile/${encodeURIComponent(code)}`, { method: "DELETE" });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        setErr(j.error ?? "Couldn't delete your profile. Please try again.");
        setDeleting(false);
        return;
      }
      try {
        if (localStorage.getItem("spotify_twin_code") === code) {
          localStorage.removeItem("spotify_twin_code");
        }
      } catch {
        // Ignore storage errors
      }
      router.push("/");
      router.refresh();
    } catch {
      setErr("Network error while deleting profile. Please try again.");
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn" onClick={share}>Share</button>
        <button type="button" className="btn-ghost" onClick={saveCode}>Save code</button>
        <button type="button" className="btn-ghost" onClick={() => location.reload()}>Refresh</button>
      </div>
      {msg && <p className="text-xs text-sp">{msg}</p>}
      {err && <p className="text-xs text-red-400">{err}</p>}
      <button type="button" disabled={deleting} className="text-xs text-white/50 underline disabled:opacity-50" onClick={del}>
        {deleting ? "Deleting profile…" : "Delete my profile"}
      </button>
    </div>
  );
}
