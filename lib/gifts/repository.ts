import "server-only";

import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { createSupabaseAdmin } from "@/lib/supabase/server";
import { publishedBuilderDataSchema, type PublishGiftInput, type PublicGift } from "./schema";

const publicGiftColumns = "public_id, occasion, gift_type, recipient_name, sender_name, message, theme, builder_data, opens_at, expires_at, published_at";
const publicStatuses = ["published", "opened", "replied"] as const;
const pinAttemptLimit = 5;
const pinAttemptWindowMs = 10 * 60 * 1000;
function createPublicId() {
  return randomBytes(12).toString("base64url");
}

function createManagementToken() {
  return randomBytes(32).toString("base64url");
}

function hashManagementToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function derivePinHash(pin: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(pin, salt, 32, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
}

async function matchesPin(pin: string, salt: string, storedHash: string) {
  if (!/^[a-f0-9]{64}$/i.test(storedHash)) return false;
  const candidate = await derivePinHash(pin, salt);
  const stored = Buffer.from(storedHash, "hex");
  return candidate.length === stored.length && timingSafeEqual(candidate, stored);
}

function normalizeBuilderData(value: unknown) {
  const parsed = publishedBuilderDataSchema.safeParse(value);
  return parsed.success ? parsed.data : publishedBuilderDataSchema.parse({});
}

function toPublicGift(row: {
  public_id: string;
  occasion: string;
  gift_type: string;
  recipient_name: string;
  sender_name: string;
  message: string;
  theme: "rose" | "wine" | "sage" | "gold";
  builder_data: unknown;
  opens_at: string | null;
  expires_at: string | null;
  published_at: string | null;
}): PublicGift {
  return {
    publicId: row.public_id,
    occasion: row.occasion,
    giftType: row.gift_type,
    recipientName: row.recipient_name,
    senderName: row.sender_name,
    message: row.message,
    theme: row.theme,
    builderData: normalizeBuilderData(row.builder_data),
    opensAt: row.opens_at,
    expiresAt: row.expires_at,
    publishedAt: row.published_at,
  };
}

export async function publishGift(input: PublishGiftInput) {
  const supabase = createSupabaseAdmin();
  const publicId = createPublicId();
  const managementToken = createManagementToken();

  const { data, error } = await supabase
    .from("gifts")
    .insert({
      public_id: publicId,
      management_token_hash: hashManagementToken(managementToken),
      status: "published",
      published_at: new Date().toISOString(),
      occasion: input.occasion,
      gift_type: input.giftType,
      recipient_name: input.recipientName,
      sender_name: input.senderName,
      message: input.message,
      theme: input.theme,
      builder_data: input.builderData ?? {},
    })
    .select(publicGiftColumns)
    .single();

  if (error) throw error;
  return { gift: toPublicGift(data), managementToken };
}

export async function getPublicGift(publicId: string) {
  const supabase = createSupabaseAdmin();
  const { data, error } = await supabase
    .from("gifts")
    .select(publicGiftColumns)
    .eq("public_id", publicId)
    .in("status", [...publicStatuses])
    .maybeSingle();

  if (error) throw error;
  return data ? toPublicGift(data) : null;
}

export async function getGiftAccessPolicy(publicId: string) {
  const supabase = createSupabaseAdmin();
  const { data, error } = await supabase
    .from("gifts")
    .select("pin_hash, access_version")
    .eq("public_id", publicId)
    .in("status", [...publicStatuses])
    .maybeSingle();

  if (error) throw error;
  return data ? { pinProtected: Boolean(data.pin_hash), accessVersion: data.access_version } : null;
}

export async function verifyGiftPin(publicId: string, pin: string, clientHash: string) {
  const supabase = createSupabaseAdmin();
  const { data: gift, error: giftError } = await supabase
    .from("gifts")
    .select("id, pin_hash, pin_salt, access_version, expires_at")
    .eq("public_id", publicId)
    .in("status", [...publicStatuses])
    .maybeSingle();

  if (giftError) throw giftError;
  if (!gift || (gift.expires_at && new Date(gift.expires_at).getTime() <= Date.now())) return { state: "invalid" as const };
  if (!gift.pin_hash || !gift.pin_salt) return { state: "valid" as const, accessVersion: gift.access_version };

  const windowStart = new Date(Date.now() - pinAttemptWindowMs).toISOString();
  const { count, error: attemptError } = await supabase
    .from("gift_access_attempts")
    .select("id", { count: "exact", head: true })
    .eq("gift_id", gift.id)
    .eq("client_hash", clientHash)
    .gte("attempted_at", windowStart);

  if (attemptError) throw attemptError;
  if ((count ?? 0) >= pinAttemptLimit) return { state: "limited" as const };

  const valid = await matchesPin(pin, gift.pin_salt, gift.pin_hash);
  if (!valid) {
    const { error } = await supabase.from("gift_access_attempts").insert({ gift_id: gift.id, client_hash: clientHash });
    if (error) throw error;
    return { state: "invalid" as const };
  }

  const { error: cleanupError } = await supabase
    .from("gift_access_attempts")
    .delete()
    .eq("gift_id", gift.id)
    .eq("client_hash", clientHash);
  if (cleanupError) throw cleanupError;
  return { state: "valid" as const, accessVersion: gift.access_version };
}

export async function authorizeGiftMedia(publicId: string, managementToken: string) {
  const supabase = createSupabaseAdmin();
  const gift = await supabase.from("gifts").select("id, status, management_token_hash").eq("public_id", publicId).maybeSingle();
  if (gift.error) throw gift.error;
  if (!gift.data) return null;
  return gift.data.management_token_hash === hashManagementToken(managementToken) ? { id: gift.data.id, status: gift.data.status } : null;
}

export function getGiftAvailability(gift: PublicGift) {
  const now = Date.now();

  if (gift.expiresAt && new Date(gift.expiresAt).getTime() <= now) {
    return { state: "expired" as const };
  }

  if (gift.opensAt && new Date(gift.opensAt).getTime() > now) {
    return { state: "scheduled" as const, opensAt: gift.opensAt };
  }

  return { state: "available" as const };
}
