import { chartColor } from "./chartTheme.js";
import { smoothPace } from "./chartMath.js";
import { formatMode } from "./history.js";

export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 630;

const FONT = '"Geist", -apple-system, "Segoe UI", sans-serif';
// Read when drawing, so the card matches the chosen key colors.
let COLORS;
function readColors() {
  const cream = chartColor("--key-cream");
  const glow = chartColor("--key-glow");
  return {
    bg: chartColor("--card-bg"),
    cream,
    creamSide: chartColor("--key-cream-side"),
    creamText: chartColor("--key-cream-text"),
    green: chartColor("--key-green"),
    greenSide: chartColor("--key-green-side"),
    greenText: chartColor("--key-green-text"),
    muted: `${cream}c4`,
    pace: glow,
    paceFill: `${glow}24`,
    baseline: `${cream}29`,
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

function fitLines(ctx, text, maxWidth, sizes, maxLinesForSize) {
  for (const size of sizes) {
    ctx.font = `500 ${size}px ${FONT}`;
    const limit = maxLinesForSize(size);
    const lines = wrapText(ctx, text, maxWidth);
    if (lines.length <= limit) {
      return { size, lineHeight: Math.round(size * 1.28), lines };
    }
  }
  const size = sizes.at(-1);
  ctx.font = `500 ${size}px ${FONT}`;
  const limit = maxLinesForSize(size);
  const lines = wrapText(ctx, text, maxWidth);
  const clipped = lines.slice(0, limit);
  clipped[limit - 1] = truncateLine(
    ctx,
    lines.slice(limit - 1).join(" "),
    maxWidth,
  );
  return { size, lineHeight: Math.round(size * 1.28), lines: clipped };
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

function drawWordmark(ctx, startX, startY) {
  const letters = "KEYSMASH";
  const capW = 44;
  const capH = 40;
  const side = 4;
  const gap = 7;
  const radius = 8;

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `600 21px ${FONT}`;

  for (let i = 0; i < letters.length; i++) {
    const x = startX + i * (capW + gap);
    const green = i === 0;
    roundRectPath(ctx, x, startY + side, capW, capH, radius);
    ctx.fillStyle = green ? COLORS.greenSide : COLORS.creamSide;
    ctx.fill();

    roundRectPath(ctx, x, startY, capW, capH, radius);
    ctx.fillStyle = green ? COLORS.green : COLORS.cream;
    ctx.fill();

    ctx.fillStyle = green ? COLORS.greenText : COLORS.creamText;
    ctx.fillText(letters[i], x + capW / 2, startY + capH / 2 + 1);
  }

  return startX + letters.length * capW + (letters.length - 1) * gap;
}

function drawBestPill(ctx, rightEdge, topY, bestDelta) {
  const pillH = 42;
  const padX = 20;
  const hasDelta = Number.isFinite(bestDelta) && bestDelta > 0;
  const label = "Personal best";
  const deltaText = hasDelta ? `+${Math.round(bestDelta)}` : "";

  ctx.font = `600 20px ${FONT}`;
  const labelW = ctx.measureText(label).width;
  const deltaW = hasDelta ? ctx.measureText(deltaText).width : 0;
  const dividerGap = hasDelta ? 25 : 0;
  const pillW = Math.ceil(padX * 2 + labelW + dividerGap + deltaW);
  const pillX = rightEdge - pillW;

  roundRectPath(ctx, pillX, topY, pillW, pillH, pillH / 2);
  ctx.fillStyle = COLORS.cream;
  ctx.fill();

  ctx.fillStyle = COLORS.creamText;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(label, pillX + padX, topY + pillH / 2 + 0.5);

  if (hasDelta) {
    const dividerX = pillX + padX + labelW + 12;
    ctx.fillStyle = COLORS.creamSide;
    ctx.fillRect(dividerX, topY + 12, 1.5, pillH - 24);

    ctx.fillStyle = COLORS.creamText;
    ctx.fillText(deltaText, dividerX + 13, topY + pillH / 2 + 0.5);
  }
}

function drawPaceChart(ctx, samples, left, right, top, bottom) {
  // Always draw a quiet floor line so 0-sample cards stay anchored.
  ctx.strokeStyle = COLORS.baseline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(left, bottom);
  ctx.lineTo(right, bottom);
  ctx.stroke();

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

  let floorVal = 0;
  let ceilVal = Math.max(20, high * 1.12);
  if (high > 0) {
    if (low === high) {
      floorVal = 0;
      ceilVal = high / 0.65;
    } else if (low >= high * 0.5) {
      // Zoom gently on steady runs so pace shape stays visible without exaggerating noise.
      const spread = high - low;
      floorVal = Math.max(0, low - Math.max(spread * 0.9, high * 0.08));
      ceilVal = high + Math.max(spread * 0.35, high * 0.04);
    } else {
      floorVal = 0;
      ceilVal = high * 1.12;
    }
  }
  const range = Math.max(1, ceilVal - floorVal);
  const mapY = (value) =>
    bottom - 4 - (Math.max(0, value - floorVal) / range) * (height - 12);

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

  const traceCurve = () => {
    ctx.moveTo(coords[0].x, coords[0].y);
    if (coords.length === 2) {
      ctx.lineTo(coords[1].x, coords[1].y);
      return;
    }
    for (let i = 1; i < coords.length - 1; i++) {
      const midX = (coords[i].x + coords[i + 1].x) / 2;
      const midY = (coords[i].y + coords[i + 1].y) / 2;
      ctx.quadraticCurveTo(coords[i].x, coords[i].y, midX, midY);
    }
    const last = coords.at(-1);
    ctx.lineTo(last.x, last.y);
  };

  ctx.beginPath();
  traceCurve();
  ctx.lineTo(coords.at(-1).x, bottom);
  ctx.lineTo(coords[0].x, bottom);
  ctx.closePath();
  ctx.fillStyle = COLORS.paceFill;
  ctx.fill();

  ctx.beginPath();
  traceCurve();
  ctx.strokeStyle = COLORS.pace;
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
}

export function drawShareCard(canvas, rawData) {
  COLORS = readColors();
  if (!canvas) return;
  if (canvas.width !== CARD_WIDTH) canvas.width = CARD_WIDTH;
  if (canvas.height !== CARD_HEIGHT) canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const data =
    rawData && typeof rawData.testName === "string"
      ? rawData
      : shareCardData(rawData);

  const padX = 72;
  const rightEdge = CARD_WIDTH - padX;

  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);

  drawWordmark(ctx, padX, 52);

  if (data.isBest) {
    drawBestPill(ctx, rightEdge, 53, data.bestDelta);
  }

  // Huge WPM hero on the left.
  const wpmStr = String(data.wpm);
  let wpmSize = 240;
  ctx.font = `600 ${wpmSize}px ${FONT}`;
  let wpmWidth = ctx.measureText(wpmStr).width;
  if (wpmWidth > 490) {
    wpmSize = Math.max(120, Math.floor((wpmSize * 490) / wpmWidth));
    ctx.font = `600 ${wpmSize}px ${FONT}`;
    wpmWidth = ctx.measureText(wpmStr).width;
  }

  const wpmX = padX - 6;
  const wpmBaseline = 328;
  ctx.fillStyle = COLORS.cream;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(wpmStr, wpmX, wpmBaseline);

  ctx.font = `500 28px ${FONT}`;
  const wpmLabel = "words per minute";
  const labelWidth = ctx.measureText(wpmLabel).width;
  ctx.fillStyle = COLORS.muted;
  ctx.fillText(wpmLabel, padX, 374);

  // Accuracy, test name and ghost outcome sit beside the WPM block.
  const leftRight = Math.max(wpmX + wpmWidth, padX + labelWidth);
  const colX = Math.max(440, Math.min(608, Math.round(leftRight + 76)));
  const colWidth = rightEdge - colX;

  ctx.font = `600 72px ${FONT}`;
  ctx.fillStyle = COLORS.cream;
  ctx.fillText(`${data.acc}%`, colX, 224);

  ctx.font = `500 24px ${FONT}`;
  ctx.fillStyle = COLORS.muted;
  ctx.fillText("accuracy", colX, 258);

  const maxNameLines = (size) => {
    if (data.ghostText) return size >= 26 ? 2 : 2;
    return size >= 26 ? 2 : 3;
  };
  const nameLayout = fitLines(
    ctx,
    data.testName,
    colWidth,
    [30, 26, 22, 19],
    maxNameLines,
  );
  ctx.font = `500 ${nameLayout.size}px ${FONT}`;
  ctx.fillStyle = COLORS.cream;
  let cursorY = 312;
  for (const line of nameLayout.lines) {
    ctx.fillText(line, colX, cursorY);
    cursorY += nameLayout.lineHeight;
  }

  if (data.ghostText) {
    const ghostLayout = fitLines(
      ctx,
      data.ghostText,
      colWidth,
      [24, 21, 18],
      () => 2,
    );
    ctx.font = `600 ${ghostLayout.size}px ${FONT}`;
    ctx.fillStyle = COLORS.pace;
    let ghostY = Math.min(392, cursorY + 8);
    for (const line of ghostLayout.lines) {
      ctx.fillText(line, colX, ghostY);
      ghostY += ghostLayout.lineHeight;
    }
  }

  // Pace line across the lower third.
  drawPaceChart(ctx, data.samples, padX, rightEdge, 434, 550);

  // Site host bottom right.
  if (data.host) {
    ctx.font = `500 22px ${FONT}`;
    ctx.fillStyle = COLORS.muted;
    ctx.textAlign = "right";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(truncateLine(ctx, data.host, 560), rightEdge, 592);
  }
}
