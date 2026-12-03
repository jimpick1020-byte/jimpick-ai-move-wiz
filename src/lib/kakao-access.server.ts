/** 주소 검색·길찾기 사용 권한: 로그인한 업체, 또는 유효한 고객 사전정보 링크 토큰 */
export async function assertMapAccess(intakeToken?: string): Promise<void> {
  const { signedInAccountId } = await import("./customer-link-guard.server");
  if (await signedInAccountId()) return;
  if (intakeToken && /^[0-9a-f]{64}$/.test(intakeToken)) {
    const { hashIntakeToken } = await import("./intake.server");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const hash = await hashIntakeToken(intakeToken);
    const { data } = await supabaseAdmin.from("intake_requests")
      .select("status, deleted_at, expires_at")
      .or(`token_hash.eq.${hash},second_token_hash.eq.${hash}`).maybeSingle();
    const row = data as { status?: string; deleted_at?: string | null; expires_at?: string } | null;
    if (row && !row.deleted_at && row.status !== "cancelled" && row.status !== "confirmed"
      && new Date(row.expires_at ?? 0).getTime() > Date.now()) return;
  }
  throw new Error("Unauthorized");
}
