import { apply, initial, type Event } from "./engine";
import { creators } from "./market";
export const key = "creatorexchange.local";
type Entry = { id: string; event: Event };
export interface Account {
  version: 1;
  log: Entry[];
  watch: string[];
  draft: Record<string, string>;
  epoch: string;
}
export const fresh = (): Account => ({
  version: 1,
  log: [],
  watch: [],
  draft: {},
  epoch: "seed",
});
export function replay(a: Account) {
  const ids = new Set<string>();
  return a.log.reduce((s, x) => {
    if (!x || typeof x.id !== "string" || ids.has(x.id))
      throw Error("Invalid transaction ID");
    ids.add(x.id);
    return apply(s, x.event, x.id);
  }, initial());
}
export interface Repository {
  load(): Account;
  save(a: Account): void;
}
export function repository(storage: Storage): Repository {
  return {
    load() {
      const raw = storage.getItem(key);
      if (!raw) return fresh();
      const a = JSON.parse(raw) as Account;
      if (
        a.version !== 1 ||
        typeof a.epoch !== "string" ||
        !Array.isArray(a.log) ||
        !Array.isArray(a.watch) ||
        !a.watch.every((x) => creators.some((c) => c.id === x)) ||
        !a.draft ||
        typeof a.draft !== "object" ||
        !Object.values(a.draft).every((x) => typeof x === "string")
      )
        throw Error(
          "Unreadable or older demo. Reset to start a fresh account.",
        );
      replay(a);
      return a;
    },
    save(a) {
      storage.setItem(key, JSON.stringify(a));
    },
  };
}
export function transact(a: Account, event: Event, id: string) {
  if (a.log.some((x) => x.id === id)) return a;
  apply(replay(a), event, id);
  return { ...a, log: [...a.log, { id, event }] };
}
