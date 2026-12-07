/** 무료체험 휴대폰 인증 규칙 (화면·서버 공용, 비밀값 없음) */
export const TRIAL_CODE_TTL_MS = 5 * 60_000;
export const TRIAL_CODE_MAX_ATTEMPTS = 5;
export const TRIAL_CODE_COOLDOWN_MS = 60_000;
export const TRIAL_CODE_DAILY_LIMIT = 5;
export const TRIAL_VERIFY_MESSAGE = "휴대폰 인증을 마치면 10일 무료체험이 시작됩니다.";

export function normalizeMobile(input: string): string | null {
  const d = String(input ?? "").replace(/[^0-9]/g, "");
  return /^01[016789][0-9]{7,8}$/.test(d) ? d : null;
}

export function trialCodeText(code: string): string {
  return `[견적잇] 인증번호 ${code}\n무료체험 시작을 위한 번호입니다. 다른 사람에게 알려주지 마세요.`;
}

/** 지금 인증 문자를 더 보낼 수 있는지 (최근 24시간 발송 시각 목록 기준) */
export function canSendTrialCode(sentAt: number[], now: number): { ok: true } | { ok: false; reason: "cooldown" | "daily" } {
  const recent = sentAt.filter((t) => now - t < 86_400_000);
  if (recent.length >= TRIAL_CODE_DAILY_LIMIT) return { ok: false, reason: "daily" };
  if (recent.some((t) => now - t < TRIAL_CODE_COOLDOWN_MS)) return { ok: false, reason: "cooldown" };
  return { ok: true };
}
