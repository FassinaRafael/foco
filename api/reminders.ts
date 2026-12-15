import { Schedules, SchedulesApiError } from "@vercel/schedules";
import type { z } from "zod";
import { deleteRequestSchema, syncRequestSchema } from "./_lib/contract.js";
import { deleteDeviceSchedules, desiredSchedules, reconcileSchedules } from "./_lib/reconcile.js";

/*
 * /api/reminders
 *   GET    → { publicKey } (VAPID key the browser subscribes with)
 *   PUT    → replaces this device's reminder schedules with the plan sent by the app
 *   DELETE → removes every schedule of this device
 * No accounts: a device is identified by the random id the app generates.
 */

const MAX_BODY_BYTES = 16 * 1024;

export function GET(): Response {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  if (!publicKey) return json({ error: "Notificações não configuradas no servidor." }, 503);
  return json({ publicKey });
}

export async function PUT(request: Request): Promise<Response> {
  const body = await readJson(request, syncRequestSchema);
  if (body instanceof Response) return body;
  try {
    const result = await reconcileSchedules(Schedules, body.deviceId, desiredSchedules(body));
    return json(result);
  } catch (error) {
    return schedulesFailure(error);
  }
}

export async function DELETE(request: Request): Promise<Response> {
  const body = await readJson(request, deleteRequestSchema);
  if (body instanceof Response) return body;
  try {
    return json({ deleted: await deleteDeviceSchedules(Schedules, body.deviceId) });
  } catch (error) {
    return schedulesFailure(error);
  }
}

/**
 * The parsed body, or the error response to return. Uses `instanceof` instead of a
 * discriminated union: Vercel type-checks api/ without strictNullChecks, where `ok: false`
 * does not narrow.
 */
async function readJson<T extends z.ZodType>(
  request: Request,
  schema: T,
): Promise<z.infer<T> | Response> {
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    return json({ error: "Corpo grande demais." }, 413);
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return json({ error: "JSON inválido." }, 400);
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return json({ error: "Dados inválidos." }, 400);
  }
  return parsed.data;
}

function schedulesFailure(error: unknown): Response {
  if (error instanceof SchedulesApiError) {
    console.error("schedules error", error.status, error.code);
    const status = error.status === 429 ? 429 : 502;
    return json({ error: "Falha ao agendar lembretes.", code: error.code ?? null }, status);
  }
  console.error("reminders error", error);
  return json({ error: "Falha ao agendar lembretes." }, 500);
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}
