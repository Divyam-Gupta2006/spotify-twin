import { notFound } from "next/navigation";
import { getTwin } from "@/lib/match";
import Actions from "@/components/Actions";

export const dynamic = "force-dynamic";

export default async function TwinPage({ params }: { params: { code: string } }) {
  const res = await getTwin(params.code.toUpperCase());
  if (!res) notFound();
  const { me, twin } = res;
  const code = me.code;

  return (
    <div className="space-y-6 pt-6">
      <p className="text-sm text-white/70">Hey {me.displayName} · your code <b className="rounded bg-hover px-2 py-0.5 tracking-widest">{code}</b> <span className="text-white/40">(save it to come back)</span></p>

      {twin ? (
        <div className="rounded-2xl bg-gradient-to-br from-sp to-[#0b5d2a] p-6 text-black">
          <p className="text-sm font-bold uppercase tracking-wider">Your Spotify Twin</p>
          <p className="mt-2 text-7xl font-extrabold">{twin.score}%</p>
          <p className="mt-1 text-xl font-bold">You and {twin.name}</p>
        </div>
      ) : (
        <div className="rounded-2xl bg-card p-8 text-center">
          <div className="text-5xl">🎧</div>
          <h1 className="mt-4 text-3xl font-extrabold">Your twin is yet to be found</h1>
          <p className="mt-2 text-white/70">You're early! We'll never make up a match. Invite friends and check back soon, your twin might be one share away.</p>
        </div>
      )}

      {twin && (
        <div className="space-y-4 rounded-lg bg-card p-5">
          {([["Shared artists", twin.sharedArtists], ["Shared genres", twin.sharedGenres], ["Shared songs", twin.sharedSongs]] as const).map(([l, items]) =>
            items.length ? (
              <div key={l}><p className="mb-2 text-sm font-bold">{l}</p><div className="flex flex-wrap gap-2">{items.map((x) => <span key={x} className="chip">{x}</span>)}</div></div>
            ) : null)}
        </div>
      )}

      <Actions code={code} text={twin ? `I'm ${twin.score}% matched with my Spotify Twin! Find yours:` : "Help me find my Spotify Twin! Join:"} />
    </div>
  );
}
