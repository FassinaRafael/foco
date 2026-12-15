import { Compass } from "lucide-react";
import { useNavigate } from "react-router";
import { BackHeader } from "../../components/ui/BackHeader";
import { EmptyState } from "../../components/ui/EmptyState";

/** Friendly fallback when navigating to an unknown route. */
export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="flex flex-1 flex-col gap-section">
      <BackHeader backTo="/" backLabel="Voltar para Hoje" />
      <EmptyState
        icon={Compass}
        message="Página não encontrada."
        actionLabel="Voltar para Hoje"
        onAction={() => navigate("/")}
      />
    </div>
  );
}
