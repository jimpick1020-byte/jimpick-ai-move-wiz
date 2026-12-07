import { useEffect, useRef, useState } from "react";
import { InterimPaymentPanel } from "./InterimPaymentPanel";
import { StoragePaymentSummary } from "./StoragePaymentSummary";
import { protectAppUpdate } from "@/lib/update-safety";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Check } from "lucide-react";
import { setPaymentState, confirmOwnerBankBalance, confirmOwnerDeposit, PAYMENT_STATUS_CHOICES, PAYMENT_STATUS_LABEL, normalizePaymentStatus, type PaymentStatus } from "@/lib/payment.functions";
import { PAYMENT_METHOD_LABEL, PAYMENT_METHODS, completedPaymentLabel, normalizePaymentMethod, paymentSummaryParts, remainingPayment, type PaymentMethod } from "@/lib/payment-method";
import { pendingBalanceReceipts, pendingReceipt } from "@/lib/payment-review";
import { type TermsStatusRow } from "@/lib/terms.functions";

type ReceiptRow = NonNullable<TermsStatusRow["paymentReceipts"]>[number];

const won = (n: number) => `${Number(n || 0).toLocaleString("ko-KR")}원`;
export function PaymentPanel({ estimateId, total, quotedDeposit, storage = false, row, onSaved }: { estimateId: string; total: number; quotedDeposit?: number; storage?: boolean; row: TermsStatusRow; onSaved?: () => void }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<PaymentStatus>(normalizePaymentStatus(row.paymentStatus));
  const [note, setNote] = useState(row.paymentNote ?? "");
  const [approval, setApproval] = useState("");
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const [askComplete, setAskComplete] = useState(false);
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const savePayment = useServerFn(setPaymentState);
  const confirmBank = useServerFn(confirmOwnerBankBalance);
  const confirmDeposit = useServerFn(confirmOwnerDeposit);
  const [depositInput, setDepositInput] = useState("");
  const [depositChecked, setDepositChecked] = useState(false);
  const depositKey = useRef(crypto.randomUUID());
  const needsDepositAmount = status === "deposit_paid" && row.depositPaid <= 0;
  const updateBlocked = useRef(false);
  updateBlocked.current = open || busy || askComplete;
  useEffect(() => protectAppUpdate(() => updateBlocked.current), []);
  const remain = remainingPayment(total, row.depositPaid, row.balancePaid, row.interimPaid);
  const summary = paymentSummaryParts(total, row.depositPaid, row.balancePaid, quotedDeposit, row.interimPaid);
  const receipts = pendingBalanceReceipts(row.paymentReceipts ?? [])
    .sort((a, b) => Number(b.amount === remain) - Number(a.amount === remain));
  const pending = (row.paymentReceipts ?? []).filter(pendingReceipt);
  const balancePendingKey = receipts.map((r) => r.id).join(",");
  useEffect(() => {
    const stored = normalizePaymentStatus(row.paymentStatus);
    setNote(row.paymentNote ?? "");
    // 잔금 입금 신고가 대기 중이면 결제완료·계좌이체를 미리 선택해 둡니다 (확인 버튼은 사장님이 직접 누릅니다).
    if (balancePendingKey && stored !== "completed") { setStatus("completed"); setAskComplete(true); setMethod("bank_transfer"); setOpen(true); }
    else { setStatus(stored); setAskComplete(false); setMethod(null); }
  }, [estimateId, row.paymentStatus, row.paymentNote, balancePendingKey]);
  const storedStatus = normalizePaymentStatus(row.paymentStatus);
  const label = pending.length ? "계좌이체 확인 필요" : storedStatus === "completed" ? completedPaymentLabel(row.paymentMethod) : `${PAYMENT_METHOD_LABEL[normalizePaymentMethod(row.paymentMethod)]} · ${PAYMENT_STATUS_LABEL[storedStatus]}`;
  const cancel = () => { setAskComplete(false); setMethod(null); setStatus(normalizePaymentStatus(row.paymentStatus)); };
  const confirmDirectBank = async () => {
    if (locked.current || remain <= 0) return;
    locked.current = true; setBusy(true);
    try {
      const result = await confirmBank({ data: { estimateId, expectedAmount: remain, ownerReviewed: true } });
      if (!result.ok) { toast.error("확인 실패", { description: result.error }); return; }
      cancel(); onSaved?.(); window.dispatchEvent(new Event("jimpick:payment-updated"));
      toast.success("잔금 입금 확인 완료");
    } catch (error) { toast.error("확인 실패", { description: error instanceof Error ? error.message : "다시 시도해 주세요." }); }
    finally { locked.current = false; setBusy(false); }
  };
  const saveDeposit = async () => {
    const amount = Number(depositInput.replace(/[^0-9]/g, ""));
    if (locked.current || !depositChecked || !(amount > 0)) return;
    locked.current = true; setBusy(true);
    try {
      const result = await confirmDeposit({ data: { estimateId, amount, requestKey: depositKey.current, ownerReviewed: true } });
      if (!result.ok) { toast.error("확인 실패", { description: result.error }); return; }
      depositKey.current = crypto.randomUUID(); setDepositInput(""); setDepositChecked(false);
      onSaved?.(); window.dispatchEvent(new Event("jimpick:payment-updated"));
      toast.success(result.already ? "이미 확인된 예약금이 있습니다" : `예약금 ${won(amount)} 입금을 확인했습니다`);
    } catch (error) { toast.error("저장 실패", { description: error instanceof Error ? error.message : "다시 시도해 주세요." }); }
    finally { locked.current = false; setBusy(false); }
  };
  const run = async (selected?: PaymentMethod, receiptId?: string, successMsg = "결제 확인을 저장했습니다") => {
    if (locked.current) return;
    locked.current = true; setBusy(true);
    try {
      const result = await savePayment({ data: { estimateId, status: selected ? "completed" : status, note, method: selected, receiptId, approvalNumber: selected === "card" ? approval : undefined } });
      if (!result.ok) { toast.error("확인 실패", { description: result.error }); return; }
      cancel(); onSaved?.(); window.dispatchEvent(new Event("jimpick:payment-updated"));
      toast.success(successMsg);
    } catch (error) { toast.error("저장 실패", { description: error instanceof Error ? error.message : "다시 시도해 주세요." }); }
    finally { locked.current = false; setBusy(false); }
  };
  return <section className="mt-2 rounded-lg bg-muted p-3 text-foreground" aria-label="결제 상태">
    <Button variant="ghost" className="w-full justify-between px-0 text-xs" onClick={() => setOpen(!open)}><span>결제 상태 · {label}</span><span>{open ? "닫기" : "열기"}</span></Button>
    {storage || Number(row.plannedInterim) > 0 || Number(row.interimPaid) > 0 ? <><div className="mb-2 flex justify-between gap-3 text-sm"><span>총 견적금액</span><strong>{won(total)}</strong></div><StoragePaymentSummary total={total} plannedDeposit={quotedDeposit ?? 0} plannedInterim={row.plannedInterim ?? 0} depositPaid={row.depositPaid} interimPaid={row.interimPaid ?? 0} balancePaid={row.balancePaid} /></> : <div className="mt-1 text-xs text-muted-foreground">{quotedDeposit !== undefined ? "견적 총" : "총"} {won(summary.total)} · {summary.planned ? "예정 예약금" : "예약금"} {won(summary.deposit)} · {summary.planned ? "예정 잔금" : "남은 잔금"} <b>{won(summary.balance)}</b></div>}
    {!row.plannedInterim && row.depositPaid + row.balancePaid > total && <div className="mt-1 text-xs font-bold text-payment-review">초과입금 {won(row.depositPaid + row.balancePaid - total)}</div>}
    {open && <div className="mt-3 space-y-3">
      <InterimPaymentPanel estimateId={estimateId} row={row} storage={storage} {...(onSaved ? { onSaved } : {})} />
      <div className="grid grid-cols-2 gap-2">{PAYMENT_STATUS_CHOICES.map((s) => <Button key={s} aria-pressed={status === s} variant={status === s ? "staff" : "outline"} disabled={busy || (s === "completed" && normalizePaymentStatus(row.paymentStatus) === "completed")} onClick={() => { if (s === "completed") { setStatus("completed"); setAskComplete(true); setMethod(null); } else { cancel(); setStatus(s); } }}>{status === s && <Check aria-hidden="true" className="size-4 shrink-0" />}{PAYMENT_STATUS_LABEL[s]}</Button>)}</div>
      {askComplete && <div className="space-y-3 border-t border-border pt-3" aria-label="결제완료 확인">
        {!method ? <div className="grid grid-cols-2 gap-2">{PAYMENT_METHODS.map((m) => <Button key={m} variant="outline" onClick={() => setMethod(m)}>{m === "bank_transfer" ? "계좌이체" : `${PAYMENT_METHOD_LABEL[m]} 결제`}</Button>)}<Button variant="ghost" onClick={cancel}>취소</Button></div> : <>
          {method === "cash" && <><p className="text-sm font-bold">잔금 {won(remain)}을 현금으로 받으셨나요?</p><div className="grid grid-cols-2 gap-2"><Button variant="outline" disabled={busy} onClick={cancel}>취소</Button><Button variant="staff" disabled={busy} onClick={() => void run("cash")}>{busy ? "저장 중…" : "현금으로 받았어요"}</Button></div></>}
          {method === "bank_transfer" && <><p className="text-sm font-bold">계좌이체 · 잔금 {won(remain)}</p>{receipts.length === 0 && <><p className="text-sm text-muted-foreground">실제 은행 계좌를 확인해 주세요.</p><p className="text-xs text-muted-foreground">실제 계좌에 {won(remain)}이 입금된 것을 확인하셨나요?</p><Button variant="staff" disabled={busy || remain <= 0} onClick={() => void confirmDirectBank()}>{busy ? "처리 중…" : "잔금 입금 확인"}</Button></>}{receipts.map((r) => {
            const diff = r.amount - remain;
            return (
              <div key={r.id} className="space-y-1 border-b border-border py-2 text-sm">
                <div className="font-bold">{r.depositorName || "이름 미확인"} · {won(r.amount)}</div>
                {diff === 0 ? (
                  <div className="text-xs text-muted-foreground">예정 잔금과 일치합니다.</div>
                ) : (
                  <div className="text-xs font-semibold text-[#B45309]">예정 잔금 {won(remain)} / 실제 입금 {won(r.amount)} / 차액 {diff > 0 ? "+" : "-"}{won(Math.abs(diff))}</div>
                )}
                <div className="text-xs text-muted-foreground">입금 시각 {r.depositedAt ? new Date(r.depositedAt).toLocaleString("ko-KR") : "기록 없음"}</div>
                {diff === 0 && <Button variant="staff" disabled={busy || !r.id} onClick={() => void run("bank_transfer", r.id)}>잔금 입금 확인</Button>}
                {diff > 0 && <>
                  <p className="text-xs text-muted-foreground">초과입금 {won(diff)} · 견적 총액은 변경되지 않습니다.</p>
                  <Button variant="staff" disabled={busy || !r.id} onClick={() => void run("bank_transfer", r.id, "잔금 입금을 확인했습니다 (초과입금 별도 표시)")}>{busy ? "처리 중…" : "잔금 입금 확인"}</Button>
                </>}
                {diff < 0 && <>
                  <p className="text-xs text-muted-foreground">잔금보다 적게 입금되었습니다. 확인하면 일부결제로 저장되고 남은 금액은 계속 받을 수 있습니다.</p>
                  <Button variant="staff" disabled={busy || !r.id} onClick={() => void run("bank_transfer", r.id, "부분 입금을 확인했습니다 (일부결제)")}>{busy ? "처리 중…" : "부분 입금 확인"}</Button>
                </>}
              </div>
            );
          })}<Button variant="outline" disabled={busy} onClick={cancel}>취소</Button></>}
          {method === "card" && <><p className="text-sm font-bold">결제금액 {won(remain)} · 결제수단: 카드</p><label className="block text-xs" htmlFor={`approval-${estimateId}`}>승인번호 (선택)</label><input id={`approval-${estimateId}`} value={approval} maxLength={80} onChange={(e) => setApproval(e.target.value)} className="w-full rounded-md border border-input bg-background p-2 text-sm"/><div className="grid grid-cols-2 gap-2"><Button variant="outline" disabled={busy} onClick={cancel}>취소</Button><Button variant="staff" disabled={busy} onClick={() => void run("card")}>{busy ? "저장 중…" : "카드 결제 확인"}</Button></div></>}
        </>}
      </div>}
      <label className="block text-xs" htmlFor={`note-${estimateId}`}>결제 메모</label><textarea id={`note-${estimateId}`} rows={2} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} className="w-full rounded-md border border-input bg-background p-2 text-sm"/>
      {row.paymentConfirmedAt && <div className="text-xs text-muted-foreground">마지막 확인 {new Date(row.paymentConfirmedAt).toLocaleString("ko-KR")} · 업체 담당자</div>}
      {needsDepositAmount && <div className="space-y-2 border-t border-border pt-3" aria-label="예약금 입금 확인">
        <p className="text-xs text-muted-foreground">확인된 예약금 입금 기록이 없습니다. 실제 받은 금액을 입력해 주세요.{quotedDeposit ? ` (예정 예약금 ${won(quotedDeposit)})` : ""}</p>
        <label className="block text-xs" htmlFor={`deposit-${estimateId}`}>실제 받은 예약금</label>
        <input id={`deposit-${estimateId}`} inputMode="numeric" value={depositInput} placeholder="금액 입력" onChange={(e) => { const d = e.target.value.replace(/[^0-9]/g, "").slice(0, 10); setDepositInput(d ? Number(d).toLocaleString("ko-KR") : ""); }} className="w-full rounded-md border border-input bg-background p-2 text-sm"/>
        <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={depositChecked} onChange={(e) => setDepositChecked(e.target.checked)}/>실제 계좌에 입금된 것을 확인했습니다</label>
        <Button variant="staff" className="w-full" disabled={busy || !depositChecked || !Number(depositInput.replace(/[^0-9]/g, ""))} onClick={() => void saveDeposit()}>{busy ? "저장 중…" : "예약금 입금 확인"}</Button>
      </div>}
      {!askComplete && !needsDepositAmount && status !== "completed" && <Button variant="staff" className="w-full" disabled={busy} onClick={() => void run()}>결제 상태 저장</Button>}
    </div>}
  </section>;
}