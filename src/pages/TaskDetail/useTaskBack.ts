import { useNavigate } from "react-router";

/** Back to where the task was opened from; with no history (a deep link), to `fallback`. */
export function useTaskBack(fallback: string): () => void {
  const navigate = useNavigate();
  return () => {
    const historyIdx = (window.history.state as { idx?: number } | null)?.idx;
    if (historyIdx === 0) {
      navigate(fallback, { replace: true });
    } else {
      navigate(-1);
    }
  };
}
