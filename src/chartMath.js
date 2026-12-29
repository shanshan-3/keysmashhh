const WINDOW_S = 3;
export const AVERAGE_RUNS = 5;

// One second of typing is only a few key presses, so single seconds jump about.
// Each point averages the last three seconds; the first two have too little
// behind them and are left out. Very short runs are returned as recorded.
export function smoothPace(points) {
  const recorded = points.map((point) => ({
    x: point.second,
    y: Number.isFinite(point.net) ? point.net : null,
  }));
  if (points.length < 6) return recorded;
  return recorded
    .map((point, index) => {
      if (point.y === null) return point;
      let total = 0;
      let seconds = 0;
      for (let i = index; i >= 0; i--) {
        // Half a second of slack absorbs late timer ticks.
        if (recorded[i].x <= point.x - WINDOW_S + 0.5) break;
        if (recorded[i].y === null) continue;
        const length = recorded[i].x - (recorded[i - 1]?.x ?? 0);
        total += recorded[i].y * length;
        seconds += length;
      }
      return { x: point.x, y: Math.round(total / seconds) };
    })
    .slice(2);
}

// How the second half of a test compared with the first, in plain words.
export function paceStory(points) {
  const speeds = points.map(({ y }) => y).filter((y) => y !== null);
  if (points.length && !speeds.some((y) => y > 0))
    return "No words were typed correctly in this test.";
  if (speeds.length < 4) return "How fast you typed, second by second.";
  const mean = (list) =>
    Math.round(list.reduce((sum, y) => sum + y, 0) / list.length);
  const half = Math.floor(speeds.length / 2);
  const first = mean(speeds.slice(0, half));
  const second = mean(speeds.slice(-half));
  if (second - first >= 3)
    return `You sped up, from about ${first} to ${second} words per minute.`;
  if (first - second >= 3)
    return `You slowed down, from about ${first} to ${second} words per minute.`;
  return `You kept a steady pace of about ${mean(speeds)} words per minute.`;
}

// Starts at zero only when the values come near it, so small changes stay visible.
export function axisRange(values, ceiling = Infinity) {
  const low = Math.min(...values);
  const high = Math.max(...values);
  return {
    min: low < high / 2 ? 0 : Math.max(0, Math.floor((low - 2) / 10) * 10),
    max: Math.min(ceiling, Math.max(20, Math.ceil((high + 2) / 10) * 10)),
  };
}
