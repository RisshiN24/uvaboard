"use client";

import { useEffect, useMemo, useState } from "react";
import { withFlyer } from "@/lib/flyers";

// Poster images are loaded once per URL to learn their aspect ratio, so the board can lay them
// out without jumping. A poster that fails to load falls back to a generated flyer.
const cache = new Map(); // url -> { ar } | { failed: true }
const WAIT_MS = 4000; // lay out anyway after this long

function measure(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const ar = img.naturalWidth ? img.naturalHeight / img.naturalWidth : 1.3;
      resolve({ ar: Math.min(2, Math.max(0.45, ar)) });
    };
    img.onerror = () => resolve({ failed: true });
    img.src = url;
  });
}

// Events with flyer data attached (see withFlyer), plus `ready` once every poster is measured.
export function useFlyers(rawEvents) {
  const [, setTick] = useState(0);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    let live = true;
    const urls = [...new Set((rawEvents ?? []).map((e) => e.poster).filter((u) => u && !cache.has(u)))];
    for (const url of urls) {
      measure(url).then((info) => {
        cache.set(url, info);
        if (live) setTick((t) => t + 1);
      });
    }
    setTimedOut(false);
    const t = setTimeout(() => live && setTimedOut(true), WAIT_MS);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [rawEvents]);

  const list = rawEvents ?? [];
  const pending = list.some((e) => e.poster && !cache.has(e.poster));
  const events = useMemo(
    () =>
      list.map((e) => {
        if (!e.poster) return withFlyer(e);
        const info = cache.get(e.poster);
        if (info?.failed) return withFlyer({ ...e, poster: null });
        return withFlyer({ ...e, ar: info?.ar });
      }),
    [rawEvents, pending]
  );

  return { events, ready: rawEvents != null && (!pending || timedOut) };
}
