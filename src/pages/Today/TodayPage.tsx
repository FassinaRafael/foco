import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Welcome } from "../../components/onboarding/Welcome";
import { useIsDatabaseEmpty } from "../../data/hooks/useCollections";
import { loadSeed } from "../../data/seed";
import { useToday } from "../../lib/useNow";
import { hasSeenWelcome, markWelcomeSeen } from "../../lib/welcome";
import { TodayDashboard } from "./TodayDashboard";
import { hasTodayShortcut } from "./useTodayShortcuts";

/** Hoje, or the welcome screen on a first open (empty database, never dismissed here). */
export function TodayPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isEmpty = useIsDatabaseEmpty();
  const today = useToday();
  const [welcomeSeen, setWelcomeSeen] = useState(hasSeenWelcome);
  const [loadingExamples, setLoadingExamples] = useState(false);

  if (isEmpty === undefined) return null;
  // A shortcut of the app icon goes straight to its action, even on a first open.
  if (!isEmpty || welcomeSeen || hasTodayShortcut(searchParams)) return <TodayDashboard />;

  function dismiss() {
    markWelcomeSeen();
    setWelcomeSeen(true);
  }

  async function handleLoadExamples() {
    setLoadingExamples(true);
    try {
      await loadSeed(today);
    } finally {
      setLoadingExamples(false);
      dismiss();
    }
  }

  return (
    <Welcome
      busy={loadingExamples}
      onStart={dismiss}
      onLoadExamples={() => void handleLoadExamples()}
      onRestore={() => {
        dismiss();
        void navigate("/ajustes");
      }}
    />
  );
}
