export const start = Date.UTC(2026, 11, 1, 12) / 1000;
const specs = [
  [
    "ECHO",
    "Echo Vale",
    "Music",
    "tour documentaries and live drum sessions",
    "a mobile recording rig",
  ],
  [
    "LOOM",
    "Loom Arcade",
    "Gaming",
    "independent game challenges",
    "a broadcast suite",
  ],
  [
    "ORBT",
    "Orbit Notes",
    "Education",
    "short astronomy courses",
    "an observatory camera",
  ],
  [
    "FERN",
    "Fern Atelier",
    "Lifestyle",
    "small-space gardening films",
    "a greenhouse studio",
  ],
  [
    "BYTE",
    "Byte Quarry",
    "Tech",
    "hardware teardown videos",
    "a measurement bench",
  ],
  [
    "RIDG",
    "Ridge Motion",
    "Sports",
    "alpine training films",
    "a mountain field shoot",
  ],
  [
    "TAPE",
    "Tape Juniper",
    "Music",
    "analog production workshops",
    "a tape restoration desk",
  ],
  [
    "GLCH",
    "Glitch Harbor",
    "Gaming",
    "cooperative speedrun events",
    "a tournament broadcast",
  ],
  [
    "AXIO",
    "Axiom Cove",
    "Education",
    "interactive geometry lessons",
    "an animation workstation",
  ],
  [
    "CLAY",
    "Clay Hours",
    "Lifestyle",
    "ceramic design journals",
    "a studio kiln",
  ],
  [
    "NODE",
    "Node Orchard",
    "Tech",
    "open hardware documentaries",
    "a prototype lab",
  ],
  [
    "PACE",
    "Pace Atlas",
    "Sports",
    "distance running field guides",
    "a regional filming tour",
  ],
] as const;
export const creators = specs.map(([id, name, category, work, project], i) => ({
  id,
  name,
  category,
  work,
  project,
  issuer: name + " Media Inc.",
  color: ["#71dfd1", "#baabff", "#ffbd85", "#acd588", "#92bafc", "#ed9db3"][
    i % 6
  ],
  offer: 650 + i * 135,
  supply: 10000 + i * 1000,
  i,
}));
export type Creator = (typeof creators)[number];
export const categories = [...new Set(creators.map((c) => c.category))];
export const networks = [
  "Instagram",
  "YouTube",
  "Facebook",
  "X",
  "Twitch",
  "TikTok",
  "Website",
];
export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}
const cache = new Map<string, Candle[]>();
export function history(c: Creator) {
  if (cache.has(c.id)) return cache.get(c.id)!;
  let seed = c.i + 17,
    price = 1200 + c.i * 130;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const rows: Candle[] = [];
  for (let k = 0; k < 8760; k++) {
    const open = price;
    price = Math.max(
      150,
      Math.round(open + (rand() - 0.495) * 11 + Math.sin(k / 37 + c.i) * 0.8),
    );
    rows.push({
      time: start - (8759 - k) * 3600,
      open,
      close: price,
      high: Math.max(open, price) + Math.floor(rand() * 7),
      low: Math.min(open, price) - Math.floor(rand() * 7),
      volume: 12 + Math.floor(rand() * 160),
    });
  }
  cache.set(c.id, rows);
  return rows;
}
export const ranges = {
  "1D": [24, 1],
  "1W": [168, 4],
  "1M": [720, 12],
  "3M": [2160, 24],
  "1Y": [8760, 96],
  ALL: [Infinity, 96],
};
export type Range = keyof typeof ranges;
export function aggregate(rows: Candle[], range: Range) {
  const [hours, bucket] = ranges[range],
    end = rows.at(-1)!.time;
  const out: Candle[] = [];
  for (const c of rows) {
    if (c.time <= end - hours * 3600) continue;
    const time = Math.floor(c.time / (bucket * 3600)) * bucket * 3600,
      last = out.at(-1);
    if (last?.time === time) {
      last.high = Math.max(last.high, c.high);
      last.low = Math.min(last.low, c.low);
      last.close = c.close;
      last.volume += c.volume;
    } else out.push({ ...c, time });
  }
  return out;
}
export const money = (c: number) =>
  new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(
    c / 100,
  );
export const signed = (x: number) => (x >= 0 ? "+" : "") + x.toFixed(2) + "%";
