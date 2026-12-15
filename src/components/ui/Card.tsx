import type { ReactNode } from "react";

export interface CardProps {
  children: ReactNode;
  as?: "div" | "article" | "li";
  onClick?: () => void;
  className?: string;
}

export function Card({ children, as: Component = "div", onClick, className }: CardProps) {
  return (
    <Component
      onClick={onClick}
      className={["bg-surface rounded-card p-card shadow-hairline", className ?? ""]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </Component>
  );
}
