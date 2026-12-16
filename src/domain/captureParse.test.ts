import { describe, expect, it } from "vitest";
import { formatCaptureDate, parseCapture } from "./captureParse";

// Wednesday.
const TODAY = "2026-12-16";
const PROJECTS = [
  { id: "p1", name: "Pessoal" },
  { id: "p2", name: "TCC Final" },
  { id: "p3", name: "Estágio" },
  { id: "p4", name: "Estatística" },
];

function parse(text: string) {
  return parseCapture(text, TODAY, PROJECTS);
}

describe("parseCapture", () => {
  it("reads the example from the spec", () => {
    expect(parse("Dentista sexta 15h #pessoal !")).toEqual({
      title: "Dentista",
      dueDate: "2026-12-18",
      dueTime: "15:00",
      projectId: "p1",
      highPriority: true,
    });
  });

  it("leaves plain text alone", () => {
    expect(parse("Comprar as 3 camisas")).toEqual({ title: "Comprar as 3 camisas" });
    expect(parse("Ler capítulo 4")).toEqual({ title: "Ler capítulo 4" });
  });

  it("reads relative days with or without accents", () => {
    expect(parse("Pagar luz hoje").dueDate).toBe("2026-12-16");
    expect(parse("Pagar luz amanhã").dueDate).toBe("2026-12-17");
    expect(parse("Pagar luz amanha").dueDate).toBe("2026-12-17");
    expect(parse("Pagar luz depois de amanhã")).toEqual({
      title: "Pagar luz",
      dueDate: "2026-12-18",
    });
  });

  it("takes the next weekday, today included, and 'próxima' skips today", () => {
    expect(parse("Aula quarta").dueDate).toBe("2026-12-16");
    expect(parse("Aula próxima quarta").dueDate).toBe("2026-12-23");
    expect(parse("Prova na segunda-feira").dueDate).toBe("2026-12-21");
    expect(parse("Prova segunda feira")).toEqual({ title: "Prova", dueDate: "2026-12-21" });
    expect(parse("Feira no sábado")).toEqual({ title: "Feira", dueDate: "2026-12-19" });
  });

  it("reads 'dia N' as the next day N, skipping months without it", () => {
    expect(parse("Entregar dia 20").dueDate).toBe("2026-12-20");
    expect(parse("Entregar dia 10").dueDate).toBe("2027-01-10");
    expect(parse("Pagar até dia 16").dueDate).toBe("2026-12-16");
    expect(parseCapture("Aluguel dia 31", "2027-02-01", []).dueDate).toBe("2027-03-31");
    expect(parse("Entregar dia 40")).toEqual({ title: "Entregar dia 40" });
  });

  it("reads day/month, rolling a past date into next year", () => {
    expect(parse("Viagem 20/12").dueDate).toBe("2026-12-20");
    expect(parse("Renovar 10/03").dueDate).toBe("2027-03-10");
    expect(parse("Renovar 10/03/2028").dueDate).toBe("2028-03-10");
    expect(parse("Algo 31/02")).toEqual({ title: "Algo 31/02" });
  });

  it("reads times in the usual forms", () => {
    expect(parse("Reunião 9h").dueTime).toBe("09:00");
    expect(parse("Reunião 15h30").dueTime).toBe("15:30");
    expect(parse("Reunião 15:30").dueTime).toBe("15:30");
    expect(parse("Reunião às 15")).toEqual({ title: "Reunião", dueTime: "15:00" });
    expect(parse("Reunião às 15h")).toEqual({ title: "Reunião", dueTime: "15:00" });
    expect(parse("Reunião 25h")).toEqual({ title: "Reunião 25h" });
  });

  it("matches projects without accents, case or spaces, and by a unique start", () => {
    expect(parse("Revisar #tccfinal").projectId).toBe("p2");
    expect(parse("Revisar #tcc").projectId).toBe("p2");
    expect(parse("Relatório #estagio").projectId).toBe("p3");
    // "#est" fits two projects: kept as text.
    expect(parse("Relatório #est")).toEqual({ title: "Relatório #est" });
    expect(parse("Nota #inexistente")).toEqual({ title: "Nota #inexistente" });
  });

  it("only takes the first of each and keeps the rest in the title", () => {
    expect(parse("Ligar amanhã ou sexta")).toEqual({
      title: "Ligar ou sexta",
      dueDate: "2026-12-17",
    });
  });

  it("keeps the text when nothing would be left as the title", () => {
    expect(parse("amanhã 15h")).toEqual({ title: "amanhã 15h" });
  });

  it("ignores punctuation after a word", () => {
    expect(parse("Dentista, sexta, 15h.")).toEqual({
      title: "Dentista,",
      dueDate: "2026-12-18",
      dueTime: "15:00",
    });
  });
});

describe("formatCaptureDate", () => {
  it("says hoje, amanhã or the short date", () => {
    expect(formatCaptureDate("2026-12-16", TODAY)).toBe("hoje");
    expect(formatCaptureDate("2026-12-17", TODAY)).toBe("amanhã");
    expect(formatCaptureDate("2026-12-18", TODAY)).toBe("sex, 18 dez");
    expect(formatCaptureDate("2027-01-10", TODAY)).toBe("dom, 10 jan 2027");
  });
});
