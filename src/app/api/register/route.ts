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
      "The registration request could not be read.",
      400,
      "Reload the page and submit the form again.",
    );
  }

  const name = formData.get("name");
  const age = formData.get("age");
  const consent = formData.get("consent");
  const userId = formData.get("userId");

  if (typeof name !== "string" || !name.trim()) {
    return errorResponse("INVALID_INPUT", "Full name is required.", 400, "Enter your full name.");
  }
  if (name.trim().length < 2 || name.trim().length > 80) {
    return errorResponse(
      "INVALID_INPUT",
      "Full name must be between 2 and 80 characters.",
      400,
      "Enter your full name.",
    );
  }
  if (consent !== "true") {
    return errorResponse(
      "CONSENT_REQUIRED",
      "Explicit consent is required before a face template can be created.",
      400,
      "Tick the consent checkbox and submit again.",
    );
  }

  const image = await readImageField(formData);
  if ("error" in image) return image.error;

  const result = await callEngine({
    action: "register",
    name: name.trim(),
    age: typeof age === "string" && age.trim() ? age.trim() : null,
    userId: typeof userId === "string" && userId.trim() ? userId.trim() : null,
    consent: true,
    image: image.dataUrl,
  });

  return jsonResponse(result);
}
