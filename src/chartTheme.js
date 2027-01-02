export const chartFont = {
  family: "Fredoka, sans-serif",
  size: 12,
  weight: 500,
};

export function chartColor(name) {
  return getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
}

export function chartScales(x, { min = 0, max, ticks }) {
  const muted = chartColor("--muted");
  const rule = chartColor("--line");
  const font = chartFont;
  return {
    x: {
      ...x,
      grid: { display: false },
      border: { display: false },
      ticks: {
        color: muted,
        font,
        maxRotation: 0,
        autoSkip: true,
        maxTicksLimit: 5,
        ...x.ticks,
      },
    },
    y: {
      min,
      max,
      // One width for every chart, so stacked charts line up.
      afterFit: (axis) => {
        axis.width = 48;
      },
      border: { display: false },
      grid: { color: rule },
      ticks: { color: muted, font, maxTicksLimit: 5, ...ticks },
    },
  };
}
