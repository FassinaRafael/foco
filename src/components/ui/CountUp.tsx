import { useCountUp, type CountUpOptions } from "../../lib/useCountUp";

export interface CountUpProps extends CountUpOptions {
  value: number;
}

/** A number that counts up from 0 when it first shows (see `useCountUp`). */
export function CountUp({ value, duration, delay }: CountUpProps) {
  return <>{useCountUp(value, { duration, delay })}</>;
}
