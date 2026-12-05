import { creators, history, start, type Candle, type Creator } from "./market";
export type Side = "buy" | "sell";
export type Kind = "market" | "limit" | "offering";
export interface Order {
  id: string;
  symbol: string;
  side: Side;
  kind: Kind;
  qty: number;
  left: number;
  limit: number;
  bps: number;
}
export interface Fill {
  order: string;
  symbol: string;
  side: Side;
  kind: Kind;
  qty: number;
  price: number;
  fee: number;
  time: number;
}
export interface Quote {
  bid: number;
  ask: number;
  bids: number;
  asks: number;
  last: number;
}
export interface Position {
  qty: number;
  basis: number;
  realized: number;
}
export interface SimulationState {
  cash: number;
  books: Record<string, Quote>;
  positions: Record<string, Position>;
  orders: Order[];
  fills: Fill[];
  issued: Record<string, number>;
  step: number;
  bps: number;
  snapshots: number[];
}
export const fee = (gross: number, bps: number) =>
  Math.floor((gross * bps + 5000) / 10000);
const integer = (n: number, max: number) =>
  Number.isSafeInteger(n) && n > 0 && n <= max;
function requireThat(ok: boolean, msg: string) {
  if (!ok) throw Error(msg);
}
export const initial = (): SimulationState => ({
  cash: 1000000,
  books: Object.fromEntries(
    creators.map((c) => {
      const last = history(c).at(-1)!.close;
      return [
        c.id,
        { last, bid: last - 2, ask: last + 2, bids: 18 + c.i, asks: 22 + c.i },
      ];
    }),
  ),
  positions: Object.fromEntries(
    creators.map((c) => [c.id, { qty: 0, basis: 0, realized: 0 }]),
  ),
  orders: [],
  fills: [],
  issued: Object.fromEntries(creators.map((c) => [c.id, 0])),
  step: 0,
  bps: 50,
  snapshots: [1000000],
});
// Per-share ceiling safely covers independently rounded partial fills.
export const reserved = (s: SimulationState) =>
  s.orders
    .filter((o) => o.side === "buy")
    .reduce(
      (v, o) => v + o.left * (o.limit + Math.ceil((o.limit * o.bps) / 10000)),
      0,
    );
export const freeShares = (s: SimulationState, id: string) =>
  s.positions[id].qty -
  s.orders
    .filter((o) => o.side === "sell" && o.symbol === id)
    .reduce((v, o) => v + o.left, 0);
export const equity = (s: SimulationState) =>
  s.cash +
  creators.reduce((v, c) => v + s.positions[c.id].qty * s.books[c.id].last, 0);
export const cap = (s: SimulationState, c: Creator) =>
  (c.supply + s.issued[c.id]) * s.books[c.id].last;
export const proceeds = (s: SimulationState, c: Creator) =>
  s.issued[c.id] * c.offer;
export type Event =
  | {
      type: "trade";
      symbol: string;
      side: Side;
      kind: Kind;
      qty: number;
      limit: number;
    }
  | { type: "cancel"; order: string }
  | { type: "step" }
  | { type: "fee"; bps: number };
function fill(s: SimulationState, o: Order, qty: number, price: number) {
  if (!qty) return;
  const gross = qty * price,
    charge = o.kind === "offering" ? 0 : fee(gross, o.bps),
    p = s.positions[o.symbol];
  if (o.side === "buy") {
    s.cash -= gross + charge;
    p.qty += qty;
    p.basis += gross + charge;
  } else {
    const basis = Math.round((p.basis * qty) / p.qty);
    p.realized += gross - charge - basis;
    p.basis -= basis;
    p.qty -= qty;
    s.cash += gross - charge;
  }
  o.left -= qty;
  s.fills.push({
    order: o.id,
    symbol: o.symbol,
    side: o.side,
    kind: o.kind,
    qty,
    price,
    fee: charge,
    time: start + s.step * 3600,
  });
  if (o.kind !== "offering") s.books[o.symbol].last = price;
}
function match(s: SimulationState, o: Order) {
  const b = s.books[o.symbol],
    buy = o.side === "buy",
    price = buy ? b.ask : b.bid;
  if (o.kind === "limit" && (buy ? price > o.limit : price < o.limit)) return;
  const level = buy ? "asks" : "bids",
    qty = Math.min(o.left, b[level]);
  fill(s, o, qty, price);
  b[level] -= qty;
}
export function apply(prev: SimulationState, e: Event, id: string) {
  const s = structuredClone(prev);
  if (e.type === "trade") {
    const c = creators.find((c) => c.id === e.symbol);
    requireThat(
      !!c &&
        integer(e.qty, 100000) &&
        ["sell", "buy"].includes(e.side) &&
        ["market", "limit", "offering"].includes(e.kind),
      "Choose a listing and a whole quantity from 1 to 100,000.",
    );
    const b = s.books[e.symbol],
      o: Order = { ...e, id, left: e.qty, bps: s.bps };
    if (o.kind === "limit")
      requireThat(
        integer(o.limit, 1000000),
        "Enter a valid limit up to CAD 10,000.",
      );
    const price =
      o.kind === "offering" ? c!.offer : o.kind === "limit" ? o.limit : b.ask;
    const qty =
      o.kind === "market"
        ? Math.min(o.qty, b[o.side === "buy" ? "asks" : "bids"])
        : o.qty;
    requireThat(
      qty > 0,
      "No standing liquidity. Advance the market to refresh quotes.",
    );
    if (o.side === "buy") {
      const cost =
        qty * price +
        (o.kind === "limit"
          ? qty * Math.ceil((price * s.bps) / 10000)
          : o.kind === "market"
            ? fee(qty * price, s.bps)
            : 0);
      requireThat(
        cost <= s.cash - reserved(s),
        "Insufficient available demo cash.",
      );
    } else
      requireThat(
        o.qty <= freeShares(s, o.symbol),
        "Insufficient available shares.",
      );
    if (o.kind === "offering") {
      requireThat(
        o.side === "buy" && o.qty <= 1000 - s.issued[o.symbol],
        "Offering supply unavailable.",
      );
      fill(s, o, o.qty, price);
      s.issued[o.symbol] += o.qty;
    } else {
      match(s, o);
      if (o.kind === "limit" && o.left) s.orders.push(o);
    }
  } else if (e.type === "step") {
    s.step++;
    for (const c of creators) {
      const b = s.books[c.id],
        mid = Math.max(
          5,
          b.last + Math.round(Math.sin((s.step + c.i) * 1.7) * 12),
        );
      b.ask = mid + 2;
      b.bid = mid - 2;
      b.asks = Math.min(
        22 + c.i,
        c.supply + s.issued[c.id] - s.positions[c.id].qty,
      );
      b.bids = 18 + c.i;
      for (const side of ["buy", "sell"] as const) {
        const orders = s.orders
          .filter((o) => o.symbol === c.id && o.side === side)
          .sort((a, b) =>
            side === "buy" ? b.limit - a.limit : a.limit - b.limit,
          );
        for (const o of orders) match(s, o);
      }
    }
    s.orders = s.orders.filter((o) => o.left);
  } else if (e.type === "cancel") {
    requireThat(
      s.orders.some((o) => o.id === e.order),
      "Order already closed.",
    );
    s.orders = s.orders.filter((o) => o.id !== e.order);
  } else {
    requireThat(
      Number.isInteger(e.bps) && e.bps >= 0 && e.bps <= 1000,
      "Choose 0–1000 basis points.",
    );
    s.bps = e.bps;
  }
  s.snapshots.push(equity(s));
  return s;
}
export function tape(s: SimulationState, c: Creator): Candle[] {
  const rows = history(c).slice(),
    last = rows.pop()!;
  rows.push({ ...last });
  for (const f of s.fills.filter(
    (f) => f.symbol === c.id && f.kind !== "offering",
  )) {
    const prev = rows.at(-1)!;
    if (f.time === prev.time) {
      prev.close = f.price;
      prev.high = Math.max(prev.high, f.price);
      prev.low = Math.min(prev.low, f.price);
      prev.volume += f.qty;
    } else
      rows.push({
        time: f.time,
        open: f.price,
        high: f.price,
        low: f.price,
        close: f.price,
        volume: f.qty,
      });
  }
  const time = start + s.step * 3600,
    previous = rows.at(-1)!;
  if (previous.time < time) {
    const price = previous.close;
    rows.push({
      time,
      open: price,
      high: price,
      low: price,
      close: price,
      volume: 0,
    });
  }
  return rows;
}
