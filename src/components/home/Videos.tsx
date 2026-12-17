"use client";
// "Watch & discover": tall video cards in a row that moves on every 4 s. Nothing plays or loads until a card is tapped
// (then only that one video, or YouTube player, is loaded). Videos: Admin → Settings → Videos; while none is added,
// the short toy clips in public/assets/videos/ (src/lib/site.ts → defaultVideos).
import { useState } from "react";
import type { Video } from "@/lib/types";
import { SITE } from "@/lib/site";
import { Icon } from "@/components/ui/Icon";
import { RailArrows, useRail } from "@/components/ui/Rail";

export function Videos({ videos }: { videos: Video[] }) {
  const own = (videos || []).filter((v) => v && v.src);
  const list: Video[] = own.length ? own : SITE.defaultVideos.map((v) => ({ kind: "file" as const, ...v }));
  const [playing, setPlaying] = useState<number | null>(null);
  const rail = useRail(4000, playing !== null);
  if (!list.length) return null;
  return (
    <section className="band band--lav vids" aria-labelledby="vidH" {...rail.sectionProps}>
      <div className="wrap">
        <div className="sechead reveal">
          <div><span className="kicker">Toy videos</span><h2 id="vidH">Watch &amp; discover</h2><p>Short clips full of play ideas – from building blocks and toy cars to puzzles, crafts and pretend play. Tap a video to play it.</p></div>
          {list.length > 2 && <RailArrows label="videos" onPrev={() => { rail.hold(); rail.go(-1); }} onNext={() => { rail.hold(); rail.go(1); }} />}
        </div>
        <div className="rail vids__track" {...rail.trackProps}>
          {list.map((v, i) => {
            const poster = v.poster || (v.kind === "youtube" ? `https://i.ytimg.com/vi/${encodeURIComponent(v.src)}/hqdefault.jpg` : "");
            const on = playing === i;
            return (
              <figure key={i} className={"vcard" + (on ? " on" : "")}>
                {on ? (v.kind === "youtube"
                  ? <iframe src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.src)}?autoplay=1&rel=0&playsinline=1`} title={v.title || "Zeekaboo video"} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
                  : <video src={v.src} poster={poster || undefined} controls autoPlay playsInline onEnded={() => setPlaying(null)} />)
                  : (
                    <button type="button" className="vcard__play" onClick={() => { rail.hold(); setPlaying(i); }} aria-label={`Play video: ${v.title || "Zeekaboo video"}`}>
                      {poster && <img src={poster} alt="" loading="lazy" decoding="async" />}
                      <span className="vcard__btn"><Icon name="play" size={26} /></span>
                    </button>
                  )}
                {v.title && <figcaption>{v.title}</figcaption>}
              </figure>
            );
          })}
        </div>
      </div>
    </section>
  );
}
