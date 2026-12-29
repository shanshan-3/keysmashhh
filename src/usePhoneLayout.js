import { useSyncExternalStore } from "react";

export const PHONE_MEDIA_QUERY =
  "(max-width: 767px), (max-height: 500px) and (pointer: coarse)";

const query = window.matchMedia(PHONE_MEDIA_QUERY);

function subscribe(notify) {
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
}

export default function usePhoneLayout() {
  return useSyncExternalStore(subscribe, () => query.matches);
}
