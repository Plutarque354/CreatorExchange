import { useEffect, useRef, useState } from "react";
import {
  createChart,
  LineSeries,
  CandlestickSeries,
  HistogramSeries,
  type UTCTimestamp,
  ColorType,
} from "lightweight-charts";
import { money, type Candle } from "./market";
export function Chart({ rows, mode }: { rows: Candle[]; mode: string }) {
  const host = useRef<HTMLDivElement>(null),
    [hover, setHover] = useState<Candle>();
  useEffect(() => {
    setHover(undefined);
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
    if (mode === "Line")
      chart
        .addSeries(LineSeries, { color: "#79e7cf", lineWidth: 2 })
        .setData(data);
    else
      chart
        .addSeries(CandlestickSeries, {
          upColor: "#79e7cf",
          downColor: "#ec8895",
          borderVisible: false,
          wickUpColor: "#79e7cf",
          wickDownColor: "#ec8895",
        })
        .setData(data);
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
    chart.timeScale().fitContent();
    chart.subscribeCrosshairMove((p) =>
      setHover(rows.find((c) => c.time === p.time)),
    );
    return () => chart.remove();
  }, [rows, mode]);
  const c = hover ?? rows.at(-1)!;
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
    </>
  );
}
