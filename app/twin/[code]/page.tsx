import { notFound } from "next/navigation";
import { getTwin } from "@/lib/match";
import Actions from "@/components/Actions";

export const dynamic = "force-dynamic";

export default async function TwinPage({ params }: { params: { code: string } }) {
  const res = await getTwin(params.code.toUpperCase());
  if (!res) notFound();
  const { me, twin } = res;
  const code = me.code;
  const details = [me.city, me.age ? `${me.age} yrs` : null, me.starSign, me.listensAt, me.joinedSpotify].filter(
    (x): x is string => Boolean(x && x.trim()),
  );

  return (
    <div className="space-y-6 pt-6">
      <p className="text-sm text-white/70">
        Hey {me.displayName}
        {me.instagramId ? <> · <span className="text-white/90">@{me.instagramId}</span></> : null}
        {" · "}your code <b className="rounded bg-hover px-2 py-0.5 tracking-widest">{code}</b>{" "}
        <span className="text-white/40">(save it to come back)</span>
      </p>

      {twin ? (
        <div className="rounded-2xl bg-gradient-to-br from-sp to-[#0b5d2a] p-6 text-black">
          <p className="text-sm font-bold uppercase tracking-wider">Your Spotify Twin</p>
          <p className="mt-2 text-7xl font-extrabold">{twin.score}%</p>
          <p className="mt-1 text-xl font-bold">You and {twin.name}</p>
          {twin.instagramId ? (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <a
                href={`https://ig.me/m/${encodeURIComponent(twin.instagramId)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-black px-5 py-2.5 text-sm font-bold text-white transition hover:scale-105"
              >
                Message @{twin.instagramId} on Instagram ↗
              </a>
              <a
                href={`https://www.instagram.com/${encodeURIComponent(twin.instagramId)}/`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-semibold underline underline-offset-2 hover:opacity-80"
              >
                View profile
              </a>
            </div>
          ) : (
            <p className="mt-3 text-sm font-medium text-black/70">They haven&apos;t added an Instagram ID yet.</p>
          )}
        </div>
      ) : (
        <div className="rounded-2xl border border-sp/30 bg-gradient-to-br from-sp/20 via-card to-card p-6">
          <p className="text-sm font-bold uppercase tracking-wider text-sp">Your Spotify Twin</p>
          <h1 className="mt-2 text-4xl font-extrabold leading-tight">
            Your twin is <span className="text-sp">yet to be found.</span>
          </h1>
          <p className="mt-2 text-white/70">
            You&apos;re early! We&apos;ll never make up a match. Share the app with friends and check back soon using your code{" "}
            <b className="text-white">{code}</b>.
          </p>
        </div>
      )}

      {twin ? (
        <div className="space-y-4 rounded-lg bg-card p-5">
          {([["Shared artists", twin.sharedArtists], ["Shared genres", twin.sharedGenres], ["Shared songs", twin.sharedSongs]] as const).map(([l, items]) =>
            items.length ? (
              <div key={l}><p className="mb-2 text-sm font-bold">{l}</p><div className="flex flex-wrap gap-2">{items.map((x) => <span key={x} className="chip">{x}</span>)}</div></div>
            ) : null)}
        </div>
      ) : me.profile && (
        <div className="space-y-4 rounded-lg bg-card p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-white/50">Your saved music profile</p>
          {details.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {details.map((x) => <span key={x} className="chip">{x}</span>)}
            </div>
          )}
          {([["Your artists", me.profile.artists], ["Your genres", me.profile.genres], ["Your songs", me.profile.songs]] as const).map(([l, items]) =>
            items.length ? (
              <div key={l}><p className="mb-2 text-sm font-bold">{l}</p><div className="flex flex-wrap gap-2">{items.map((x) => <span key={x} className="chip">{x}</span>)}</div></div>
            ) : null)}
        </div>
      )}

      <Actions code={code} text={twin ? `I'm ${twin.score}% matched with my Spotify Twin! Find yours:` : "Help me find my Spotify Twin! Join:"} />
    </div>
  );
}
