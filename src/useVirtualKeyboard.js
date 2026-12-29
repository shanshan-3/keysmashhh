import { useEffect, useRef, useState } from "react";

const KEYBOARD_THRESHOLD_PX = 120;
const MAX_PINCH_SCALE = 1.05;
const WIDTH_RESET_PX = 20;
const CLOSED = { open: false, viewportHeight: null };

function measureKeyboard(vv, coarse, typingFocused, baseline) {
  const width = Math.round(window.innerWidth || vv.width || 0);
  const vvHeight = Number.isFinite(vv.height) ? vv.height : 0;
  const layoutHeight = Number.isFinite(window.innerHeight)
    ? window.innerHeight
    : 0;
  const scale = Number.isFinite(vv.scale) ? vv.scale : 1;

  if (
    !baseline.maxHeight ||
    Math.abs(width - baseline.width) > WIDTH_RESET_PX
  ) {
    baseline.width = width;
    baseline.maxHeight = Math.max(vvHeight, layoutHeight);
  } else if (scale <= MAX_PINCH_SCALE) {
    const tallest = Math.max(vvHeight, layoutHeight);
    if (tallest > baseline.maxHeight) baseline.maxHeight = tallest;
  }

  const open =
    Boolean(typingFocused) &&
    coarse.matches &&
    scale <= MAX_PINCH_SCALE &&
    baseline.maxHeight - vvHeight > KEYBOARD_THRESHOLD_PX;

  return { open, viewportHeight: open ? Math.round(vvHeight) : null };
}

// Tracks whether the on-screen phone keyboard is open over the typing field.
export default function useVirtualKeyboard(typingFocused) {
  const [state, setState] = useState(CLOSED);
  const baselineRef = useRef({ width: 0, maxHeight: 0 });
  const focusedRef = useRef(typingFocused);
  focusedRef.current = typingFocused;

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) {
      setState(CLOSED);
      return;
    }
    const coarse = window.matchMedia("(pointer: coarse)");

    function evaluate() {
      const next = measureKeyboard(
        vv,
        coarse,
        focusedRef.current,
        baselineRef.current,
      );
      setState((prev) =>
        prev.open === next.open && prev.viewportHeight === next.viewportHeight
          ? prev
          : next,
      );
    }

    function handleOrientationChange() {
      const width = Math.round(window.innerWidth || vv.width || 0);
      if (Math.abs(width - baselineRef.current.width) > WIDTH_RESET_PX) {
        const vvHeight = Number.isFinite(vv.height) ? vv.height : 0;
        const layoutHeight = Number.isFinite(window.innerHeight)
          ? window.innerHeight
          : 0;
        baselineRef.current = {
          width,
          maxHeight: Math.max(vvHeight, layoutHeight),
        };
      }
      evaluate();
    }

    evaluate();
    vv.addEventListener("resize", evaluate);
    vv.addEventListener("scroll", evaluate);
    window.addEventListener("resize", evaluate);
    window.addEventListener("orientationchange", handleOrientationChange);
    coarse.addEventListener("change", evaluate);
    const screenOrientation = window.screen?.orientation;
    screenOrientation?.addEventListener?.("change", handleOrientationChange);

    return () => {
      vv.removeEventListener("resize", evaluate);
      vv.removeEventListener("scroll", evaluate);
      window.removeEventListener("resize", evaluate);
      window.removeEventListener("orientationchange", handleOrientationChange);
      coarse.removeEventListener("change", evaluate);
      screenOrientation?.removeEventListener?.(
        "change",
        handleOrientationChange,
      );
    };
  }, []);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const coarse = window.matchMedia("(pointer: coarse)");
    const next = measureKeyboard(
      vv,
      coarse,
      typingFocused,
      baselineRef.current,
    );
    setState((prev) =>
      prev.open === next.open && prev.viewportHeight === next.viewportHeight
        ? prev
        : next,
    );
  }, [typingFocused]);

  return state;
}
