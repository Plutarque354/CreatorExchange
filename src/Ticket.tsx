import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { money, type Creator } from "./market";
import {
  fee,
  reserved,
  freeShares,
  type Event,
  type SimulationState,
  type Side,
  type Kind,
} from "./engine";
export type Submit = (event: Event, id?: string) => Promise<boolean>;
export function Ticket({
  c,
  s,
  submit,
}: {
  c: Creator;
  s: SimulationState;
  submit: Submit;
}) {
  const [side, sideTo] = useState<Side>("buy"),
    [kind, kindTo] = useState<Kind>("market"),
    [quantity, Q] = useState("1"),
    [limit, L] = useState((s.books[c.id].ask / 100).toFixed(2)),
    [review, R] = useState(""),
    [receipt, S] = useState("");
  const b = s.books[c.id],
    q = Number(quantity),
    lp = Math.round(Number(limit) * 100),
    available = side === "buy" ? b.asks : b.bids,
    quote = side === "buy" ? b.ask : b.bid;
  const crossing =
      kind !== "limit" || (side === "buy" ? lp >= quote : lp <= quote),
    fill =
      kind === "offering"
        ? Math.min(q, 1000 - s.issued[c.id])
        : crossing
          ? Math.min(q, available)
          : 0;
  const price = kind === "offering" ? c.offer : quote,
    gross = fill * price,
    charge = kind === "offering" ? 0 : fee(gross, s.bps);
  const signature = JSON.stringify([
    side,
    kind,
    quantity,
    limit,
    s.step,
    s.bps,
    s.cash,
    s.fills.length,
    s.orders.length,
  ]);
  const edit = () => {
    R("");
    S("");
  };
  return (
    <section className="card ticket">
      <small>SIMULATED TRADING</small>
      <h2>Order ticket</h2>
      <div className="switch">
        {(["buy", "sell"] as const).map((x) => (
          <button
            key={x}
            aria-pressed={side === x}
            onClick={() => {
              sideTo(x);
              if (x === "sell" && kind === "offering") kindTo("market");
              edit();
            }}
          >
            {x === "buy" ? "Buy" : "Sell"}
          </button>
        ))}
      </div>
      <label>
        Order type
        <select
          value={kind}
          onChange={(e) => {
            kindTo(e.target.value as Kind);
            edit();
          }}
        >
          <option value="market">Market order</option>
          <option value="limit">Limit order</option>
          {side === "buy" && <option value="offering">Primary offering</option>}
        </select>
      </label>
      <label>
        Shares
        <input
          type="number"
          min="1"
          step="1"
          value={quantity}
          onChange={(e) => {
            Q(e.target.value);
            edit();
          }}
        />
      </label>
      {kind === "limit" && (
        <label>
          Limit price (CAD)
          <input
            type="number"
            step=".01"
            value={limit}
            onChange={(e) => {
              L(e.target.value);
              edit();
            }}
          />
        </label>
      )}
      <dl>
        <dt>Execution quote</dt>
        <dd>{money(price)}</dd>
        <dt>Immediately fillable</dt>
        <dd>{fill || 0} shares</dd>
        <dt>Fee ({kind === "offering" ? 0 : s.bps} bps)</dt>
        <dd>{money(charge)}</dd>
        <dt>{side === "buy" ? "Fill cost" : "Fill proceeds"}</dt>
        <dd>{money(gross + (side === "buy" ? charge : -charge))}</dd>
      </dl>
      {kind === "limit" && (
        <small>
          Unfilled shares rest at {money(lp)}. Fees on future fills use this
          order’s rate.
        </small>
      )}
      <button
        className="primary"
        disabled={!Number.isSafeInteger(q) || q < 1 || q > 100000}
        onClick={async () => {
          if (review !== signature) {
            R(signature);
            S("");
            return;
          }
          R("");
          if (
            await submit({
              type: "trade",
              symbol: c.id,
              side,
              kind,
              qty: q,
              limit: lp,
            })
          ) {
            S(
              "Confirmed · " +
                fill +
                " filled · fee " +
                money(charge) +
                (q > fill
                  ? kind === "limit"
                    ? " · remainder resting"
                    : " · remainder cancelled"
                  : ""),
            );
          }
        }}
      >
        {review === signature
          ? "Confirm simulated order"
          : "Review " + side + " order"}{" "}
        <ArrowUpRight size={16} />
      </button>
      <small>
        Available{" "}
        {side === "buy"
          ? money(s.cash - reserved(s))
          : freeShares(s, c.id) + " shares"}
      </small>
      {receipt && <p role="status">{receipt}</p>}
    </section>
  );
}
