/**
 * 예약금 입금 확인 칸 (사장님용).
 *
 * 고객이 「입금했습니다」를 누르면 기록이 만들어지고,
 * 사장님은 기록별로 확인합니다. 확인 시 문자 발송이나 견적 금액 변경은 하지 않습니다.
 */
import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { confirmOwnerInterim } from "@/lib/storage-payment.functions";
import { toast } from "sonner";
import {
  confirmDeposit,
  rejectDeposit,
  listDeposits,
  type DepositRow,
} from "@/lib/deposit.functions";
import { pendingReceipt } from "@/lib/payment-review";
import { PaymentSmsButton } from "./PaymentSmsButton";
import { Button } from "@/components/ui/button";

const won = (n: number) => `${Number(n || 0).toLocaleString("ko-KR")}원`;

export function DepositPanel({
  estimateId,
  storage = false,
  onSaved,
}: {
  estimateId: string;
  storage?: boolean;
  onSaved?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<DepositRow[]>([]);
  const [working, setWorking] = useState<string | null>(null);
  const locked = useRef(false);
  const confirm = useServerFn(confirmDeposit);
  const confirmInterim = useServerFn(confirmOwnerInterim);
  const reject = useServerFn(rejectDeposit);
  const list = useServerFn(listDeposits);

  const load = () => {
    list({ data: { estimateId } })
      .then((r) => {
        if (r.ok) setRows(r.rows);
      })
      .catch(() => {});
  };
  useEffect(() => {
    let alive = true;
    list({ data: { estimateId } })
      .then((r) => {
        if (alive && r.ok) setRows(r.rows);
      })
      .catch(() => {});
    const refresh = () => {
      list({ data: { estimateId } }).then((r) => { if (alive && r.ok) setRows(r.rows); }).catch(() => {});
    };
    window.addEventListener("jimpick:payment-updated", refresh);
    const onVisible = () => { if (document.visibilityState === "visible") refresh(); };
    document.addEventListener("visibilitychange", onVisible);
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") refresh(); }, 15000);
    return () => {
      alive = false;
      window.removeEventListener("jimpick:payment-updated", refresh);
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(timer);
    };
  }, [estimateId, list]);

  const paid = rows.filter((r) => r.status === "confirmed").reduce((s, r) => s + r.amount, 0);
  const pending = rows.filter(pendingReceipt);
  const doConfirm = async (receipt: DepositRow) => {
    if (locked.current || (receipt.paymentKind === "interim" && !storage)) return;
    const id = receipt.id;
    locked.current = true;
    setWorking(id);
    try {
      const r = receipt.paymentKind === "interim"
        ? await confirmInterim({ data: { estimateId, receiptId: id } })
        : await confirm({ data: { id } });
      if (r.ok) {
        // Read the persisted timestamp/actor, never fabricate an audit stamp locally.
        const refreshed = await list({ data: { estimateId } }).catch(() => null);
        if (refreshed?.ok) setRows(refreshed.rows);
        else toast.warning("입금 확인은 저장되었습니다. 최신 기록을 다시 불러와 주세요.");
        toast.success(receipt.paymentKind === "interim" ? "중도금 입금 확인 완료" : `입금 ${won(receipt.amount)} 확인 완료`);
        onSaved?.();
        window.dispatchEvent(new Event("jimpick:payment-updated"));
      } else toast.error("확인 실패", { description: r.error ?? "" });
    } catch (error) {
      toast.error("확인 실패", { description: error instanceof Error ? error.message : "다시 시도해 주세요" });
    } finally {
      setWorking(null);
      locked.current = false;
      load();
    }
  };

  const doReject = async (id: string) => {
    if (locked.current) return;
    locked.current = true;
    setWorking(id);
    try {
      const r = await reject({ data: { id } });
      if (r.ok) toast.success("우리 고객 입금이 아닌 것으로 처리했습니다");
      else toast.error("처리 실패", { description: r.error ?? "" });
    } finally {
      setWorking(null);
      locked.current = false;
      load();
      window.dispatchEvent(new Event("jimpick:payment-updated"));
    }
  };

  return (
    <div className="mt-2 rounded-xl bg-[#F7F8F5] p-2.5">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between text-[12.5px] font-bold text-[#6B7280]"
      >
        <span>
          계좌 입금 기록{" "}
          {paid > 0 ? (
            <span className="text-[#3E9B78]">{won(paid)} 확인 완료</span>
          ) : (
            <span className="text-[#6B7280]">미확인</span>
          )}
          {pending.length > 0 && (
            <span className="ml-1 text-[#B45309]">· 확인 대기 {pending.length}건</span>
          )}
        </span>
        <span className="text-[#6B7280]">{open ? "닫기" : "열기"}</span>
      </button>

      {(open || pending.length > 0) && (
        <div className="mt-2 space-y-2">
          {rows.length > 0 && (
            <div className="space-y-1.5">
              {rows.map((r) => (
                <div key={r.id} className="rounded-xl bg-white p-2.5 text-[12.5px]">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">
                      {r.depositorName || "이름 없음"} · {won(r.amount)}{r.paymentKind === "balance" ? " · 잔금" : r.paymentKind === "interim" ? " · 중도금" : " · 예약금"}
                    </span>
                    <span
                      className={
                        r.status === "confirmed"
                          ? "font-bold text-[#3E9B78]"
                          : r.status === "rejected"
                            ? "font-bold text-[#6B7280]"
                            : "font-bold text-[#B45309]"
                      }
                    >
                      {r.status === "confirmed"
                        ? r.paymentKind === "interim" ? "중도금 입금 확인 완료" : "확인 완료"
                        : r.status === "rejected"
                          ? "제외"
                          : "확인 대기"}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[#6B7280]">
                    입금 시각 {new Date(r.depositedAt ?? r.createdAt).toLocaleString("ko-KR")}
                    {r.status === "pending_review" && !r.nameMatched
                      ? ` · 고객명(${r.customerName || "없음"})과 다릅니다`
                      : ""}
                  </div>
                  {r.confirmedAt && r.status === "confirmed" && <div className="mt-1 text-xs text-muted-foreground">확인 {new Date(r.confirmedAt).toLocaleString("ko-KR")} · 확인 담당자 {r.confirmedBy ? "업체 담당자" : "기록 없음"}</div>}
                  {r.notifyError && r.status === "confirmed" && (
                    <div className="mt-0.5 font-semibold text-[#D95C5C]">
                      고객 문자 실패: {r.notifyError}
                    </div>
                  )}
                  {r.status === "confirmed" && r.paymentKind !== "interim" && <PaymentSmsButton estimateId={estimateId} receiptId={r.id} />}
                  {pendingReceipt(r) && (
                    <div className="mt-2 flex gap-2">
                      {(r.paymentKind !== "interim" || storage) && <Button onClick={() => void doConfirm(r)} disabled={working !== null} variant={r.paymentKind === "interim" ? "customerBalance" : "outline"} className="h-auto min-h-11 flex-1 whitespace-normal">
                        {working === r.id ? "저장 중…" : r.paymentKind === "interim" ? "중도금 입금 확인" : r.paymentKind === "balance" ? "잔금 입금 확인" : "예약금 입금 확인"}
                      </Button>}
                      {r.paymentKind !== "interim" && <button
                        onClick={() => void doReject(r.id)}
                        disabled={working !== null}
                        className="flex-1 rounded-xl bg-white py-2 font-bold text-[#6B7280] ring-1 ring-[#E5E7EB] disabled:opacity-50"
                      >
                        아님
                      </button>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
