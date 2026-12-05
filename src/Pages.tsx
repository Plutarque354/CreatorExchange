import { useMemo, useState } from "react";
import { ArrowUpRight, Star, SlidersHorizontal } from "lucide-react";
import {
  aggregate,
  categories,
  creators,
  money,
  networks,
  ranges,
  signed,
  type Creator,
  type Range,
} from "./market";
import {
  cap,
  equity,
  freeShares,
  proceeds,
  reserved,
  tape,
  type SimulationState,
} from "./engine";
import { Avatar, Discover, Spark } from "./Discover";
import { Chart } from "./Chart";
import { Ticket, type Submit } from "./Ticket";
export function Stats({ items }: { items: [string, string][] }) {
  return (
    <div className="stats">
      {items.map(([k, v]) => (
        <div key={k}>
          <small>{k}</small>
          <strong>{v}</strong>
        </div>
      ))}
    </div>
  );
}
export function Detail({
  c,
  s,
  watched,
  toggle,
  submit,
}: {
  c: Creator;
  s: SimulationState;
  watched: boolean;
  toggle: () => void;
  submit: Submit;
}) {
  const [range, r] = useState<Range>("1M"),
    [mode, m] = useState("Line");
  const data = useMemo(() => aggregate(tape(s, c), range), [s, c, range]),
    last = data.at(-1)!.close,
    move = (last / data[0].open - 1) * 100,
    b = s.books[c.id];
  return (
    <>
      <a className="crumb" href="#/market">
        Market / {c.category}
      </a>
      <div className="sectionhead">
        <div className="row">
          <Avatar c={c} />
          <div>
            <small>
              {c.id} · {c.category}
            </small>
            <h1>{c.name}</h1>
          </div>
        </div>
        <button aria-pressed={watched} onClick={toggle}>
          <Star size={16} /> {watched ? "Watching" : "Watch"}
        </button>
      </div>
      <div className="detailgrid">
        <section className="card">
          <div className="sectionhead">
            <div>
              <small>LAST TRADE · CAD</small>
              <div className="price">{money(last)}</div>
              <span className={move >= 0 ? "up" : "down"}>
                {signed(move)} · {range}
              </span>
            </div>
            <select
              aria-label="Chart mode"
              value={mode}
              onChange={(e) => m(e.target.value)}
            >
              <option>Line</option>
              <option>Candles</option>
            </select>
          </div>
          <div className="ranges">
            {Object.keys(ranges).map((x) => (
              <button
                key={x}
                aria-pressed={range === x}
                onClick={() => r(x as Range)}
              >
                {x}
              </button>
            ))}
          </div>
          <Chart rows={data} mode={mode} />
        </section>
        <Ticket key={c.id} c={c} s={s} submit={submit} />
      </div>
      <Stats
        items={[
          [
            range + " volume",
            data.reduce((n, b) => n + b.volume, 0).toLocaleString(),
          ],
          ["Market cap", money(cap(s, c))],
          ["Issued shares", (c.supply + s.issued[c.id]).toLocaleString()],
          ["Offering price", money(c.offer)],
        ]}
      />
      <div className="twocol">
        <section className="card">
          <small>CREATOR PROFILE</small>
          <h2>{c.issuer}</h2>
          <p>
            This fictional independent studio produces {c.work}. Its primary
            offering finances {c.project}.
          </p>
          <h3>Mock disclosure</h3>
          <p>
            Revenue depends on audience retention and sponsorship renewals.
            Production delays could reduce output. These illustrative shares
            have limited demo liquidity.
          </p>
          <p>
            Offering allocation · {1000 - s.issued[c.id]} of 1,000 available at{" "}
            {money(c.offer)}. Issuer financing to date {money(proceeds(s, c))}.
            Issuance fee $0.
          </p>
          <div className="social">
            {networks.map((n) => (
              <button key={n} disabled title="Fictional profile">
                {n}
              </button>
            ))}
          </div>
        </section>
        <section className="card">
          <small>SYNTHETIC LIQUIDITY</small>
          <h2>Order book</h2>
          <dl>
            <dt>Standing bid</dt>
            <dd>
              {b.bids} × {money(b.bid)}
            </dd>
            <dt>Standing ask</dt>
            <dd>
              {b.asks} × {money(b.ask)}
            </dd>
          </dl>
          <h3>Recent secondary fills</h3>
          {s.fills
            .filter((f) => f.symbol === c.id && f.kind !== "offering")
            .slice(-5)
            .reverse()
            .map((f, i) => (
              <p key={i}>
                {f.side} · {f.qty} shares at {money(f.price)}
              </p>
            ))}
          {!s.fills.some((f) => f.symbol === c.id && f.kind !== "offering") && (
            <p>Your simulated fills will appear here.</p>
          )}
          <button onClick={() => submit({ type: "step" })}>
            Advance market one hour
          </button>
        </section>
      </div>
      <Discover current={c} s={s} />
    </>
  );
}
export function Market({
  s,
  watch,
  toggle,
  only,
  search,
}: {
  s: SimulationState;
  watch: string[];
  toggle: (id: string) => void;
  only: boolean;
  search: string;
}) {
  const [cat, C] = useState("All categories"),
    [sort, S] = useState("name"),
    [dir, D] = useState(1);
  const rows = useMemo(
    () =>
      creators.map((c) => {
        const day = aggregate(tape(s, c), "1D");
        return {
          c,
          name: c.name,
          ticker: c.id,
          category: c.category,
          price: s.books[c.id].last,
          change: (s.books[c.id].last / day[0].open - 1) * 100,
          cap: cap(s, c),
          volume: day.reduce((n, b) => n + b.volume, 0),
          spark: day.map((x) => x.close),
        };
      }),
    [s],
  );
  type Field = Exclude<keyof (typeof rows)[number], "c" | "spark">;
  const fields: Field[] = [
    "name",
    "ticker",
    "price",
    "change",
    "cap",
    "volume",
    "category",
  ];
  const shown = rows
    .filter(
      (x) =>
        (!only || watch.includes(x.ticker)) &&
        (cat === "All categories" || x.category === cat) &&
        (x.name + " " + x.ticker).toLowerCase().includes(search.toLowerCase()),
    )
    .sort((a, b) => {
      const x = a[sort as Field],
        y = b[sort as Field];
      return (
        dir *
        (typeof x === "number" ? x - Number(y) : x.localeCompare(String(y)))
      );
    });
  return (
    <>
      <small>EXCHANGE / {only ? "PERSONAL" : "OVERVIEW"}</small>
      <h1>{only ? "Watchlist" : "Creator market"}</h1>
      {!only && (
        <div className="feature">
          <div>
            <small>FEATURED CREATOR · MUSIC</small>
            <h2>Echo Vale</h2>
            <p>Independent rhythm sessions &amp; tour films</p>
            <a href="#/creator/ECHO">
              Open creator <ArrowUpRight size={16} />
            </a>
          </div>
          <div className="wave" aria-hidden="true">
            {Array.from({ length: 50 }, (_, i) => (
              <i
                key={i}
                style={{
                  height:
                    12 +
                    70 * Math.abs(Math.sin(i * 0.23) * Math.cos(i * 0.64)) +
                    "%",
                }}
              />
            ))}
          </div>
        </div>
      )}
      {!only && (
        <Stats
          items={[
            ["Listed creators", String(creators.length)],
            [
              "24h share volume",
              rows.reduce((n, x) => n + x.volume, 0).toLocaleString(),
            ],
            [
              "Market advancing",
              rows.filter((x) => x.change > 0).length + " / 12",
            ],
            ["Demo buying power", money(s.cash - reserved(s))],
          ]}
        />
      )}
      <div className="sectionhead">
        <h2>{only ? "Saved creators" : "Market listings"}</h2>
        <div className="row">
          <SlidersHorizontal size={15} />
          <select
            aria-label="Category filter"
            value={cat}
            onChange={(e) => C(e.target.value)}
          >
            {["All categories", ...categories].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="scroll card tablecard">
        <table>
          <thead>
            <tr>
              <th>Save</th>
              {fields.map((f, i) => (
                <th
                  key={f}
                  aria-sort={
                    sort === f
                      ? dir === 1
                        ? "ascending"
                        : "descending"
                      : "none"
                  }
                >
                  <button
                    onClick={() => {
                      D(sort === f ? -dir : 1);
                      S(f);
                    }}
                  >
                    {
                      [
                        "Creator",
                        "Ticker",
                        "Price",
                        "24h change",
                        "Market cap",
                        "24h volume",
                        "Category",
                      ][i]
                    }{" "}
                    {sort === f ? (dir === 1 ? "↑" : "↓") : "↕"}
                  </button>
                </th>
              ))}
              <th>24h trend</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((x) => (
              <tr
                key={x.ticker}
                onClick={() => (location.hash = "/creator/" + x.ticker)}
              >
                <td>
                  <button
                    aria-label={"Watch " + x.name}
                    aria-pressed={watch.includes(x.ticker)}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggle(x.ticker);
                    }}
                  >
                    <Star
                      size={16}
                      fill={watch.includes(x.ticker) ? "currentColor" : "none"}
                    />
                  </button>
                </td>
                <td>
                  <a className="row" href={"#/creator/" + x.ticker}>
                    <Avatar c={x.c} />
                    <b>{x.name}</b>
                  </a>
                </td>
                <td>{x.ticker}</td>
                <td>{money(x.price)}</td>
                <td className={x.change >= 0 ? "up" : "down"}>
                  {signed(x.change)}
                </td>
                <td>{money(x.cap)}</td>
                <td>{x.volume.toLocaleString()}</td>
                <td>{x.category}</td>
                <td>
                  <Spark
                    values={x.spark}
                    color={x.change >= 0 ? "#79e7cf" : "#ed94a0"}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!shown.length && (
          <p>
            {only
              ? "Star a creator in the market to add it here, or adjust your filters."
              : "No creators match your search."}
          </p>
        )}
      </div>
    </>
  );
}
export function Portfolio({
  s,
  submit,
  reset,
}: {
  s: SimulationState;
  submit: Submit;
  reset: () => void;
}) {
  const held = creators.filter((c) => s.positions[c.id].qty),
    realized = Object.values(s.positions).reduce((v, p) => v + p.realized, 0);
  return (
    <>
      <small>DEMO ACCOUNT</small>
      <h1>Portfolio</h1>
      <Stats
        items={[
          ["Total equity", money(equity(s))],
          ["Cash balance", money(s.cash)],
          ["Market value", money(equity(s) - s.cash)],
          ["Reserved cash", money(reserved(s))],
        ]}
      />
      <div className="card">
        <h2>Account performance</h2>
        <Spark values={s.snapshots} />
        <p>
          {s.snapshots.length} recorded balances · realized P&amp;L{" "}
          {money(realized)}
        </p>
      </div>
      <div className="card">
        <h2>Positions</h2>
        {!held.length && (
          <p>Buy your first demo shares to see positions here.</p>
        )}
        {held.map((c) => {
          const p = s.positions[c.id];
          return (
            <p key={c.id}>
              <a href={"#/creator/" + c.id}>{c.name}</a> · {p.qty} held ·{" "}
              {freeShares(s, c.id)} available · average cost{" "}
              {money(p.basis / p.qty)} · unrealized{" "}
              {money(p.qty * s.books[c.id].last - p.basis)}
            </p>
          );
        })}
      </div>
      <div className="card">
        <h2>Open orders</h2>
        {!s.orders.length && <p>No resting limit orders.</p>}
        {s.orders.map((o) => (
          <p key={o.id}>
            {o.symbol} · {o.side} {o.left} remaining at {money(o.limit)}{" "}
            <button onClick={() => submit({ type: "cancel", order: o.id })}>
              Cancel order
            </button>
          </p>
        ))}
      </div>
      <div className="card">
        <h2>Transaction history</h2>
        {!s.fills.length && <p>Your simulated receipts will appear here.</p>}
        {s.fills
          .slice()
          .reverse()
          .map((f, i) => (
            <p key={i}>
              {new Date(f.time * 1000).toISOString().slice(0, 16)} UTC ·{" "}
              {f.symbol} · {f.kind} {f.side} · {f.qty} × {money(f.price)} · fee{" "}
              {money(f.fee)}
            </p>
          ))}
      </div>
      <button onClick={reset}>Reset demo account</button>
    </>
  );
}
export function Studio({
  draft,
  save,
}: {
  draft: Record<string, string>;
  save: (d: Record<string, string>) => void;
}) {
  const [d, D] = useState(draft),
    set = (k: string, v: string) => D({ ...d, [k]: v, status: "Draft" });
  return (
    <>
      <small>LOCAL WORKSPACE</small>
      <h1>Creator studio</h1>
      <p>
        Prepare a fictional issuer application. Drafts stay in this browser.
      </p>
      <form
        className="card studio"
        onSubmit={(e) => {
          e.preventDefault();
          const next = { ...d, status: "In mock review" };
          D(next);
          save(next);
        }}
      >
        <h2>Issuer application</h2>
        <small>Status · {d.status || "Draft"}</small>
        {[
          "Fictional issuer",
          "Contact placeholder",
          "Target financing (CAD)",
          "Shares to offer",
          "Offer price (CAD)",
        ].map((k, i) => (
          <label key={k}>
            {k}
            <input
              required
              type={i > 1 ? "number" : "text"}
              min={i === 3 ? 1 : 0.01}
              step={i === 3 ? 1 : 0.01}
              value={d[k] || ""}
              onChange={(e) => set(k, e.target.value)}
            />
          </label>
        ))}
        <label>
          Category
          <select
            value={d.category || ""}
            required
            onChange={(e) => set("category", e.target.value)}
          >
            <option value="">Choose category</option>
            {categories.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Mock disclosure
          <textarea
            required
            value={d.disclosure || ""}
            onChange={(e) => set("disclosure", e.target.value)}
          />
        </label>
        <details>
          <summary>Social URL fields</summary>
          {networks.map((n) => (
            <label key={n}>
              {n}
              <input
                type="url"
                pattern="https://.+"
                placeholder="https://"
                value={d[n] || ""}
                onChange={(e) => set(n, e.target.value)}
              />
            </label>
          ))}
        </details>
        <label>
          <input
            required
            type="checkbox"
            checked={d.consent === "yes"}
            onChange={(e) => set("consent", e.target.checked ? "yes" : "")}
          />{" "}
          I consent to this fictional local review.
        </label>
        <div className="row">
          <button type="button" onClick={() => save({ ...d, status: "Draft" })}>
            Save local draft
          </button>
          <button className="primary">Request mock review</button>
        </div>
        {d.status === "In mock review" && (
          <div>
            <h3>Local review</h3>
            <p>
              Record a mock decision. The marketplace continues to display its
              seeded listings.
            </p>
            {["Mock approved", "Changes requested"].map((status) => (
              <button
                type="button"
                key={status}
                onClick={() => {
                  const next = { ...d, status };
                  D(next);
                  save(next);
                }}
              >
                {status}
              </button>
            ))}
          </div>
        )}
      </form>
    </>
  );
}
