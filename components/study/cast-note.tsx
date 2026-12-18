import type { CastId, CastLine, Gag } from "@/lib/german/cheer";

export function MitunyaGag({ gag }: { gag: Gag | null }) {
  if (!gag) return null;
  if (gag === "stamp") return <span className="mitunya-gag mitunya-stamp" aria-hidden>ТАК</span>;
  if (gag === "coffee") return <span className="mitunya-gag mitunya-coffee" aria-hidden>☕</span>;
  if (gag === "cat") return <span className="mitunya-gag mitunya-cat" aria-hidden>🐱</span>;
  if (gag === "crown") return <span className="mitunya-gag mitunya-crown" aria-hidden>👑</span>;
  if (gag === "scraps") {
    return (
      <span className="mitunya-gag mitunya-scraps" aria-hidden>
        {["✦", "☕", "♡", "★", "✦", "♡"].map((mark, index) => (
          <i key={mark + index} style={{ animationDelay: `${index * 0.08}s` }}>{mark}</i>
        ))}
      </span>
    );
  }
  if (gag === "almost") return <span className="mitunya-gag mitunya-almost" aria-hidden>МАЙЖЕ</span>;
  if (gag === "spill") return <span className="mitunya-gag mitunya-spill" aria-hidden>☕💧</span>;
  if (gag === "faceplant") return <span className="mitunya-gag mitunya-faceplant" aria-hidden>🐱</span>;
  if (gag === "crumple") return <span className="mitunya-gag mitunya-crumple" aria-hidden>ще раз</span>;
  if (gag === "peel") return <span className="mitunya-gag mitunya-peel" aria-hidden>🍌</span>;
  return null;
}

export function CastNote({ cast }: { cast: CastLine | null }) {
  if (!cast) return null;
  return (
    <p className={`study-cast study-cast-${cast.id}`}>
      <CastMark id={cast.id} />
      <span>
        <strong>{cast.name}.</strong> {cast.line}
      </span>
    </p>
  );
}

function CastMark({ id }: { id: CastId }) {
  if (id === "akk") {
    return (
      <svg viewBox="0 0 32 32" aria-hidden className="study-cast-mark">
        <rect x="3" y="4" width="26" height="24" rx="6" fill="#f3d2c6" />
        <path d="M10 22V10h8.5a4.5 4.5 0 0 1 0 9H10" fill="none" stroke="#b5523a" strokeWidth="2" />
      </svg>
    );
  }
  if (id === "dat") {
    return (
      <svg viewBox="0 0 32 32" aria-hidden className="study-cast-mark">
        <circle cx="16" cy="16" r="12" fill="#d7eee3" />
        <path d="M11 10v12h10" fill="none" stroke="#215c45" strokeWidth="2" />
        <circle cx="22" cy="12" r="1.2" fill="#215c45" />
      </svg>
    );
  }
  if (id === "cat") {
    return (
      <svg viewBox="0 0 32 32" aria-hidden className="study-cast-mark">
        <path d="M7 14l4-7 5 6 5-6 4 7v9a5 5 0 0 1-5 5h-8a5 5 0 0 1-5-5z" fill="#f6efe4" stroke="#241e18" strokeWidth="1.4" />
        <circle cx="13" cy="17" r="1" fill="#241e18" />
        <circle cx="19" cy="17" r="1" fill="#241e18" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 32 32" aria-hidden className="study-cast-mark">
      <circle cx="16" cy="17" r="9" fill="#f8efd8" stroke="#8d6232" strokeWidth="1.6" />
      <path d="M16 17V12m0 5l4 2M16 6v2" stroke="#8d6232" strokeWidth="1.6" />
    </svg>
  );
}
