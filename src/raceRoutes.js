import { parseMode } from "./engine.js";
import { handleError, normalizeHandle } from "./profiles.js";

export function pageForPath(path) {
  if (isRacePath(path)) return "race";
  if (path === "/daily" || path === "/daily/") return "daily";
  if (path === "/room" || path.startsWith("/room/")) return "room";
  if (path === "/profile") return "owner";
  if (path === "/stats") return "stats";
  if (path.startsWith("/u/")) return "profile";
  return "type";
}

export function raceRequest(path) {
  const parts = path.split("/");
  const owner = parts[1] === "profile";
  let handle = null;
  let mode = "";
  try {
    if (!owner) handle = normalizeHandle(decodeURIComponent(parts[2] || ""));
    mode = decodeURIComponent(parts[owner ? 3 : 4] || "");
  } catch {
    return { owner, valid: false };
  }
  const valid =
    (owner
      ? parts.length === 4 && parts[2] === "race"
      : parts.length === 5 &&
        parts[1] === "u" &&
        parts[3] === "race" &&
        !handleError(handle, true)) && !!parseMode(mode);
  return { owner, handle, mode, valid };
}

export function isRacePath(path) {
  return (
    /^\/profile\/race(?:\/|$)/.test(path) ||
    (path.startsWith("/u/") && path.split("/")[3] === "race")
  );
}
