import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { EventCard } from "./EventCard";
import { WeekDayAgenda } from "./WeekDayAgenda";

const noop = () => {};

describe("EventCard while the event is happening", () => {
  it("shows the time left and a bar filled up to now", () => {
    render(
      <MemoryRouter>
        <EventCard
          timeLabel="09:30–10:30"
          title="Academia"
          to="/agenda/gym"
          countdownLabel="agora"
          progress={0.75}
          remainingLabel="faltam 15 min"
        />
      </MemoryRouter>,
    );
    const card = screen.getByRole("link", {
      name: "Academia, 09:30–10:30, em andamento, faltam 15 min",
    });
    expect(card).toHaveClass("relative", "overflow-hidden");
    expect(screen.getByText("faltam 15 min")).toHaveClass("text-accent-text");
    expect(screen.getByTestId("event-progress")).toHaveStyle({ width: "75%" });
  });

  it("draws no bar for an event that is not happening", () => {
    render(<EventCard timeLabel="12:00–14:45" title="Almoço" />);
    expect(screen.queryByTestId("event-progress")).toBeNull();
  });
});

describe("WeekDayAgenda row while the event is happening", () => {
  it("shows Agora, the time left and the bar, with no separate now line", () => {
    render(
      <WeekDayAgenda
        dayAriaLabel="Quinta, 17 de dezembro"
        allDay={[]}
        sections={[
          {
            period: "Manhã",
            rows: [
              {
                kind: "event",
                key: "event-gym",
                id: "gym",
                title: "Academia",
                timeLabel: "09:30–10:30",
                past: false,
                current: true,
                progress: 0.75,
                remainingLabel: "faltam 15 min",
              },
            ],
          },
        ]}
        onSelectEvent={noop}
        onCreateAt={noop}
        onPrevDay={noop}
        onNextDay={noop}
        onTaskOpen={noop}
        onTaskToggle={noop}
        onDeadlineOpen={noop}
      />,
    );
    expect(
      screen.getByRole("button", {
        name: "Academia, Quinta, 17 de dezembro, 09:30–10:30, em andamento, faltam 15 min",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Agora")).toBeInTheDocument();
    expect(screen.getByTestId("event-progress")).toHaveStyle({ width: "75%" });
    expect(screen.queryByText(/^Agora, /)).toBeNull();
  });
});
