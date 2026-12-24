import { callEngine, errorResponse, jsonResponse } from "@/lib/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse(
      "INVALID_REQUEST",
      "The delete request could not be read.",
      400,
      "Reload the page and try again.",
    );
  }

  const userId =
    typeof body === "object" && body !== null && "userId" in body
      ? (body as { userId?: unknown }).userId
      : undefined;

  if (typeof userId !== "string" || !userId.trim()) {
    return errorResponse(
      "INVALID_INPUT",
      "Registered User ID is required.",
      400,
      "Enter the User ID you want to delete.",
    );
  }

  const result = await callEngine({ action: "delete", userId: userId.trim() });
  return jsonResponse(result);
}
