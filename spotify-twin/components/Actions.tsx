"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function Actions({ code, text }: { code: string; text: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  async function share() {
    const url = window.location.origin;
    if (navigator.share) await navigator.share({ title: "Spotify Twin", text, url }).catch(() => {});
    else { await navigator.clipboard.writeText(`${text} ${url}`); setMsg("Copied to clipboard"); }
  }
  async function del() {
    if (!confirm("Delete your profile and all its data?")) return;
    await fetch(`/api/profile/${code}`, { method: "DELETE" });
    router.push("/");
  }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        <button className="btn" onClick={share}>Share</button>
        <button className="btn-ghost" onClick={() => location.reload()}>Refresh</button>
      </div>
      {msg && <p className="text-xs text-sp">{msg}</p>}
      <button className="text-xs text-white/50 underline" onClick={del}>Delete my profile</button>
    </div>
  );
}
