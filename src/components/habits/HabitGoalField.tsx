import { Card } from "../ui/Card";
import { Input } from "../ui/Input";
import { Stepper } from "../ui/Stepper";
import { Switch } from "../ui/Switch";

/** Same limits as domain/habitGoal (components do not import domain rules). */
export const GOAL_MIN = 2;
export const GOAL_MAX = 999;

export interface HabitGoalFieldProps {
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  amount: number;
  onAmountChange: (amount: number) => void;
  unit: string;
  onUnitChange: (unit: string) => void;
}

/** "Meta diária": count the habit up to an amount per day ("8 copos"). */
export function HabitGoalField({
  enabled,
  onEnabledChange,
  amount,
  onAmountChange,
  unit,
  onUnitChange,
}: HabitGoalFieldProps) {
  return (
    <Card as="article" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex flex-col">
          <h2 className="text-body-strong text-primary">Contar quantidade</h2>
          <p className="text-caption text-secondary">Ex.: 8 copos de água por dia.</p>
        </div>
        <Switch checked={enabled} onChange={onEnabledChange} label="Contar quantidade" />
      </div>

      {enabled && (
        <>
          <div className="flex items-center justify-between gap-3">
            <span className="text-body-strong text-primary">Meta diária</span>
            <Stepper
              value={amount}
              onChange={onAmountChange}
              min={GOAL_MIN}
              max={GOAL_MAX}
              label="meta diária"
            />
          </div>
          <Input
            label="Unidade (opcional)"
            placeholder="Ex.: copos"
            value={unit}
            onChange={onUnitChange}
          />
        </>
      )}
    </Card>
  );
}
