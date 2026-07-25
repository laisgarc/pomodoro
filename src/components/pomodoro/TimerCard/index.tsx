import { DoodleButton } from "@/components/ui/DoodleButton";
import { DoodleCard } from "@/components/ui/DoodleCard";
import {
  MODE_COLORS,
  MODE_MESSAGES,
  type TimerMode,
} from "../pomodoro-config";
import { useTimerCard } from "./TimerCard.hook";

const MODE_BUTTON_VARIANTS: Record<
  TimerMode,
  "tomato" | "shortBreak" | "longBreak"
> = {
  pomodoro: "tomato",
  short: "shortBreak",
  long: "longBreak",
};

type TimerCardProps = {
  mode: TimerMode;
  secondsLeft: number;
  running: boolean;
  tomatoes: number;
  shake: boolean;
  onToggle: () => void;
  onReset: () => void;
};

export function TimerCard({
  mode,
  secondsLeft,
  running,
  tomatoes,
  shake,
  onToggle,
  onReset,
}: TimerCardProps) {
  const color = MODE_COLORS[mode];
  const { minutes, seconds, radius, progressOffset, progressAngle } =
    useTimerCard({
      mode,
      secondsLeft,
    });

  return (
    <DoodleCard className="mb-3.5 text-center">
      <div className="mb-3 flex justify-center">
        <svg
          aria-label={`Tempo restante: ${minutes} minutos e ${seconds} segundos`}
          role="img"
          width="256"
          height="256"
          viewBox="0 0 280 280"
          className={shake ? "animate-shake" : ""}
        >
          <defs>
            <filter id="timer-sketch">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.025"
                numOctaves="3"
                seed="11"
                result="noise"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="noise"
                scale="3.5"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
          <circle
            cx="140"
            cy="140"
            r={radius}
            fill="none"
            stroke="#ede0d0"
            strokeWidth="15"
            filter="url(#timer-sketch)"
          />
          <circle
            cx="140"
            cy="140"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="15"
            pathLength="100"
            strokeDasharray="100"
            strokeDashoffset={progressOffset}
            strokeLinecap="round"
            transform="rotate(-90 140 140)"
            filter="url(#timer-sketch)"
            className="[transition:stroke-dashoffset_1s_linear,stroke_0.4s_ease]"
          />
          {secondsLeft > 0 && (
            <circle
              cx="140"
              cy="32"
              r="5"
              fill={color}
              transform={`rotate(${progressAngle} 140 140)`}
              className="[transition:transform_1s_linear,fill_0.4s_ease]"
            />
          )}
          {running && (
            <circle
              cx="140"
              cy="140"
              r={radius}
              fill="none"
              stroke={color}
              strokeWidth="4"
              opacity="0"
              className="animate-pulse-ring"
            />
          )}
          <text
            x="140"
            y="130"
            textAnchor="middle"
            dominantBaseline="middle"
            className="fill-ink font-handwriting text-[62px] font-bold"
          >
            {minutes}:{seconds}
          </text>
          <text
            x="140"
            y="168"
            textAnchor="middle"
            className="fill-muted font-handwriting text-base"
          >
            {MODE_MESSAGES[mode]}
          </text>
          {tomatoes > 0 && (
            <text
              x="140"
              y="196"
              textAnchor="middle"
              className="text-lg"
            >
              {"🍅".repeat(Math.min(tomatoes, 5))}
              {tomatoes > 5 ? ` +${tomatoes - 5}` : ""}
            </text>
          )}
        </svg>
      </div>

      <div className="flex justify-center gap-2.5">
        <DoodleButton
          variant={MODE_BUTTON_VARIANTS[mode]}
          size="lg"
          onClick={onToggle}
          className="max-w-[220px] flex-1 border-[3px]"
        >
          {running
            ? "⏸ Pausar"
            : secondsLeft === 0
              ? "↺ De novo!"
              : "▶ Iniciar"}
        </DoodleButton>
        <DoodleButton
          size="md"
          onClick={onReset}
          title="Reiniciar"
          aria-label="Reiniciar timer"
          className="bg-paper text-[22px]"
        >
          ↺
        </DoodleButton>
      </div>
    </DoodleCard>
  );
}
