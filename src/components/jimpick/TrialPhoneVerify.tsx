import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { sendTrialPhoneCode, verifyTrialPhoneCode } from "@/lib/trial-phone.functions";
import { refreshEntitlement } from "@/lib/use-entitlement";
import { TRIAL_VERIFY_MESSAGE } from "@/lib/trial-phone";

/** 휴대폰 인증 후 10일 무료체험을 시작하는 카드 */
export function TrialPhoneVerify({ onSubscribe }: { onSubscribe: () => void }) {
  const send = useServerFn(sendTrialPhoneCode);
  const verify = useServerFn(verifyTrialPhoneCode);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSend = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const r = await send({ data: { phone } });
      if (!r.ok) setError(r.error ?? "인증 문자를 보내지 못했습니다.");
      else {
        setSent(true);
        toast.success("인증번호를 보냈습니다.");
      }
    } catch {
      setError("인증 문자를 보내지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  };

  const onVerify = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const r = await verify({ data: { phone, code } });
      if (!r.ok) setError(r.error ?? "인증하지 못했습니다.");
      else {
        toast.success(r.trialReused ? "인증되었습니다. 이 번호는 이미 무료체험을 사용했습니다." : "인증되었습니다. 10일 무료체험이 시작되었습니다.");
        await refreshEntitlement();
      }
    } catch {
      setError("인증하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-4">
      <div className="text-sm font-bold text-[#1D4ED8] break-keep">{TRIAL_VERIFY_MESSAGE}</div>
      <div className="mt-1 text-xs text-[#374151] break-keep">휴대폰 번호 하나로 무료체험은 한 번만 받을 수 있습니다.</div>
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <input
          aria-label="휴대폰 번호"
          inputMode="tel"
          placeholder="010-0000-0000"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="min-w-0 rounded-xl border border-[#D1D5DB] bg-white px-3 py-2.5 text-sm"
        />
        <button onClick={onSend} disabled={busy || phone.replace(/\D/g, "").length < 10} className="shrink-0 rounded-xl bg-[#3578C8] px-3 text-sm font-bold text-white disabled:opacity-50">
          {sent ? "다시 받기" : "인증번호 받기"}
        </button>
      </div>
      {sent && (
        <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
          <input
            aria-label="인증번호"
            inputMode="numeric"
            maxLength={6}
            placeholder="인증번호 6자리"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            className="min-w-0 rounded-xl border border-[#D1D5DB] bg-white px-3 py-2.5 text-sm"
          />
          <button onClick={onVerify} disabled={busy || code.length !== 6} className="shrink-0 rounded-xl bg-[#3578C8] px-3 text-sm font-bold text-white disabled:opacity-50">
            인증하기
          </button>
        </div>
      )}
      {error && <div className="mt-2 text-xs font-semibold text-[#D95C5C] break-keep">{error}</div>}
      <button onClick={onSubscribe} className="mt-3 w-full text-xs font-semibold text-[#6B7280] underline">
        체험 없이 바로 구독하기
      </button>
    </div>
  );
}
