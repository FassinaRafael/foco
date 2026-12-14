interface ScreenTitleProps {
  children: string;
  className?: string;
}

export function ScreenTitle({ children, className }: ScreenTitleProps) {
  return (
    <h1 className={["text-title text-primary text-balance", className].filter(Boolean).join(" ")}>
      {children}
    </h1>
  );
}
