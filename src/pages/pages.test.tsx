import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { routes } from "../app/routes";

function renderRoute(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
}

describe("Foco UI pages", () => {
  it("renders Hoje with progress, tasks, agenda, habits and toggles task completion", async () => {
    const user = userEvent.setup();
    renderRoute("/");

    expect(screen.getByText("Segunda, 14 dez")).toBeInTheDocument();
    expect(screen.getByText("3 de 10 feitos")).toBeInTheDocument();
    expect(screen.getByText("Enviar relatório semanal")).toBeInTheDocument();
    expect(screen.getByText("atrasada")).toBeInTheDocument();
    expect(screen.getByText("Aula de Compiladores")).toBeInTheDocument();

    const checkbox = screen.getByRole("checkbox", {
      name: "Concluir Terminar analisador sintático",
    });
    await user.click(checkbox);
    expect(screen.getByText("4 de 10 feitos")).toBeInTheDocument();
  });

  it("opens QuickCapture from FAB and adds a new task on Hoje", async () => {
    const user = userEvent.setup();
    renderRoute("/");

    await user.click(screen.getByRole("button", { name: "Adicionar item rápido" }));
    const dialog = screen.getByRole("dialog", { name: "Captura rápida" });
    expect(dialog).toBeInTheDocument();

    const input = screen.getByLabelText("Descrição do item");
    await user.type(input, "Estudar árvores B+");
    await user.click(screen.getByRole("button", { name: "Adicionar" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText("Estudar árvores B+")).toBeInTheDocument();
    expect(screen.getByText("3 de 11 feitos")).toBeInTheDocument();
  });

  it("filters Projetos by area and status", async () => {
    const user = userEvent.setup();
    renderRoute("/projetos");

    expect(screen.getByText("Trabalho de Compiladores")).toBeInTheDocument();
    expect(screen.getByText("Dashboard de métricas")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Estágio" }));
    expect(screen.queryByText("Trabalho de Compiladores")).not.toBeInTheDocument();
    expect(screen.getByText("Dashboard de métricas")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Arquivados" }));
    expect(screen.getByText("Nenhum projeto encontrado neste filtro.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(screen.getByText("Trabalho de Compiladores")).toBeInTheDocument();
  });

  it("renders ProjectDetail with tasks, linked notes, and empty state for project without tasks", () => {
    renderRoute("/projetos/proj-compiladores");
    expect(screen.getByRole("heading", { name: "Trabalho de Compiladores" })).toBeInTheDocument();
    expect(screen.getByText("Gramática da linguagem")).toBeInTheDocument();

    renderRoute("/projetos/proj-portfolio");
    expect(screen.getByRole("heading", { name: "Portfólio pessoal" })).toBeInTheDocument();
    expect(screen.getByText("Nenhuma tarefa ainda.")).toBeInTheDocument();
  });

  it("searches Notas and opens NoteEditor", async () => {
    const user = userEvent.setup();
    renderRoute("/notas");

    expect(screen.getByText("Gramática da linguagem")).toBeInTheDocument();
    expect(screen.getByText("1:1 com a gestora")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Buscar notas"), "gestora");
    expect(screen.queryByText("Gramática da linguagem")).not.toBeInTheDocument();
    expect(screen.getByText("1:1 com a gestora")).toBeInTheDocument();

    renderRoute("/notas/note-gramatica");
    expect(screen.getByDisplayValue("Gramática da linguagem")).toBeInTheDocument();
  });

  it("renders Habits, HabitDetail (with interactive completion) and HabitNew", async () => {
    const user = userEvent.setup();
    renderRoute("/habitos");
    expect(screen.getByText("Beber 2 L de água")).toBeInTheDocument();
    expect(screen.getByText("Últimas 12 semanas")).toBeInTheDocument();

    renderRoute("/habitos/habit-leitura");
    expect(screen.getByRole("heading", { name: "Ler 20 minutos" })).toBeInTheDocument();
    const toggleBtn = screen.getByRole("button", { name: "Marcar como feito hoje" });
    await user.click(toggleBtn);
    expect(screen.getByRole("button", { name: "Feito hoje" })).toBeInTheDocument();

    renderRoute("/habitos/novo");
    expect(screen.getByRole("heading", { name: "Novo hábito" })).toBeInTheDocument();
    expect(screen.getByLabelText("Nome do hábito")).toBeInTheDocument();
  });

  it("renders TaskDetail with subtasks and Settings page", () => {
    renderRoute("/tarefas/task-analisador");
    expect(screen.getByDisplayValue("Terminar analisador sintático")).toBeInTheDocument();
    expect(screen.getByText("Escrever testes da gramática")).toBeInTheDocument();

    renderRoute("/ajustes");
    expect(screen.getByRole("heading", { name: "Ajustes" })).toBeInTheDocument();
    expect(screen.getByText("Exportar backup (JSON)")).toBeInTheDocument();
    expect(screen.getByText("Versão 0.1.0")).toBeInTheDocument();
  });

  it("renders empty states for unknown project and task ids", () => {
    renderRoute("/projetos/inexistente");
    expect(screen.getByText("Projeto não encontrado.")).toBeInTheDocument();

    renderRoute("/tarefas/inexistente");
    expect(screen.getByText("Tarefa não encontrada.")).toBeInTheDocument();
  });
});
