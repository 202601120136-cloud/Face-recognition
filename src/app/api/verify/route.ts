import { callEngine, errorResponse, jsonResponse, readImageField } from "@/lib/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return errorResponse(
      "INVALID_REQUEST",
      "The verification request could not be read.",
      400,
      "Reload the page and submit the form again.",
    );
  }

  const userId = formData.get("userId");
  if (typeof userId !== "string" || !userId.trim()) {
    return errorResponse(
      "INVALID_INPUT",
      "Registered User ID is required.",
      400,
      "Enter the User ID you received during registration.",
    );
  }

  const image = await readImageField(formData);
  if ("error" in image) return image.error;

  const result = await callEngine({
    action: "verify",
    userId: userId.trim(),
    image: image.dataUrl,
  });

  return jsonResponse(result);
}
