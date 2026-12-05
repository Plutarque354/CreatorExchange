import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { creators, money, signed, type Creator } from "./market";
import { tape, type SimulationState } from "./engine";
export function Avatar({ c }: { c: Creator }) {
  return (
    <span
      className="avatar"
      style={{ color: c.color, backgroundColor: c.color + "15" }}
    >
      {c.name
        .split(" ")
        .map((x) => x[0])
        .join("")}
    </span>
  );
}
export function Spark({
  values,
  color = "#79e7cf",
}: {
  values: number[];
  color?: string;
}) {
  const min = Math.min(...values),
    span = Math.max(...values) - min || 1;
  return (
    <svg viewBox="0 0 100 32" className="spark" aria-hidden="true">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        points={values
          .map((v, i) =>
            [
              (i * 100) / (values.length - 1 || 1),
              30 - ((v - min) / span) * 28,
            ].join(","),
          )
          .join(" ")}
      />
    </svg>
  );
}
export function Discover({
  s,
  current,
}: {
  s: SimulationState;
  current: Creator;
}) {
  const rail = useRef<HTMLDivElement>(null),
    [paused, pause] = useState(false),
    [hover, H] = useState(false),
    [focus, F] = useState(false),
    [touch, T] = useState(false);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      prev = 0,
      carry = 0;
    const tick = (t: number) => {
      const el = rail.current;
      if (el && !media.matches && !paused && !hover && !focus && !touch) {
        carry += Math.min(t - prev, 64) * 0.025;
        if (carry >= 1) {
          el.scrollLeft += Math.floor(carry);
          carry %= 1;
        }
        const cut = el.children[el.children.length / 2] as HTMLElement;
        if (el.scrollLeft >= cut.offsetLeft) el.scrollLeft -= cut.offsetLeft;
      }
      prev = t;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [paused, hover, focus, touch]);
  const list = creators
    .filter((c) => c.id !== current.id)
    .sort(
      (a, b) =>
        Number(b.category === current.category) -
        Number(a.category === current.category),
    );
  return (
    <section>
      <div className="sectionhead">
        <div>
          <small>DISCOVERY</small>
          <h2>Explore creators</h2>
        </div>
        <div>
          {[
            [-1, ArrowLeft],
            [0, paused ? Play : Pause],
            [1, ArrowRight],
          ].map(([n, Icon]) => {
            const I = Icon as typeof Pause;
            return (
              <button
                key={String(n)}
                aria-label={
                  n === 0
                    ? paused
                      ? "Play discovery"
                      : "Pause discovery"
                    : n === 1
                      ? "Next creators"
                      : "Previous creators"
                }
                onClick={() =>
                  n === 0
                    ? pause(!paused)
                    : rail.current?.scrollBy({ left: Number(n) * 250 })
                }
              >
                <I size={16} />
              </button>
            );
          })}
        </div>
      </div>
      <div
        className="rail"
        ref={rail}
        onMouseEnter={() => H(true)}
        onMouseLeave={() => H(false)}
        onFocusCapture={() => F(true)}
        onBlurCapture={(e) => F(e.currentTarget.contains(e.relatedTarget))}
        onTouchStart={() => T(true)}
        onTouchEnd={() => T(false)}
        onTouchCancel={() => T(false)}
      >
        {[...list, ...list].map((c, i) => {
          const v = tape(s, c)
              .slice(-24)
              .map((b) => b.close),
            change = (v.at(-1)! / v[0] - 1) * 100;
          return (
            <a
              className="card reelcard"
              key={i}
              aria-hidden={i >= list.length || undefined}
              tabIndex={i >= list.length ? -1 : 0}
              href={"#/creator/" + c.id}
            >
              <div className="row">
                <Avatar c={c} />
                <div>
                  <b>{c.name}</b>
                  <small>
                    {c.id} · {c.category}
                  </small>
                </div>
              </div>
              <div className="row between">
                <b>{money(s.books[c.id].last)}</b>
                <Spark values={v} color={c.color} />
                <small>{signed(change)}</small>
              </div>
            </a>
          );
        })}
      </div>
    </section>
  );
}
