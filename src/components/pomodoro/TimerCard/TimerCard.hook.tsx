import { DURATIONS, type TimerMode } from "../pomodoro-config";

type UseTimerCardParams = {
  mode: TimerMode;
  secondsLeft: number;
};

export function useTimerCard({
  mode,
  secondsLeft,
}: UseTimerCardParams) {
  const minutes = Math.floor(secondsLeft / 60).toString().padStart(2, "0");
  const seconds = (secondsLeft % 60).toString().padStart(2, "0");
  const radius = 108;
  const progress = secondsLeft / DURATIONS[mode];
  const progressOffset = 100 - progress * 100;
  const progressAngle = progress * 360;

  return {
    minutes,
    seconds,
    radius,
    progressOffset,
    progressAngle,
  };
}
