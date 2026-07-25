export type TimerMode = "pomodoro" | "short" | "long";

export type TimerState = {
  mode: TimerMode;
  secondsLeft: number;
  running: boolean;
  endsAt: number | null;
  focusCount: number;
};

export const DURATIONS: Record<TimerMode, number> = {
  pomodoro: 15 * 60,
  short: 5 * 60,
  long: 15 * 60,
};

export const MODE_COLORS: Record<TimerMode, string> = {
  pomodoro: "#e84141",
  short: "#4caf7d",
  long: "#5b8dd9",
};

export const MODE_BACKGROUND_CLASSES: Record<TimerMode, string> = {
  pomodoro: "bg-tomato",
  short: "bg-break",
  long: "bg-long-break",
};

export const MODE_TEXT_CLASSES: Record<TimerMode, string> = {
  pomodoro: "text-tomato",
  short: "text-break",
  long: "text-long-break",
};

export const MODE_LABELS: Record<TimerMode, string> = {
  pomodoro: "🍅 Foco",
  short: "☕ Pausa",
  long: "🌿 Longa",
};

export const MODE_MESSAGES: Record<TimerMode, string> = {
  pomodoro: "— foco total! —",
  short: "— descanse um pouco —",
  long: "— pausa longa ✨ —",
};

export const MODE_TAB_METADATA: Record<
  TimerMode,
  { emoji: string; label: string }
> = {
  pomodoro: { emoji: "🍅", label: "Pomodoro" },
  short: { emoji: "☕", label: "Pausa curta" },
  long: { emoji: "🌿", label: "Pausa longa" },
};

export const TIMER_MODES = Object.keys(MODE_LABELS) as TimerMode[];
