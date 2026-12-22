import { useCallback, useEffect, useState } from "react";
import { Platform } from "react-native";

export const SPEEDS = [1, 2, 5, 10] as const;
export type Speed = (typeof SPEEDS)[number];

/** Moves through the steps of a simulation. Speed is in steps per second. */
export function usePlayer(length: number) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(5);
  const last = length - 1;

  const goTo = useCallback(
    (next: number) => setIndex(Math.min(last, Math.max(0, Math.round(next)))),
    [last]
  );

  const togglePlay = useCallback(() => {
    // Playing from the end starts again
    if (!playing && index === last) setIndex(0);
    setPlaying(!playing);
  }, [playing, index, last]);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(
      () => setIndex((current) => Math.min(last, current + 1)),
      1000 / speed
    );
    return () => clearInterval(timer);
  }, [playing, speed, last]);

  useEffect(() => {
    if (index === last) setPlaying(false);
  }, [index, last]);

  useEffect(() => {
    if (Platform.OS !== "web") return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, [role=button], [role=radio]")) {
        if (event.key === " " || target.matches("input, textarea")) return;
      }
      if (event.key === "ArrowLeft") goTo(index - 1);
      else if (event.key === "ArrowRight") goTo(index + 1);
      else if (event.key === " ") togglePlay();
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo, index, togglePlay]);

  return { index, last, goTo, playing, togglePlay, speed, setSpeed };
}

export type Player = ReturnType<typeof usePlayer>;
