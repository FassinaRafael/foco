import type { ReactNode } from "react";
import { Section } from "../ui/Section";

export interface AreaGroupProps {
  label: string;
  children: ReactNode;
}

export function AreaGroup({ label, children }: AreaGroupProps) {
  return <Section label={label}>{children}</Section>;
}
