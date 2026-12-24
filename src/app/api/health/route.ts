import { callEngine, jsonResponse } from "@/lib/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const result = await callEngine({ action: "health" });
  return jsonResponse(result);
}
