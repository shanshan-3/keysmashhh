import { useEffect, useRef } from "react";
import {
  Chart,
  LineController,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Filler,
} from "chart.js";
import { chartColor } from "./chartTheme.js";
import useColorScheme from "./useColorScheme.js";

Chart.register(
  LineController,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Filler,
);

// A vertical line under the pointer.
const guide = {
  id: "guide",
  beforeDatasetsDraw({ ctx, chartArea: area, tooltip }) {
    const x = tooltip?.opacity > 0 && tooltip.dataPoints?.[0]?.element.x;
    if (!x) return;
    ctx.save();
    ctx.beginPath();
    ctx.lineWidth = 1;
    ctx.strokeStyle = chartColor("--control-line");
    ctx.moveTo(x, area.top);
    ctx.lineTo(x, area.bottom);
    ctx.stroke();
    ctx.restore();
  },
};

export default function LineChart({
  data,
  scales,
  tooltip,
  label,
  height = 230,
  className = "",
}) {
  const scheme = useColorScheme();
  const canvas = useRef(null);
  const instance = useRef(null);
  const supplied = useRef(null);
  const current = useRef({ data, scales, tooltip });
  current.current = { data, scales, tooltip };

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const font = { family: "Geist, sans-serif", size: 12 };
    const chart = new Chart(canvas.current, {
      type: "line",
      plugins: [guide],
      data: current.current.data,
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: motion.matches
          ? false
          : { duration: 450, easing: "easeOutQuart" },
        transitions: { resize: { animation: { duration: 0 } } },
        interaction: { mode: "nearest", axis: "x", intersect: false },
        datasets: { line: { clip: false } },
        elements: {
          line: {
            borderColor: chartColor("--accent"),
            borderWidth: 3,
            tension: 0,
          },
          point: {
            backgroundColor: chartColor("--accent"),
            borderColor: chartColor("--accent"),
            radius: 3,
            hoverRadius: 5,
          },
        },
        plugins: {
          tooltip: {
            backgroundColor: chartColor("--surface"),
            borderColor: chartColor("--line"),
            borderWidth: 1,
            padding: 10,
            titleColor: chartColor("--text"),
            bodyColor: chartColor("--text"),
            displayColors: false,
            cornerRadius: 10,
            titleFont: font,
            bodyFont: font,
            animation: motion.matches ? false : { duration: 100 },
            callbacks: current.current.tooltip,
          },
        },
        scales: current.current.scales,
      },
    });
    instance.current = chart;
    supplied.current = JSON.stringify({
      data: current.current.data,
      scales: current.current.scales,
    });
    function preferenceChanged() {
      chart.stop();
      chart.options.animation = motion.matches
        ? false
        : { duration: 250, easing: "easeOutQuart" };
      chart.options.plugins.tooltip.animation = motion.matches
        ? false
        : { duration: 100 };
      chart.update("none");
    }
    motion.addEventListener("change", preferenceChanged);
    let active = true;
    let fontRefresh;
    if (document.fonts.status !== "loaded") {
      document.fonts.ready.then(() => {
        if (active)
          fontRefresh = setTimeout(
            () => {
              if (active) chart.update("none");
            },
            motion.matches ? 0 : 450,
          );
      });
    }
    return () => {
      active = false;
      clearTimeout(fontRefresh);
      motion.removeEventListener("change", preferenceChanged);
      chart.destroy();
      instance.current = null;
    };
  }, [scheme]);

  useEffect(() => {
    const chart = instance.current;
    if (!chart) return;
    chart.options.plugins.tooltip.callbacks = tooltip;
    const signature = JSON.stringify({ data, scales });
    // Parent renders may rebuild equivalent data; only changed measurements animate.
    if (supplied.current === signature) return;
    supplied.current = signature;
    chart.data = data;
    chart.options.scales = scales;
    chart.options.animation = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches
      ? false
      : { duration: 250, easing: "easeOutQuart" };
    chart.update();
  }, [data, scales, tooltip]);

  return (
    <div className={`line-chart ${className}`} style={{ height }}>
      <canvas ref={canvas} role="img" aria-label={label} />
    </div>
  );
}
