import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import { BackHeader } from "./BackHeader";
import { Chip } from "./Chip";
import { Input } from "./Input";
import { SegmentedControl } from "./SegmentedControl";

describe("UI primitives UX fixes", () => {
  it("gives Chip a 44px touch target and truncatable label", () => {
    render(<Chip>Projeto com nome extremamente longo para testar truncamento</Chip>);
    const button = screen.getByRole("button");
    expect(button.className).toContain("min-h-touch");
    expect(button.className).toContain("max-w-full");
    expect(screen.getByText(/Projeto com nome/).className).toContain("truncate");
  });

  it("gives SegmentedControl 44px touch targets and supports arrow/Home/End keys", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SegmentedControl
        role="radiogroup"
        ariaLabel="Tema"
        value="system"
        onChange={onChange}
        options={[
          { value: "system", label: "Sistema" },
          { value: "light", label: "Claro" },
          { value: "dark", label: "Escuro" },
        ]}
      />,
    );

    const radios = screen.getAllByRole("radio");
    expect(radios[0]?.className).toContain("min-h-touch");

    radios[0]?.focus();
    await user.keyboard("{ArrowRight}");
    expect(onChange).toHaveBeenCalledWith("light");
    expect(radios[1]).toHaveFocus();

    await user.keyboard("{End}");
    expect(onChange).toHaveBeenCalledWith("dark");
    expect(radios[2]).toHaveFocus();

    await user.keyboard("{Home}");
    expect(onChange).toHaveBeenCalledWith("system");
    expect(radios[0]).toHaveFocus();
  });

  it("allows BackHeader right slot to shrink instead of overlapping the back button", () => {
    render(
      <MemoryRouter>
        <BackHeader backTo="/notas" right={<Chip>Projeto muito longo</Chip>} />
      </MemoryRouter>,
    );
    const chipButton = screen.getByRole("button");
    expect(chipButton.parentElement?.className).toContain("min-w-0");
    expect(chipButton.parentElement?.className).not.toContain("shrink-0");
  });

  it("keeps visible keyboard focus styling on Input", () => {
    render(<Input label="Nome" value="" onChange={() => {}} />);
    const input = screen.getByLabelText("Nome");
    expect(input.className).toContain("focus-visible:outline-2");
    expect(input.className).toContain("focus-visible:outline-accent");
  });
});
