import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Activity,
  BriefcaseBusiness,
  Compass,
  Star,
  PanelsTopLeft,
  Settings,
  Search,
  AudioLines,
} from "lucide-react";
import { creators, start } from "./market";
import { Detail, Market, Portfolio, Studio } from "./Pages";
import {
  fresh,
  key,
  replay,
  repository,
  transact,
  type Account,
} from "./repository";
import type { Submit } from "./Ticket";
import "./style.css";
const nav = [
  ["market", "Market", Compass],
  ["watchlist", "Watchlist", Star],
  ["portfolio", "Portfolio", BriefcaseBusiness],
  ["studio", "Creator studio", PanelsTopLeft],
  ["settings", "Settings", Settings],
] as const;
const route = () => location.hash.replace(/^#\/?/, "") || "market";
function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem("creator-theme") === "light" ? "light" : "dark");
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("creator-theme", theme);
    window.dispatchEvent(new Event("creator-theme"));
  }, [theme]);
  const [path, P] = useState(route),
    [query, Q] = useState(""),
    [msg, M] = useState(""),
    [broken, B] = useState(false);
  const [account, A] = useState<Account>(fresh),
    [ready, Ready] = useState(false);
  const s = useMemo(() => replay(account), [account]);
  useEffect(() => {
    const read = () => {
      try {
        A(repository(localStorage).load());
        B(false);
      } catch (err) {
        M(String(err));
        B(true);
      }
      Ready(true);
    };
    const hash = () => {
        P(route());
        window.scrollTo(0, 0);
      },
      storage = (e: StorageEvent) => {
        if (e.key === key || !e.key) read();
      };
    read();
    addEventListener("hashchange", hash);
    addEventListener("storage", storage);
    return () => {
      removeEventListener("hashchange", hash);
      removeEventListener("storage", storage);
    };
  }, []);
  async function change(fn: (a: Account) => Account, reset = false) {
    try {
      const write = () => {
        const repo = repository(localStorage),
          old = reset ? fresh() : repo.load();
        if (
          !reset &&
          (account.epoch !== old.epoch || account.log.length !== old.log.length)
        ) {
          A(old);
          throw Error("Account changed. Review again.");
        }
        const next = fn(old);
        repo.save(next);
        A(next);
        B(false);
      };
      if (!navigator.locks)
        throw Error(
          "Open the app on localhost or HTTPS for safe browser storage.",
        );
      await navigator.locks.request(key, write);
      M("");
      return true;
    } catch (err) {
      M(err instanceof Error ? err.message : String(err));
      return false;
    }
  }
  const submit: Submit = (event, id = crypto.randomUUID()) =>
    change((a) => transact(a, event, id));
  const reset = () => {
    if (
      confirm(
        "Reset all simulated trades, positions, watchlist and studio drafts?",
      )
    )
      void change(() => ({ ...fresh(), epoch: crypto.randomUUID() }), true);
  };
  const toggle = (id: string) =>
    void change((a) => ({
      ...a,
      watch: a.watch.includes(id)
        ? a.watch.filter((x) => x !== id)
        : [...a.watch, id],
    }));
  const [page, id] = path.split("/"),
    creator = creators.find((c) => c.id === id);
  return (
    <>
      <aside>
        <a href="#/market" className="brand">
          <span>
            <AudioLines />
          </span>
          Creator<span className="brandlight">Exchange</span>
        </a>
        <small className="navlabel">WORKSPACE</small>
        <nav>
          {nav.map(([k, n, I]) => (
            <a
              key={k}
              aria-current={
                page === k || (page === "creator" && k === "market")
                  ? "page"
                  : undefined
              }
              href={"#/" + k}
            >
              <I size={19} />
              <span>{n}</span>
            </a>
          ))}
        </nav>
        <div className="sidefoot">
          <Activity size={16} /> Paper exchange
          <small>Local demo account · CAD</small>
        </div>
      </aside>
      <main>
        <header>
          <label className="search">
            <Search size={16} />
            <input
              aria-label="Search market"
              placeholder="Search creators or tickers"
              value={query}
              onChange={(e) => {
                Q(e.target.value);
                if (page !== "market" && page !== "watchlist")
                  location.hash = "/market";
              }}
            />
          </label>
          <button className="theme-toggle" aria-label="Toggle light or dark mode" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? "☀ Light" : "☾ Dark"}</button>
          <span className="badge">
            <i /> Simulation <span>· Synthetic data</span>
          </span>
        </header>
        <article>
          {msg && (
            <div className="notice" role="alert">
              {msg}
              <button onClick={() => M("")}>Dismiss</button>
            </div>
          )}
          {!ready ? (
            <p>Loading demo account…</p>
          ) : broken ? (
            <section>
              <h1>Account recovery</h1>
              <p>This browser’s saved demo could not be read.</p>
              <button onClick={reset}>Reset demo account</button>
            </section>
          ) : page === "creator" && creator ? (
            <Detail
              key={id}
              c={creator}
              s={s}
              watched={account.watch.includes(id)}
              toggle={() => toggle(id)}
              submit={submit}
            />
          ) : page === "market" || page === "watchlist" ? (
            <Market
              key={page}
              search={query}
              only={page === "watchlist"}
              s={s}
              watch={account.watch}
              toggle={toggle}
            />
          ) : page === "portfolio" ? (
            <Portfolio s={s} submit={submit} reset={reset} />
          ) : page === "studio" ? (
            <Studio
              draft={account.draft}
              save={async (d) => {
                if (await change((a) => ({ ...a, draft: d })))
                  M("Saved locally · " + d.status);
              }}
            />
          ) : page === "settings" ? (
            <>
              <small>WORKSPACE</small>
              <h1>Settings &amp; methodology</h1>
              <section className="card">
                <h2>Simulation controls</h2>
                <p>Account currency · Canadian dollars (CAD)</p>
                <p>
                  Simulation clock ·{" "}
                  {new Date((start + s.step * 3600) * 1000)
                    .toISOString()
                    .slice(0, 16)}{" "}
                  UTC
                </p>
                <button onClick={() => submit({ type: "step" })}>
                  Advance market one hour
                </button>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void submit({
                      type: "fee",
                      bps: Number(new FormData(e.currentTarget).get("bps")),
                    });
                  }}
                >
                  <label>
                    Commission in basis points
                    <input
                      name="bps"
                      type="number"
                      min="0"
                      max="1000"
                      required
                      defaultValue={s.bps}
                    />
                  </label>
                  <button>Save commission</button>
                </form>
                <p>
                  Default 50 basis points (0.5%) per secondary fill, rounded to
                  the nearest cent. Primary issuance is fee-free.
                </p>
              </section>
              <section className="card">
                <h2>Data &amp; methodology</h2>
                <p>
                  All listings, historical candles and counterparty quotes are
                  fictional. Prices change through simulated executions. Advance
                  the clock to refresh standing liquidity and match eligible
                  limit orders. Market capitalization equals the last secondary
                  price times issued shares.
                </p>
                <p>
                  Discovery groups creators by category. Social profiles are
                  placeholders. This browser stores your account and issuer
                  draft. No payments or real securities are involved.
                </p>
                <p>
                  Charts by{" "}
                  <a
                    href="https://www.tradingview.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    TradingView
                  </a>
                  . TradingView Lightweight Charts™ © TradingView, Inc.
                </p>
                <button onClick={reset}>Reset demo account</button>
              </section>
            </>
          ) : (
            <>
              <h1>Listing or page unavailable</h1>
              <a href="#/market">Return to market</a>
            </>
          )}
        </article>
        <footer>CreatorExchange · Fictional listings and simulated CAD</footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
