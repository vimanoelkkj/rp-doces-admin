import { useEffect, useState } from "react";

interface ChristmasMotionState {
  isHidden: boolean;
  prefersReducedMotion: boolean;
  isPaused: boolean;
}

function readIsHidden(): boolean {
  if (typeof document === "undefined") return false;
  return document.visibilityState === "hidden";
}

function readReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Monitora visibilidade da aba e preferência de movimento reduzido para suspender
 * animações decorativas natalinas sem consumir CPU em segundo plano.
 */
export function useChristmasMotion(): ChristmasMotionState {
  const [isHidden, setIsHidden] = useState<boolean>(readIsHidden);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(readReducedMotion);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const handleVisibility = () => {
      setIsHidden(document.visibilityState === "hidden");
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
    };
    setPrefersReducedMotion(media.matches);
    if (typeof media.addEventListener === "function") {
      media.addEventListener("change", handleChange);
      return () => media.removeEventListener("change", handleChange);
    }
    return undefined;
  }, []);

  return {
    isHidden,
    prefersReducedMotion,
    isPaused: isHidden || prefersReducedMotion
  };
}
