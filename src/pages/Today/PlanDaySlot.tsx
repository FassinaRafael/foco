import { useState } from "react";
import { useNavigate } from "react-router";
import { PlanDayCard } from "../../components/today/PlanDayCard";
import type { ISODate, Task } from "../../data/types";
import { planningCandidates, planningSummary, shouldOfferPlanning } from "../../domain/dayPlanning";
import { getDayPlannedOn, markDayPlanned } from "../../lib/dayPlanStore";

/** Hoje's "Planejar o dia" card: once a day on this device, while there is something to plan. */
export function PlanDaySlot({ tasks, today }: { tasks: readonly Task[]; today: ISODate }) {
  const navigate = useNavigate();
  const [plannedOn, setPlannedOn] = useState(getDayPlannedOn);

  const candidates = planningCandidates(tasks, today);
  if (!shouldOfferPlanning(candidates, plannedOn, today)) return null;

  function close() {
    markDayPlanned(today);
    setPlannedOn(today);
  }

  return (
    <PlanDayCard
      summary={planningSummary(candidates)}
      onPlan={() => {
        close();
        void navigate("/planejar");
      }}
      onDismiss={close}
    />
  );
}
