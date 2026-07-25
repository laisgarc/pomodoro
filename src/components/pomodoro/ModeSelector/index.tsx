import {
  MODE_BACKGROUND_CLASSES,
  MODE_LABELS,
  TIMER_MODES,
  type TimerMode,
} from "../pomodoro-config";

type ModeSelectorProps = {
  activeMode: TimerMode;
  onChange: (mode: TimerMode) => void;
};

export function ModeSelector({ activeMode, onChange }: ModeSelectorProps) {
  return (
    <div
      aria-label="Modo do timer"
      role="group"
      className="mb-4 flex justify-center gap-2"
    >
      {TIMER_MODES.map((mode) => {
        const active = activeMode === mode;

        return (
          <button
            key={mode}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(mode)}
            className={[
              "cursor-pointer select-none rounded-[10px] border-[2.5px] border-ink",
              "px-3.5 py-2 font-handwriting text-base font-semibold",
              "transition-all duration-150",
              active
                ? `-translate-x-px -translate-y-px text-white shadow-[3px_3px_0_#2d1b08] ${MODE_BACKGROUND_CLASSES[mode]}`
                : "bg-transparent text-ink shadow-[2px_2px_0_rgba(45,27,8,0.2)]",
            ].join(" ")}
          >
            {MODE_LABELS[mode]}
          </button>
        );
      })}
    </div>
  );
}
