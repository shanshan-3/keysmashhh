import { chartColor } from "./chartTheme.js";
import { smoothPace } from "./chartMath.js";
import { formatMode } from "./history.js";

export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 630;

const FONT = '"Fredoka", ui-rounded, -apple-system, "Segoe UI", sans-serif';
// The card is a close-up of the keyboard, so everything sits on a key.
const MARGIN = 36;
const GAP = 12;
const ROWS = [
  { y: 36, height: 98 },
  { y: 146, height: 318 },
  { y: 476, height: 118 },
];
const RIGHT = CARD_WIDTH - MARGIN;
// Room kept beside the score for accuracy and the test.
const SCORE_WIDTH = 700;
const DIGIT_WIDTH = 270;

// Read when drawing, so the card matches the chosen key colors.
function readColors() {
  const cream = chartColor("--key-cream");
  const mod = chartColor("--key-mod");
  return {
    desk: chartColor("--key-case"),
    cream: {
      face: cream,
      side: chartColor("--key-cream-side"),
      text: chartColor("--key-cream-text"),
    },
    pop: {
      face: chartColor("--key-green"),
      side: chartColor("--key-green-side"),
      text: chartColor("--key-green-text"),
    },
    // No side color of its own, so the face is darkened.
    mod: { face: mod, side: mod, shade: "rgb(0 0 0 / 0.24)", text: cream },
  };
}

function roundRectPath(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let current = "";

  const pushBroken = (word) => {
    let chunk = "";
    for (const ch of word) {
      const next = chunk + ch;
      if (chunk && ctx.measureText(next).width > maxWidth) {
        lines.push(chunk);
        chunk = ch;
      } else {
        chunk = next;
      }
    }
    return chunk;
  };

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else if (!current) {
      current = pushBroken(word);
    } else {
      lines.push(current);
      current =
        ctx.measureText(word).width <= maxWidth ? word : pushBroken(word);
    }
  }
  if (current) lines.push(current);
  return lines;
}

function truncateLine(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  const suffix = "...";
  let out = text;
  while (out.length > 1 && ctx.measureText(out + suffix).width > maxWidth) {
    out = out.slice(0, -1);
  }
  return out.trimEnd() + suffix;
}

// The largest size at which the text fits, cut short if none does.
function fitLines(ctx, text, maxWidth, sizes, maxLines) {
  let lines = [];
  for (const size of sizes) {
    ctx.font = `600 ${size}px ${FONT}`;
    lines = wrapText(ctx, text, maxWidth);
    if (lines.length <= maxLines) return { size, lines };
  }
  const kept = lines.slice(0, maxLines - 1);
  kept.push(truncateLine(ctx, lines.slice(maxLines - 1).join(" "), maxWidth));
  return { size: sizes.at(-1), lines: kept };
}

export function shareCardData({ result, ghost, shareTitle, host } = {}) {
  const wpm = Number.isFinite(result?.wpm)
    ? Math.max(0, Math.round(result.wpm))
    : 0;
  const acc = Number.isFinite(result?.acc)
    ? Math.max(0, Math.min(100, Number(result.acc.toFixed(1))))
    : 0;
  const testName = String(
    shareTitle || formatMode(result?.mode) || "Typing test",
  ).trim();
  const isBest = Boolean(result?.isBest);
  const prevWpm = Number.isFinite(result?.previous?.wpm)
    ? Math.round(result.previous.wpm)
    : null;
  const bestDelta =
    isBest && prevWpm !== null && wpm > prevWpm ? wpm - prevWpm : null;

  let ghostText = "";
  if (ghost && Number.isFinite(ghost.wpm)) {
    const ghostWpm = Math.round(ghost.wpm);
    const ghostAcc = Number.isFinite(ghost.accuracy)
      ? ghost.accuracy
      : Number.isFinite(ghost.acc)
        ? ghost.acc
        : 0;
    if (wpm > ghostWpm) {
      ghostText = `Beat the ghost by ${wpm - ghostWpm} WPM`;
    } else if (wpm === ghostWpm && acc > ghostAcc) {
      ghostText = "Beat the ghost on accuracy";
    }
  }

  return {
    wpm,
    acc,
    testName,
    samples: Array.isArray(result?.samples) ? result.samples : [],
    isBest,
    bestDelta,
    ghostText,
    host:
      host !== undefined
        ? String(host || "")
        : typeof location !== "undefined"
          ? location.host
          : "",
  };
}

export function shareCardLabel(data) {
  const parts = [
    `Keysmash result card: ${data.wpm} words per minute, ${data.acc}% accuracy, ${data.testName}.`,
  ];
  if (data.isBest) {
    parts.push(
      data.bestDelta > 0
        ? `Personal best, plus ${data.bestDelta} words per minute.`
        : "Personal best.",
    );
  }
  if (data.ghostText) {
    parts.push(`${data.ghostText}.`);
  }
  return parts.join(" ");
}

// Draws one keycap and returns its top face, where the legend goes.
function drawKey(ctx, x, y, width, height, paint) {
  const big = height > 200;
  const radius = big ? 30 : 20;
  const inset = big ? 12 : 8;
  const lip = big ? 26 : 16;
  roundRectPath(ctx, x, y, width, height, radius);
  ctx.fillStyle = paint.side;
  ctx.fill();
  if (paint.shade) {
    ctx.fillStyle = paint.shade;
    ctx.fill();
  }
  const face = {
    x: x + inset,
    y: y + 5,
    width: width - inset * 2,
    height: height - 5 - lip,
  };
  roundRectPath(ctx, face.x, face.y, face.width, face.height, radius - 6);
  ctx.fillStyle = paint.face;
  ctx.fill();
  return face;
}

// Centers on the drawn letters themselves, not on the font's line height.
function centeredBaseline(ctx, middle, sample = "0") {
  const box = ctx.measureText(sample);
  return (
    middle + (box.actualBoundingBoxAscent - box.actualBoundingBoxDescent) / 2
  );
}

function drawLegend(ctx, face, text, size, paint) {
  ctx.font = `600 ${size}px ${FONT}`;
  ctx.fillStyle = paint.text;
  ctx.textAlign = "center";
  ctx.fillText(
    text,
    face.x + face.width / 2,
    centeredBaseline(ctx, face.y + face.height / 2, "H"),
  );
}

// Lines of text, one under the other, centered top to bottom on a key.
function drawStack(ctx, face, lines, paint, padding = 26) {
  ctx.textAlign = "left";
  ctx.fillStyle = paint.text;
  const height = lines.reduce((sum, { size }) => sum + size * 1.26, 0);
  let y = face.y + (face.height - height) / 2;
  for (const { text, size, weight = 600 } of lines) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillText(
      truncateLine(ctx, text, face.width - padding * 2),
      face.x + padding,
      y + size * 0.98,
    );
    y += size * 1.26;
  }
}

function drawPace(ctx, samples, { left, right, top, bottom }, color) {
  const valid = (Array.isArray(samples) ? samples : [])
    .filter(
      (sample) =>
        Number.isFinite(sample?.second) && Number.isFinite(sample?.net),
    )
    .sort((a, b) => a.second - b.second);

  if (!valid.length) return;

  const smoothed = smoothPace(valid).filter(
    (point) => Number.isFinite(point?.x) && Number.isFinite(point?.y),
  );
  if (!smoothed.length) return;

  const width = right - left;
  const height = bottom - top;
  const ys = smoothed.map((point) => Math.max(0, point.y));
  const low = Math.min(...ys);
  const high = Math.max(...ys);

  // A steady run stays a nearly flat line in the middle of the key.
  const range = Math.max(high - low, high * 0.3, 1);
  const middle = (high + low) / 2;
  const mapY = (value) =>
    (top + bottom) / 2 - ((value - middle) / range) * height;

  let coords;
  if (smoothed.length === 1) {
    const y = mapY(smoothed[0].y);
    coords = [
      { x: left, y },
      { x: right, y },
    ];
  } else {
    const minX = smoothed[0].x;
    const maxX = smoothed.at(-1).x;
    const span = maxX - minX;
    coords = smoothed.map((point, index) => ({
      x:
        span > 0
          ? left + ((point.x - minX) / span) * width
          : left + (index / (smoothed.length - 1)) * width,
      y: mapY(point.y),
    }));
  }

  ctx.beginPath();
  ctx.moveTo(coords[0].x, coords[0].y);
  for (let i = 1; i < coords.length - 1; i++) {
    const midX = (coords[i].x + coords[i + 1].x) / 2;
    const midY = (coords[i].y + coords[i + 1].y) / 2;
    ctx.quadraticCurveTo(coords[i].x, coords[i].y, midX, midY);
  }
  const last = coords.at(-1);
  ctx.lineTo(last.x, last.y);
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(last.x, last.y, 10, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function drawTopRow(ctx, data, colors) {
  const { y, height } = ROWS[0];
  const width = 82;
  const step = width + 8;
  [..."KEYSMASH"].forEach((letter, index) => {
    const paint = index === 0 ? colors.pop : colors.cream;
    const face = drawKey(ctx, MARGIN + index * step, y, width, height, paint);
    drawLegend(ctx, face, letter, 36, paint);
  });
  const x = MARGIN + 8 * step - 8 + GAP;
  const face = drawKey(ctx, x, y, RIGHT - x, height, colors.mod);
  // One line if it can be read, otherwise two smaller ones.
  const room = face.width - 40;
  const single = fitLines(ctx, data.testName, room, [34, 30, 27, 25], 1);
  const { size, lines } =
    single.lines[0] === data.testName
      ? single
      : fitLines(ctx, data.testName, room, [27, 24], 2);
  drawStack(
    ctx,
    face,
    lines.map((text) => ({ text, size })),
    colors.mod,
    20,
  );
}

function drawScoreRow(ctx, data, colors) {
  const { y, height } = ROWS[1];
  const digits = [...String(data.wpm)];
  const width = Math.min(
    DIGIT_WIDTH,
    (SCORE_WIDTH - GAP * (digits.length - 1)) / digits.length,
  );
  digits.forEach((digit, index) => {
    const x = MARGIN + index * (width + GAP);
    const face = drawKey(ctx, x, y, width, height, colors.pop);
    drawLegend(ctx, face, digit, Math.min(290, face.width / 0.68), colors.pop);
  });

  const x = MARGIN + digits.length * (width + GAP);
  const half = (height - GAP) / 2;
  const top = drawKey(ctx, x, y, RIGHT - x, half, colors.mod);
  const notes = [];
  if (data.isBest)
    notes.push(
      data.bestDelta > 0
        ? `Personal best, up ${data.bestDelta}`
        : "Personal best",
    );
  if (data.ghostText) notes.push(data.ghostText);
  const label = fitLines(
    ctx,
    "words per minute",
    top.width - 52,
    [notes.length > 1 ? 40 : 48, 40, 36],
    1,
  );
  drawStack(
    ctx,
    top,
    [
      { text: label.lines[0], size: label.size },
      ...notes.map((text) => ({ text, size: 28, weight: 500 })),
    ],
    colors.mod,
  );

  const bottom = drawKey(ctx, x, y + half + GAP, RIGHT - x, half, colors.cream);
  ctx.fillStyle = colors.cream.text;
  ctx.textAlign = "left";
  const accuracy = `${data.acc}%`;
  let size = 92;
  let accuracyWidth;
  let labelWidth;
  do {
    size -= 4;
    ctx.font = `500 ${size / 3}px ${FONT}`;
    labelWidth = ctx.measureText("accuracy").width;
    ctx.font = `600 ${size}px ${FONT}`;
    accuracyWidth = ctx.measureText(accuracy).width;
  } while (size > 48 && accuracyWidth + labelWidth + 64 > bottom.width);
  const baseline = centeredBaseline(ctx, bottom.y + bottom.height / 2);
  ctx.fillText(accuracy, bottom.x + 24, baseline);
  ctx.font = `500 ${size / 3}px ${FONT}`;
  ctx.fillText("accuracy", bottom.x + 24 + accuracyWidth + 16, baseline);
}

// The pace runs along the space bar. Without samples it is a plain one.
function drawBottomRow(ctx, data, colors) {
  const { y, height } = ROWS[2];
  let barRight = RIGHT;
  if (data.host) {
    const { size, lines } = fitLines(ctx, data.host, 340, [30, 26, 22], 1);
    ctx.font = `600 ${size}px ${FONT}`;
    const width = Math.ceil(ctx.measureText(lines[0]).width) + 72;
    const face = drawKey(ctx, RIGHT - width, y, width, height, colors.mod);
    drawLegend(ctx, face, lines[0], size, colors.mod);
    barRight = RIGHT - width - GAP;
  }
  const face = drawKey(ctx, MARGIN, y, barRight - MARGIN, height, colors.cream);
  drawPace(
    ctx,
    data.samples,
    {
      left: face.x + 30,
      right: face.x + face.width - 32,
      top: face.y + 18,
      bottom: face.y + face.height - 18,
    },
    colors.pop.face,
  );
}

export function drawShareCard(canvas, rawData) {
  if (!canvas) return;
  if (canvas.width !== CARD_WIDTH) canvas.width = CARD_WIDTH;
  if (canvas.height !== CARD_HEIGHT) canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const data =
    rawData && typeof rawData.testName === "string"
      ? rawData
      : shareCardData(rawData);
  const colors = readColors();

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = colors.desk;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  drawTopRow(ctx, data, colors);
  drawScoreRow(ctx, data, colors);
  drawBottomRow(ctx, data, colors);
}
