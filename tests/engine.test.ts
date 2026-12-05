import test from "node:test";
import assert from "node:assert/strict";
import {
  initial,
  apply,
  cap,
  fee,
  freeShares,
  reserved,
  proceeds,
  tape,
  type Event,
} from "../src/engine";
import { aggregate, creators, history } from "../src/market";
import { fresh, replay, repository, transact } from "../src/repository";
const c = creators[0],
  base = initial(),
  price = base.books.ECHO.ask;
const trade = (
  opts: Partial<Extract<Event, { type: "trade" }>> = {},
): Event => ({
  type: "trade",
  symbol: c.id,
  side: "buy",
  kind: "market",
  qty: 1,
  limit: 0,
  ...opts,
});
test("fees round half cents up", () => {
  assert.equal(fee(100, 50), 1);
  assert.equal(fee(99, 50), 0);
});
test("secondary receipts reconcile with cost basis, cash and realized gain", () => {
  const b = apply(base, trade({ qty: 2 }), "a"),
    s = apply(b, trade({ side: "sell" }), "b"),
    cost = 2 * price + fee(2 * price, 50),
    net = s.books.ECHO.bid - fee(s.books.ECHO.bid, 50);
  assert.equal(b.cash, base.cash - cost);
  assert.equal(b.positions.ECHO.basis, cost);
  assert.equal(s.cash, b.cash + net);
  assert.equal(s.positions.ECHO.realized, net - Math.round(cost / 2));
  assert.equal(proceeds(s, c), 0);
  assert.equal(base.fills.length, 0);
});
test("rejects invalid sizes, overdraft, oversell", () => {
  for (const qty of [0, -1, 2.5, NaN, Infinity, 100001])
    assert.throws(() => apply(base, trade({ qty }), "a"));
  assert.throws(() => apply(base, trade({ side: "sell" }), "a"));
  assert.throws(() =>
    apply(base, trade({ kind: "limit", limit: 500, qty: 10000 }), "a"),
  );
});
test("market fills available size, cancels remainder, updates volume and last", () => {
  const b = apply(base, trade({ qty: 50 }), "a");
  assert.equal(b.positions.ECHO.qty, 22);
  assert.equal(b.orders.length, 0);
  assert.equal(b.books.ECHO.asks, 0);
  assert.equal(tape(b, c).at(-1)!.close, price);
  assert.equal(tape(b, c).at(-1)!.volume, history(c).at(-1)!.volume + 22);
});
test("resting buy reserves and cancellation releases", () => {
  const b = apply(base, trade({ kind: "limit", limit: 10, qty: 100 }), "a");
  assert.equal(reserved(b), 1100);
  assert.equal(reserved(apply(b, { type: "cancel", order: "a" }, "b")), 0);
});
test("sell reserves block an overlapping sale", () => {
  let s = apply(base, trade({ qty: 2 }), "a");
  s = apply(
    s,
    trade({ side: "sell", kind: "limit", qty: 2, limit: price + 100 }),
    "b",
  );
  assert.equal(freeShares(s, "ECHO"), 0);
  assert.throws(() => apply(s, trade({ side: "sell" }), "c"));
});
test("limit fills across ticks, honors price then FIFO", () => {
  let s = apply(base, trade({ qty: 22 }), "empty");
  for (const [id, limit] of [
    ["a", price + 99],
    ["b", price + 100],
    ["c", price + 100],
  ] as const)
    s = apply(s, trade({ qty: 12, kind: "limit", limit }), id);
  s = apply(s, { type: "step" }, "tick");
  assert.deepEqual(
    s.fills.slice(1).map((x) => [x.order, x.qty]),
    [
      ["b", 12],
      ["c", 10],
    ],
  );
  assert.equal(s.orders.find((o) => o.id === "c")?.left, 2);
  assert.ok(s.fills[1].price <= price + 100);
  assert.ok(s.cash >= reserved(s));
});
test("offering proceeds, supply and market cap stay distinct", () => {
  const b = apply(base, trade({ kind: "offering", qty: 1000 }), "offer");
  assert.equal(proceeds(b, c), 1000 * c.offer);
  assert.equal(cap(b, c), (c.supply + 1000) * base.books.ECHO.last);
  assert.equal(b.fills[0].fee, 0);
  assert.throws(() => apply(b, trade({ kind: "offering" }), "exhausted"));
});
test("aggregation conserves interval OHLC and volume", () => {
  const day = history(c).slice(-24),
    bars = aggregate(history(c), "1D");
  assert.deepEqual(day, bars);
  const all = aggregate(history(c), "ALL");
  assert.equal(all.at(-1)?.close, day.at(-1)?.close);
  assert.equal(
    all.reduce((n, x) => n + x.volume, 0),
    history(c).reduce((n, x) => n + x.volume, 0),
  );
});
test("retry idempotency, fresh reset and incompatible storage", () => {
  let a = transact(fresh(), trade(), "x");
  a = transact(a, trade(), "x");
  assert.equal(replay(a).fills.length, 1);
  assert.equal(replay(fresh()).cash, 1000000);
  assert.throws(() =>
    repository({ getItem: () => '{"version":0}' } as Storage).load(),
  );
  assert.throws(() => replay({ ...a, log: [...a.log, ...a.log] }));
});
