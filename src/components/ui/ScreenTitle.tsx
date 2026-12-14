interface ScreenTitleProps {
  children: string;
}

export function ScreenTitle({ children }: ScreenTitleProps) {
  return <h1 className="text-title text-primary">{children}</h1>;
}
