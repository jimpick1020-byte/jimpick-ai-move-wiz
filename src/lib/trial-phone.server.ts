import { trialCodeText } from "./trial-phone";

async function sha256(text: string): Promise<string> {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");
}

/** 기존 체험 중복 확인과 같은 번호 해시 */
export const phoneHash = (digits: string) => sha256(`jimpick:phone:${digits}`);

export function codeHash(userId: string, digits: string, code: string): Promise<string> {
  const pepper = process.env["INTAKE_TOKEN_KEY"] ?? "";
  return sha256(`trial-code:${pepper}:${userId}:${digits}:${code}`);
}

export function newCode(): string {
  const n = crypto.getRandomValues(new Uint32Array(1))[0]! % 1_000_000;
  return String(n).padStart(6, "0");
}

/** 중계 서버의 인증번호 전용 경로로 보냅니다. 구버전 중계 서버면 보내지 않습니다. */
export async function sendTrialCodeSms(to: string, code: string): Promise<{ ok: boolean; error?: string }> {
  const url = String(process.env["SMS_PROXY_URL"] ?? "").trim().replace(/\/$/, "");
  const secret = String(process.env["JIMPICK_PROXY_SECRET"] ?? "").trim();
  if (!url || !secret) return { ok: false, error: "인증 문자 발송 설정이 준비되지 않았습니다." };
  try {
    const h = await fetch(`${url}/health`, { signal: AbortSignal.timeout(6000) });
    const cap = (await h.json().catch(() => null)) as { capabilities?: string[] } | null;
    if (!h.ok || !cap?.capabilities?.includes("trial-code-v1")) {
      return { ok: false, error: "인증 문자 서버가 아직 업데이트되지 않았습니다. 잠시 후 다시 시도해 주세요." };
    }
    const r = await fetch(`${url}/send-trial-code`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-jimpick-secret": secret },
      body: JSON.stringify({ to, text: trialCodeText(code) }),
      signal: AbortSignal.timeout(20000),
    });
    const body = (await r.json().catch(() => null)) as { ok?: boolean } | null;
    if (!r.ok || body?.ok !== true) {
      console.error("[trial-code] 발송 실패", r.status);
      return { ok: false, error: "인증 문자를 보내지 못했습니다. 잠시 후 다시 시도해 주세요." };
    }
    return { ok: true };
  } catch (e) {
    console.error("[trial-code] 연결 오류", e instanceof Error ? e.message : e);
    return { ok: false, error: "인증 문자 연결 중 오류가 났습니다." };
  }
}
