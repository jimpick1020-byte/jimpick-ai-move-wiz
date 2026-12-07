import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { confirmOwnerInterim, startStorageInterim } from "@/lib/storage-payment.functions";
import type { TermsStatusRow } from "@/lib/terms.functions";
import { pendingReceipt } from "@/lib/payment-review";

export function InterimPaymentPanel({ estimateId, row, storage = false, onSaved }: { estimateId: string; row: TermsStatusRow; storage?: boolean; onSaved?: () => void }) {
  const start = useServerFn(startStorageInterim);
  const confirm = useServerFn(confirmOwnerInterim);
  const lock = useRef(false);
  const key = useRef(crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState("");
  const pending = (row.paymentReceipts ?? []).filter(r => r.paymentKind === "interim" && pendingReceipt(r));
  const selectedReceipt = pending.find(r => r.id === selected);
  useEffect(() => { key.current = crypto.randomUUID(); setChecked(false); setSelected(""); setError(""); }, [estimateId]);
  if (!storage || (!(Number(row.plannedInterim) > 0) && pending.length === 0 && !(Number(row.interimPaid) > 0)) || row.contractCancelled || ["canceled", "refunded"].includes(row.paymentStatus) || row.reservationPaymentChoice === "onsite_card") return null;
  const interimPaid = Math.max(0, Number(row.interimPaid) || 0);
  const interimRemaining = Math.max(0, Number(row.plannedInterim) - interimPaid);
  const run = async (starting: boolean) => {
    if (lock.current || (starting ? !checked : !selectedReceipt || !(selectedReceipt.amount > 0))) return;
    lock.current = true; setBusy(true); setError("");
    try {
      const result = starting
        ? await start({ data: { estimateId, confirmed: true } })
        : await confirm({ data: { estimateId, receiptId: selectedReceipt!.id! } });
      if (!result.ok) { setError(result.error ?? "저장하지 못했습니다."); return; }
      setChecked(false); setSelected(""); key.current = crypto.randomUUID();
      onSaved?.(); window.dispatchEvent(new Event("jimpick:payment-updated"));
    } catch { setError("저장하지 못했습니다. 입금 기록을 다시 확인해 주세요."); }
    finally { lock.current = false; setBusy(false); }
  };
  return <section className="mt-3 space-y-2 border-t border-border pt-3" aria-label="중도금 입금 확인">
    <h3 className="text-sm font-bold">중도금 입금 확인</h3>
    {interimPaid > 0 && <p className="rounded-md border border-payment-review bg-payment-review-soft px-3 py-2 text-sm font-bold text-payment-review" data-interim-confirmed>중도금 입금 확인 완료 · {interimPaid.toLocaleString("ko-KR")}원</p>}
    {pending.length > 0 ? <>
      {pending.map(r => <label key={r.id} className="flex items-center gap-2 text-sm"><input type="radio" name={`interim-${estimateId}`} checked={selected === r.id} disabled={busy} onChange={() => { setSelected(r.id ?? ""); setError(""); }} />{r.depositorName} · 실제 입금 기록 {r.amount.toLocaleString("ko-KR")}원</label>)}
      <Button variant="customerBalance" disabled={busy || !selectedReceipt?.id} onClick={() => void run(false)}>{busy ? "저장 중…" : "중도금 입금 확인"}</Button>
    </> : interimRemaining <= 0 ? null : !row.storageOriginCompletedAt ? <>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={checked} disabled={busy} onChange={e => setChecked(e.target.checked)} />출발지 작업을 완료하고 보관 입고했습니다</label>
      <Button variant="staff" disabled={!checked || busy} onClick={() => void run(true)}>중도금 수납 시작</Button>
    </> : <>
      <p className="text-xs text-muted-foreground">출발지 작업 완료·보관 입고 확인됨</p>
      <p className="text-sm text-muted-foreground">확인할 실제 중도금 입금 기록이 없습니다. 고객의 입금 신고나 입금 기록을 먼저 확인해 주세요.</p>
    </>}
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
  </section>;
}
