import { useEffect, useRef, useState } from "react";
import {
  createChart,
  LineSeries,
  CandlestickSeries,
  HistogramSeries,
  type UTCTimestamp,
  LineStyle,
  ColorType,
} from "lightweight-charts";
import { money, type Candle } from "./market";
export function Chart({ rows, mode }: { rows: Candle[]; mode: string }) {
  const host = useRef<HTMLDivElement>(null),
    [hover, setHover] = useState<Candle>(),
    [points, setPoints] = useState<Candle[]>([]);
  useEffect(() => {
    setHover(undefined);
    setPoints([]);
    const el = host.current!,
      chart = createChart(el, {
        autoSize: true,
        layout: {
          background: { type: ColorType.Solid, color: "#151e28" },
          textColor: "#94a6b5",
          fontSize: 10,
        },
        grid: {
          vertLines: { visible: false },
          horzLines: { color: "#26313c" },
        },
        rightPriceScale: {
          borderVisible: false,
          scaleMargins: { top: 0.1, bottom: 0.24 },
        },
        timeScale: { borderVisible: false, timeVisible: true },
        handleScroll: false,
        handleScale: false,
      });
    const data = rows.map((c) => ({
      ...c,
      time: c.time as UTCTimestamp,
      open: c.open / 100,
      high: c.high / 100,
      low: c.low / 100,
      close: c.close / 100,
      value: c.close / 100,
    }));
    const series = mode === "Line"
      ? chart
        .addSeries(LineSeries, { color: "#79e7cf", lineWidth: 2 })
        
      : chart
        .addSeries(CandlestickSeries, {
          upColor: "#79e7cf",
          downColor: "#ec8895",
          borderVisible: false,
          wickUpColor: "#79e7cf",
          wickDownColor: "#ec8895",
        })
        ;
    series.setData(data);
    const volume = chart.addSeries(HistogramSeries, {
      priceScaleId: "volume",
      lastValueVisible: false,
      priceLineVisible: false,
    });
    volume
      .priceScale()
      .applyOptions({ scaleMargins: { top: 0.87, bottom: 0 } });
    volume.setData(
      rows.map((c) => ({
        time: c.time as UTCTimestamp,
        value: c.volume,
        color: c.close >= c.open ? "#345e5b" : "#57404b",
      })),
    );
    const applyTheme = () => {
      const light = document.documentElement.dataset.theme === "light";
      chart.applyOptions({
        layout: { background: { type: ColorType.Solid, color: light ? "#ffffff" : "#151e28" }, textColor: light ? "#526575" : "#94a6b5" },
        grid: { horzLines: { color: light ? "#e1e8ed" : "#26313c" } },
      });
    };
    applyTheme();
    window.addEventListener("creator-theme", applyTheme);
    let selected: Candle[] = [];
    let lines: ReturnType<typeof series.createPriceLine>[] = [];
    const clear = () => {
      lines.forEach(line => series.removePriceLine(line));
      lines = [];
      selected = [];
      setPoints([]);
    };
    const reset = () => clear();
    el.addEventListener("clear-comparison", reset);
    chart.subscribeClick(p => {
      const candle = rows.find(c => c.time === p.time);
      if (!candle) return;
      if (selected.length === 2) clear();
      selected = [...selected, candle];
      lines.push(series.createPriceLine({
        price: candle.close / 100, color: selected.length === 1 ? "#4388d8" : "#b578d5",
        lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: true,
        title: selected.length === 1 ? "A" : "B",
      }));
      setPoints(selected);
    });
    chart.timeScale().fitContent();
    chart.subscribeCrosshairMove((p) =>
      setHover(rows.find((c) => c.time === p.time)),
    );
    return () => {
      window.removeEventListener("creator-theme", applyTheme);
      el.removeEventListener("clear-comparison", reset);
      chart.remove();
    };
  }, [rows, mode]);
  const c = hover ?? points.at(-1) ?? rows.at(-1)!;
  const [a, b] = [...points].sort((x, y) => x.time - y.time);
  const delta = a && b ? b.close - a.close : 0;
  const pct = a && b && a.close ? delta / a.close * 100 : 0;
  const date = (x: Candle) => new Date(x.time * 1000).toISOString().slice(0, 16).replace("T", " ") + " UTC";
  return (
    <>
      <div
        className="chart"
        ref={host}
        role="img"
        aria-label={mode + " chart of simulated CAD prices and volume"}
      />
      <small className="ohlc">
        {new Date(c.time * 1000).toISOString().slice(0, 16).replace("T", " ")}{" "}
        UTC · O {money(c.open)} · H {money(c.high)} · L {money(c.low)} · C{" "}
        {money(c.close)} · Vol {c.volume}
      </small>
      <div className="chart-comparison" aria-live="polite">
        <p>{points.length === 0 ? "Click or tap a price to inspect it; select a second point to compare." : points.length === 1 ? "A: " + date(points[0]) + " · " + money(points[0].close) + " — select another point." : "From " + date(a) + " (" + money(a.close) + ") to " + date(b) + " (" + money(b.close) + ")"}</p>
        {points.length === 2 && <strong className={delta >= 0 ? "up" : "down"}>{delta >= 0 ? "+" : ""}{money(delta)} · {pct >= 0 ? "+" : ""}{pct.toFixed(2)}%</strong>}
        {points.length > 0 && <button onClick={() => host.current?.dispatchEvent(new Event("clear-comparison"))}>Clear comparison</button>}
      </div>
    </>
  );
}
