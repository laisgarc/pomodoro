import type { HTMLAttributes, ReactNode } from "react";

type DoodleCardProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
};

export function DoodleCard({
  children,
  className = "",
  ...props
}: DoodleCardProps) {
  return (
    <div
      {...props}
      className={[
        "rounded-[20px] border-[3px] border-ink bg-card p-6",
        "shadow-[7px_7px_0_#2d1b08]",
        className,
      ].join(" ")}
    >
      {children}
    </div>
  );
}
