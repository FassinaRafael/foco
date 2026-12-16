import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import type { MinuteRange } from "../../domain/blocks";
import { BlockTimePicker } from "./BlockTimePicker";

function Harness({ initial, clashTitle }: { initial: MinuteRange; clashTitle?: string }) {
  const [block, setBlock] = useState(initial);
  return <BlockTimePicker block={block} onBlockChange={setBlock} clashTitle={clashTitle} />;
}

describe("BlockTimePicker", () => {
  it("keeps the duration when the start moves, and the end at least 15 minutes after it", async () => {
    const user = userEvent.setup();
    render(<Harness initial={{ startMin: 600, endMin: 630 }} />);

    await user.click(screen.getByRole("button", { name: "Início 15 minutos antes" }));
    expect(screen.getByText("09:45–10:15 · 30 min")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Fim 15 minutos antes" }));
    expect(screen.getByText("09:45–10:00 · 15 min")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Fim 15 minutos antes" })).toBeDisabled();

    fireEvent.change(screen.getByLabelText("Fim"), { target: { value: "09:00" } });
    expect(screen.getByText("09:45–10:00 · 15 min")).toBeInTheDocument();
  });

  it("steps a typed time to the next quarter hour", async () => {
    const user = userEvent.setup();
    render(<Harness initial={{ startMin: 600, endMin: 630 }} />);

    fireEvent.change(screen.getByLabelText("Início"), { target: { value: "10:07" } });
    expect(screen.getByText("10:07–10:37 · 30 min")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Início 15 minutos depois" }));
    expect(screen.getByText("10:15–10:45 · 30 min")).toBeInTheDocument();
  });

  it("stops at midnight and shows an end at midnight as 23:59", () => {
    render(<Harness initial={{ startMin: 1410, endMin: 1440 }} />);
    expect(screen.getByLabelText("Fim")).toHaveValue("23:59");
    expect(screen.getByRole("button", { name: "Fim 15 minutos depois" })).toBeDisabled();
  });

  it("names the event the block overlaps", () => {
    render(<Harness initial={{ startMin: 600, endMin: 630 }} clashTitle="Aula de inglês" />);
    expect(screen.getByText("Bate com Aula de inglês")).toBeInTheDocument();
    expect(screen.queryByText("Livre")).not.toBeInTheDocument();
  });

  it("moves the day with − and + when it has a Dia row", async () => {
    const user = userEvent.setup();
    function WithDay() {
      const [day, setDay] = useState("2026-12-31");
      const [block, setBlock] = useState<MinuteRange>({ startMin: 600, endMin: 630 });
      return (
        <BlockTimePicker day={day} onDayChange={setDay} block={block} onBlockChange={setBlock} />
      );
    }
    render(<WithDay />);

    await user.click(screen.getByRole("button", { name: "Próximo dia" }));
    expect(screen.getByLabelText("Dia")).toHaveValue("2027-01-01");
    await user.click(screen.getByRole("button", { name: "Dia anterior" }));
    await user.click(screen.getByRole("button", { name: "Dia anterior" }));
    expect(screen.getByLabelText("Dia")).toHaveValue("2026-12-30");
  });
});
