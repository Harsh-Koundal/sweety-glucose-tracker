import { useEffect, useState } from "react";
import { api, message } from "./api";
export const slots = {
  MORNING_FASTING: "Morning (fasting)",
  AFTER_BREAKFAST: "After breakfast",
  AFTER_LUNCH: "After lunch",
  AFTER_DINNER: "After dinner",
};
export const format = (day) =>
  new Date(day).toLocaleDateString("en-GB", {
    timeZone: "UTC",
    dateStyle: "medium",
  });
export function useData(url, version = 0) {
  const [state, set] = useState({});
  const key = url + ":" + version;
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    api
      .get(url, { signal: controller.signal })
      .then(({ data }) => set({ ...data, key }))
      .catch((e) => {
        if (!controller.signal.aborted) set({ key, error: message(e) });
      });
    return () => controller.abort();
  }, [key, url]);
  return state.key === key ? state : {};
}
