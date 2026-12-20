import { formats } from "@/app/christmas/gifts";
import { publishGift } from "@/lib/gifts/repository";
import { publishGiftInputSchema } from "@/lib/gifts/schema";
import { SupabaseNotConfiguredError } from "@/lib/supabase/server";

function json(body: unknown, status: number) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return json({ error: { code: "invalid_json", message: "The request body must be valid JSON." } }, 400);
  }

  const parsed = publishGiftInputSchema.safeParse(body);
  if (!parsed.success) {
    return json({
      error: {
        code: "invalid_gift",
        message: "Please check the gift details and try again.",
        fields: parsed.error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message })),
      },
    }, 422);
  }

  try {
    const input = parsed.data;
    if (input.occasion !== "Christmas" || input.builderData?.details.edition !== "christmas-1" ||
        !formats.some(format => format.type === input.giftType) || input.pin || input.opensAt || input.expiresAt) {
      return json({ error: { code: "invalid_gift", message: "Choose a Christmas bouquet, letter or tree." } }, 422);
    }
    const { gift, managementToken } = await publishGift(input);
    return json({
      gift,
      sharePath: `/g/${gift.publicId}`,
      managementToken,
    }, 201);
  } catch (error) {
    if (error instanceof SupabaseNotConfiguredError) {
      return json({ error: { code: "gift_service_not_configured", message: "Publishing is not connected yet." } }, 503);
    }

    const code = error && typeof error === "object" && "code" in error ? error.code : undefined;
    console.error("Gift publication failed", { code, message: error instanceof Error ? error.name : "Database error" });
    if (error && typeof error === "object" && "message" in error && String(error.message).includes("fetch failed")) {
      return json({ error: { code: "storage_unavailable", message: "Gift storage is temporarily unavailable." } }, 503);
    }
    return json({ error: { code: "publish_failed", message: "Couldn’t save your gift." } }, 500);
  }
}
