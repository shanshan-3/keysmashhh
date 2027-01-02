import { useEffect, useMemo, useRef, useState } from "react";
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  drawShareCard,
  shareCardData,
  shareCardLabel,
} from "./drawShareCard.js";
import "./race-share.css";

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not create PNG"));
    }, "image/png");
  });
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function supportsFileShare() {
  if (
    typeof navigator === "undefined" ||
    typeof navigator.share !== "function" ||
    typeof navigator.canShare !== "function" ||
    typeof File === "undefined"
  ) {
    return false;
  }
  try {
    return navigator.canShare({
      files: [new File([""], "keysmash.png", { type: "image/png" })],
    });
  } catch {
    return false;
  }
}

export default function ShareCard({
  open,
  onClose,
  result,
  ghost,
  shareTitle,
}) {
  const dialogRef = useRef(null);
  const triggerRef = useRef(null);
  const canvasRef = useRef(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  const cardData = useMemo(
    () => shareCardData({ result, ghost, shareTitle }),
    [result, ghost, shareTitle],
  );
  const cardLabel = useMemo(() => shareCardLabel(cardData), [cardData]);
  const canShare = useMemo(() => supportsFileShare(), []);
  const filename = `keysmash-${cardData.wpm}wpm.png`;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && dialog && !dialog.open) {
      triggerRef.current = document.activeElement;
      setStatus("");
      dialog.showModal();
    } else if (!open && dialog?.open) {
      dialog.close();
      triggerRef.current?.focus?.();
    }
  }, [open]);

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    let cancelled = false;
    drawShareCard(canvasRef.current, cardData);
    const fonts = document.fonts;
    if (fonts?.ready) {
      Promise.allSettled([
        fonts.load('600 48px "Fredoka"'),
        fonts.load('500 24px "Fredoka"'),
        fonts.ready,
      ]).then(() => {
        if (!cancelled && canvasRef.current) {
          drawShareCard(canvasRef.current, cardData);
        }
      });
    }
    return () => {
      cancelled = true;
    };
  }, [open, cardData]);

  async function handleCopy() {
    if (busy || !canvasRef.current) return;
    setBusy(true);
    try {
      const pending = canvasToBlob(canvasRef.current);
      const supported =
        navigator.clipboard?.write && typeof ClipboardItem !== "undefined";
      if (supported) {
        try {
          // Safari only allows this in the click itself, so the image is
          // handed over as a promise instead of being awaited first.
          await navigator.clipboard.write([
            new ClipboardItem({ "image/png": pending }),
          ]);
          setStatus("Image copied to your clipboard.");
          return;
        } catch {
          triggerDownload(await pending, filename);
          setStatus(
            "Clipboard access was blocked, so the image was downloaded instead.",
          );
          return;
        }
      }
      const blob = await pending;
      triggerDownload(blob, filename);
      setStatus(
        "Copying images is not available in this browser, so the image was downloaded instead.",
      );
    } catch {
      setStatus("Could not prepare the image. Try downloading again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDownload() {
    if (busy || !canvasRef.current) return;
    setBusy(true);
    try {
      const blob = await canvasToBlob(canvasRef.current);
      triggerDownload(blob, filename);
      setStatus("Image downloaded.");
    } catch {
      setStatus("Could not download the image.");
    } finally {
      setBusy(false);
    }
  }

  async function handleShare() {
    if (busy || !canvasRef.current) return;
    setBusy(true);
    try {
      const blob = await canvasToBlob(canvasRef.current);
      const file = new File([blob], filename, { type: "image/png" });
      await navigator.share({
        files: [file],
        title: "Keysmash result",
      });
      setStatus("Shared.");
    } catch (error) {
      if (error?.name !== "AbortError") {
        setStatus("Could not open the share sheet. Use Download instead.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="share-dialog"
      aria-labelledby="share-heading"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onKeyDown={(e) => {
        if (e.key === "Tab") e.stopPropagation();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          const rect = e.target.getBoundingClientRect();
          if (
            e.clientX < rect.left ||
            e.clientX > rect.right ||
            e.clientY < rect.top ||
            e.clientY > rect.bottom
          ) {
            onClose();
          }
        }
      }}
    >
      <div className="section-heading">
        <h2 id="share-heading">Share result</h2>
        <button type="button" className="text-button" onClick={onClose}>
          Close
        </button>
      </div>
      <div className="share-preview">
        <canvas
          ref={canvasRef}
          width={CARD_WIDTH}
          height={CARD_HEIGHT}
          className="share-card-canvas"
          role="img"
          aria-label={cardLabel}
        />
      </div>
      <div className="share-actions">
        <button
          type="button"
          className="button primary"
          disabled={busy}
          onClick={handleCopy}
        >
          Copy image
        </button>
        <button
          type="button"
          className="button"
          disabled={busy}
          onClick={handleDownload}
        >
          Download
        </button>
        {canShare && (
          <button
            type="button"
            className="button"
            disabled={busy}
            onClick={handleShare}
          >
            Share
          </button>
        )}
      </div>
      <p className="share-status" role="status" aria-live="polite">
        {status}
      </p>
    </dialog>
  );
}
