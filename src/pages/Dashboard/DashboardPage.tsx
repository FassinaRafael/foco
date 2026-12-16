import { BackHeader } from "../../components/ui/BackHeader";

/** Dashboard overview (/painel): day focus, week progress, project timeline, active projects and month marks. */
export function DashboardPage() {
  return (
    <div className="flex flex-1 flex-col gap-section">
      <BackHeader backTo="/" backLabel="Voltar para Hoje" title="Painel" />
    </div>
  );
}
