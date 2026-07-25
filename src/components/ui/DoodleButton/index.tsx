import type { ButtonHTMLAttributes } from "react";

type DoodleButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?:
    | "primary"
    | "ghost"
    | "yellow"
    | "green"
    | "tomato"
    | "shortBreak"
    | "longBreak";
  size?: "sm" | "md" | "lg";
};

const VARIANT_CLASSES: Record<
  NonNullable<DoodleButtonProps["variant"]>,
  string
> = {
  primary: "bg-transparent text-ink",
  ghost: "bg-transparent text-ink",
  yellow: "bg-sun text-ink",
  green: "bg-break text-white",
  tomato: "bg-tomato text-white",
  shortBreak: "bg-break text-white",
  longBreak: "bg-long-break text-white",
};

const SIZE_CLASSES: Record<NonNullable<DoodleButtonProps["size"]>, string> = {
  sm: "px-3 py-1.5 text-[15px]",
  md: "px-[22px] py-[11px] text-[19px]",
  lg: "px-10 py-[13px] text-[22px]",
};

export function DoodleButton({
  variant = "ghost",
  size = "md",
  className = "",
  children,
  ...props
}: DoodleButtonProps) {
  return (
    <button
      {...props}
      className={[
        "cursor-pointer select-none rounded-xl border-[2.5px] border-ink",
        "font-handwriting font-bold shadow-[4px_4px_0_#2d1b08]",
        "transition-[background-color,box-shadow,transform] duration-150",
        "active:translate-x-[3px] active:translate-y-[3px] active:shadow-[1px_1px_0_#2d1b08]",
        "disabled:cursor-not-allowed disabled:opacity-65",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      ].join(" ")}
    >
      {children}
    </button>
  );
}
