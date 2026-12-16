import { useState } from "react";
import { formatCaptureDate, parseCapture } from "../../domain/captureParse";

export type CapturePriority = "low" | "medium" | "high";
export type CaptureDateChoice = "today" | "tomorrow" | "custom" | "none";

export const PRIORITY_LABELS: Record<CapturePriority, string> = {
  low: "Baixa",
  medium: "Média",
  high: "Alta",
};

const PRIORITY_ORDER: CapturePriority[] = ["medium", "high", "low"];

/** Fields the person set with a chip: those win over what the text says. */
interface TouchedFields {
  date: boolean;
  time: boolean;
  project: boolean;
  priority: boolean;
}

const UNTOUCHED: TouchedFields = { date: false, time: false, project: false, priority: false };

interface CaptureFieldsInput {
  text: string;
  /** Read the text only on the Tarefa tab. */
  readText: boolean;
  todayIso: string;
  tomorrowIso: string;
  projects: ReadonlyArray<{ id: string; name: string }>;
  defaultProjectId?: string;
}

/**
 * Date, time, project and priority of the capture. Each one comes from the chips, or from the
 * text while the person hasn't tapped that chip and hasn't pressed Ignorar.
 */
export function useCaptureFields({
  text,
  readText,
  todayIso,
  tomorrowIso,
  projects,
  defaultProjectId,
}: CaptureFieldsInput) {
  const [dateChoice, setDateChoice] = useState<CaptureDateChoice>("today");
  const [customDate, setCustomDate] = useState(todayIso);
  const [dueTime, setDueTime] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string | undefined>(defaultProjectId);
  const [priority, setPriority] = useState<CapturePriority>("medium");
  const [touched, setTouched] = useState<TouchedFields>(UNTOUCHED);
  const [readingOff, setReadingOff] = useState(false);

  const parsed = readText && !readingOff ? parseCapture(text, todayIso, projects) : undefined;
  const textDate = touched.date ? undefined : parsed?.dueDate;
  const textTime = touched.time ? undefined : parsed?.dueTime;
  const textProjectId = touched.project ? undefined : parsed?.projectId;
  const textHigh = !touched.priority && parsed?.highPriority === true;

  const date: CaptureDateChoice = textDate
    ? textDate === todayIso
      ? "today"
      : textDate === tomorrowIso
        ? "tomorrow"
        : "custom"
    : dateChoice;
  const pickedDate = textDate ?? customDate;
  const time = textTime ?? dueTime;
  const projectId = textProjectId ?? selectedProjectId;
  const level: CapturePriority = textHigh ? "high" : priority;

  const understood: string[] = [];
  if (textDate) understood.push(formatCaptureDate(textDate, todayIso));
  if (textTime) understood.push(textTime);
  const textProject = projects.find((project) => project.id === textProjectId);
  if (textProject) understood.push(textProject.name);
  if (textHigh) understood.push(PRIORITY_LABELS.high);

  function touch(field: keyof TouchedFields) {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  }

  const resolvedDate =
    date === "today"
      ? todayIso
      : date === "tomorrow"
        ? tomorrowIso
        : date === "custom"
          ? pickedDate
          : "";

  return {
    title: parsed?.title ?? text.trim(),
    date,
    pickedDate,
    time,
    /** Set when the time on the chip came from the text. */
    textTime,
    projectId,
    priority: level,
    understood,
    /** The task's due date, or "" for none. */
    resolvedDate,
    chooseDate(choice: CaptureDateChoice) {
      touch("date");
      if (choice === "custom" && textDate) setCustomDate(textDate);
      setDateChoice(choice);
    },
    pickDate(value: string) {
      touch("date");
      setDateChoice("custom");
      setCustomDate(value);
    },
    setTime(value: string) {
      touch("time");
      setDueTime(value);
    },
    chooseProject(id: string | undefined) {
      touch("project");
      setSelectedProjectId(id);
    },
    cyclePriority() {
      const idx = PRIORITY_ORDER.indexOf(level);
      touch("priority");
      setPriority(PRIORITY_ORDER[(idx + 1) % PRIORITY_ORDER.length] ?? "medium");
    },
    ignoreText() {
      setReadingOff(true);
    },
    reset() {
      setDateChoice("today");
      setCustomDate(todayIso);
      setDueTime("");
      setSelectedProjectId(defaultProjectId);
      setPriority("medium");
      setTouched(UNTOUCHED);
      setReadingOff(false);
    },
  };
}
