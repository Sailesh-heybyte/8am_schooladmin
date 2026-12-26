import { useEffect, useState } from "react";

const PHONE_SCREEN_QUERY = "(max-width: 767px)";

export function getIsPhoneScreen() {
  return window.matchMedia(PHONE_SCREEN_QUERY).matches;
}

export function usePhoneScreen() {
  const [isPhoneScreen, setIsPhoneScreen] = useState(getIsPhoneScreen);

  useEffect(() => {
    const media = window.matchMedia(PHONE_SCREEN_QUERY);
    const syncView = () => setIsPhoneScreen(media.matches);
    syncView();
    media.addEventListener("change", syncView);
    return () => media.removeEventListener("change", syncView);
  }, []);

  return isPhoneScreen;
}

export const PHONE_PREVIEW_WIDTH = 336.6;

export const PHONE_PREVIEW_HEIGHT = 687.7;

export function usePhonePreviewScale(enabled) {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    if (!enabled) return undefined;

    const updateScale = () => {
      const next = Math.min(
        1,
        (window.innerWidth - 48) / PHONE_PREVIEW_WIDTH,
        (window.innerHeight - 96) / PHONE_PREVIEW_HEIGHT,
      );
      setScale(Number.isFinite(next) && next > 0 ? next : 1);
    };

    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, [enabled]);

  return enabled ? scale : 1;
}
