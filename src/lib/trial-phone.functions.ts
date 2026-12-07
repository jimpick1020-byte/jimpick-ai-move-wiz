import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { canSendTrialCode, normalizeMobile, TRIAL_CODE_MAX_ATTEMPTS, TRIAL_CODE_TTL_MS } from "./trial-phone";
import { NEW_TRIAL_DAYS } from "./payapp-test";

type Result = { ok: boolean; error?: string; trialReused?: boolean };

async function pendingSub(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("subscriptions")
    .select("trial_verification_required, trial_phone_verified_at")
    .eq("user_id", userId)
    .maybeSingle();
  return !!data?.trial_verification_required && !data.trial_phone_verified_at;
}

export const sendTrialPhoneCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ phone: z.string().max(20) }).parse(d))
  .handler(async ({ data, context }): Promise<Result> => {
    const digits = normalizeMobile(data.phone);
    if (!digits) return { ok: false, error: "휴대폰 번호를 정확히 입력해 주세요." };
    if (!(await pendingSub(context.userId))) return { ok: false, error: "이미 인증이 끝난 계정입니다." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { phoneHash, codeHash, newCode, sendTrialCodeSms } = await import("./trial-phone.server");
    const hash = await phoneHash(digits);
    const since = new Date(Date.now() - 86_400_000).toISOString();
    const [mine, theirs] = await Promise.all([
      supabaseAdmin.from("trial_phone_codes").select("created_at").eq("user_id", context.userId).gte("created_at", since),
      supabaseAdmin.from("trial_phone_codes").select("created_at").eq("phone_hash", hash).gte("created_at", since),
    ]);
    if (mine.error || theirs.error) return { ok: false, error: "잠시 후 다시 시도해 주세요." };
    const now = Date.now();
    for (const rows of [mine.data, theirs.data]) {
      const check = canSendTrialCode(rows.map((r) => Date.parse(r.created_at)), now);
      if (!check.ok) {
        return { ok: false, error: check.reason === "cooldown" ? "1분 뒤에 다시 받아 주세요." : "오늘 받을 수 있는 인증 문자 횟수를 넘었습니다." };
      }
    }
    const code = newCode();
    const { data: row, error } = await supabaseAdmin
      .from("trial_phone_codes")
      .insert({ user_id: context.userId, phone_hash: hash, code_hash: await codeHash(context.userId, digits, code), expires_at: new Date(now + TRIAL_CODE_TTL_MS).toISOString() })
      .select("id")
      .single();
    if (error) return { ok: false, error: "잠시 후 다시 시도해 주세요." };
    const sent = await sendTrialCodeSms(digits, code);
    if (!sent.ok) {
      // 보내지 못한 번호는 쓸 수 없게 바로 만료합니다(횟수 기록은 남깁니다).
      await supabaseAdmin.from("trial_phone_codes").update({ expires_at: new Date().toISOString() }).eq("id", row.id);
      return { ok: false, error: sent.error };
    }
    return { ok: true };
  });

export const verifyTrialPhoneCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ phone: z.string().max(20), code: z.string().regex(/^[0-9]{6}$/) }).parse(d))
  .handler(async ({ data, context }): Promise<Result> => {
    const digits = normalizeMobile(data.phone);
    if (!digits) return { ok: false, error: "휴대폰 번호를 정확히 입력해 주세요." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { phoneHash, codeHash } = await import("./trial-phone.server");
    const hash = await phoneHash(digits);
    const { data: row } = await supabaseAdmin
      .from("trial_phone_codes")
      .select("id, code_hash, attempts, expires_at, verified_at")
      .eq("user_id", context.userId)
      .eq("phone_hash", hash)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!row || row.verified_at || Date.parse(row.expires_at) <= Date.now()) {
      return { ok: false, error: "인증번호가 만료되었습니다. 다시 받아 주세요." };
    }
    if (row.attempts >= TRIAL_CODE_MAX_ATTEMPTS) return { ok: false, error: "입력 횟수를 넘었습니다. 인증번호를 다시 받아 주세요." };
    // 시도 횟수를 먼저 올려 동시 요청으로 횟수 제한을 넘지 못하게 합니다.
    const { data: bumped } = await supabaseAdmin
      .from("trial_phone_codes")
      .update({ attempts: row.attempts + 1 })
      .eq("id", row.id)
      .eq("attempts", row.attempts)
      .select("id");
    if (!bumped?.length) return { ok: false, error: "잠시 후 다시 시도해 주세요." };
    if ((await codeHash(context.userId, digits, data.code)) !== row.code_hash) {
      return { ok: false, error: "인증번호가 맞지 않습니다." };
    }
    await supabaseAdmin.from("trial_phone_codes").update({ verified_at: new Date().toISOString() }).eq("id", row.id);
    const { data: res, error } = await supabaseAdmin.rpc("start_verified_trial", { _user_id: context.userId, _phone_hash: hash, _days: NEW_TRIAL_DAYS });
    if (error) return { ok: false, error: "체험을 시작하지 못했습니다. 다시 시도해 주세요." };
    const r = (res ?? {}) as { trial_reused?: boolean };
    return { ok: true, trialReused: r.trial_reused === true };
  });
