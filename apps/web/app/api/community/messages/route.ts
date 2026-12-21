import { z } from "zod";
import { postMessage, visibleMessages } from "@/lib/queries/engagement";
import {
  apiError,
  assertSameOrigin,
  parseJson,
  requireUser,
} from "@/lib/server/api";
import { database } from "@/lib/server/runtime";

const createSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1)
    .max(500)
    .refine((value) => !/[<>]/.test(value), "HTML is not allowed"),
});
const querySchema = z.object({
  cursor: z.coerce.number().int().positive().optional(),
});
export async function GET(request: Request): Promise<Response> {
  try {
    const query = querySchema.parse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    const messages = await visibleMessages(database(), query.cursor);
    return Response.json(
      {
        messages,
        nextCursor: messages.length === 50 ? messages.at(-1)!.id : null,
      },
      { headers: { "cache-control": "no-store" } },
    );
  } catch (error) {
    return apiError(error, request);
  }
}
export async function POST(request: Request): Promise<Response> {
  try {
    assertSameOrigin(request);
    const user = await requireUser();
    const input = await parseJson(request, createSchema);
    const body = input.body.replace(/\s+/g, " ");
    return Response.json(await postMessage(database(), user.id, body), { status: 201 });
  } catch (error) {
    return apiError(error, request);
  }
}
