import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { listOwnerDeletedIntakeRequests, dismissOwnerDeletedIntakeRequest, restoreOwnerDeletedIntakeRequest, type DeletedIntakeRow } from "@/lib/deleted-intake.functions";
import { reloadIntakeRequests } from "./IntakePanel";
import { useApp } from "@/lib/jimpick";
import { VISIT_TIMES } from "@/lib/intake";

export function DeletedIntakeRequests() {
  const { authUser } = useApp();
  const userId = authUser?.id;
  const [open, setOpen] = useState(false);
  const [offset, setOffset] = useState(0);
  const [target, setTarget] = useState<DeletedIntakeRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeletedIntakeRow | null>(null);
  const [visitDate, setVisitDate] = useState("");
  const [visitTime, setVisitTime] = useState("");
  const restoreLock = useRef(false);
  const deleteLock = useRef(false);
  const list = useServerFn(listOwnerDeletedIntakeRequests);
  const restore = useServerFn(restoreOwnerDeletedIntakeRequest);
  const dismiss = useServerFn(dismissOwnerDeletedIntakeRequest);
  const cache = useQueryClient();
  const query = useQuery({
    queryKey: ["deleted-intake-requests", userId, offset], enabled: open && !!userId,
    queryFn: () => list({ data: { offset } }), staleTime: 0,
  });
  const mutation = useMutation({
    mutationFn: async (data: { requestId: string; visitDate: string; visitTime: string }) => {
      try { return await restore({ data }); }
      catch (error) {
        const message = error instanceof Error ? error.message : "";
        throw new Error(message.startsWith("복원") || message.startsWith("영구 삭제")
          ? message : "복원하지 못했습니다. 통신 상태를 확인한 뒤 다시 시도해 주세요.");
      }
    },
    onSuccess: async (result) => {
      setTarget(null);
      await reloadIntakeRequests();
      window.dispatchEvent(new Event("jimpick:payment-updated"));
      await cache.invalidateQueries({ queryKey: ["deleted-intake-requests", userId] });
      toast.success(result.already ? "이미 복원된 고객 요청입니다" : "고객 요청을 복원했습니다", {
        description: "선택한 방문 날짜의 달력과 고객 요청에서 확인하세요. 이사 예약·입금 상태는 변경하지 않습니다.",
      });
    },
  });
  const deleteMutation = useMutation({
    mutationFn: async (requestId: string) => {
      try { return await dismiss({ data: { requestId } }); }
      catch (error) {
        const message = error instanceof Error ? error.message : "";
        throw new Error(message.startsWith("목록에서 삭제")
          ? message : "목록에서 삭제하지 못했습니다. 통신 상태를 확인한 뒤 다시 시도해 주세요.");
      }
    },
    onSuccess: async () => {
      setDeleteTarget(null);
      if (offset > 0 && query.data?.rows.length === 1) setOffset(Math.max(0, offset - 50));
      await cache.invalidateQueries({ queryKey: ["deleted-intake-requests", userId] });
      toast.success("복원 목록에서 삭제했습니다", { description: "고객 요청 원본과 견적서·입금·방문 기록은 그대로 보존했습니다." });
    },
  });
  const choose = (row: DeletedIntakeRow) => { mutation.reset(); setVisitDate(""); setVisitTime(""); setTarget(row); };
  const submit = async () => {
    if (!target || !visitDate || !visitTime || restoreLock.current) return;
    restoreLock.current = true;
    try { await mutation.mutateAsync({ requestId: target.id, visitDate, visitTime }); }
    catch { /* The mutation's visible error keeps the form available for retry. */ }
    finally { restoreLock.current = false; }
  };
  const submitDelete = async () => {
    if (!deleteTarget || deleteLock.current) return;
    deleteLock.current = true;
    try { await deleteMutation.mutateAsync(deleteTarget.id); }
    catch { /* Keep the confirmation and its actual error available for retry. */ }
    finally { deleteLock.current = false; }
  };
  return <>
    <Button variant="outline" className="w-full min-h-11 gap-2" onClick={() => { setOffset(0); setOpen(true); }}>
      <RotateCcw className="h-4 w-4" /> 삭제한 고객 요청 복원
    </Button>
    <Dialog open={open} onOpenChange={(value) => { if (!mutation.isPending && !deleteMutation.isPending) { setOpen(value); setTarget(null); setDeleteTarget(null); mutation.reset(); deleteMutation.reset(); } }}>
      <DialogContent className="flex flex-col overflow-hidden" style={{ maxHeight: "calc(100% - 2rem)", width: "calc(100% - 2rem)" }}>
        <DialogHeader className="shrink-0">
          <DialogTitle>삭제한 고객 요청 복원</DialogTitle>
          <DialogDescription>이 업체에서 삭제한 고객 사전정보 요청만 표시합니다. 완료 처리·목록에서 삭제한 요청은 제외합니다.</DialogDescription>
        </DialogHeader>
        {target ? <div className="space-y-4">
          <div className="rounded-xl border p-4 space-y-1">
            <p className="font-bold break-words">{target.customer_name || "이름 없음"}</p>
            <p className="text-sm text-muted-foreground break-words">{target.move_date.slice(0, 10) || "이사일 미입력"} · {target.customer_phone || "연락처 미입력"}</p>
          </div>
          <p className="text-sm break-keep">고객 요청을 다시 진행하고 선택한 방문 날짜에 달력 표시를 복원합니다. 삭제 당시 지워진 방문 날짜는 추정하지 않으니 직접 선택해 주세요. 고객 입력·견적·금액·입금 기록은 그대로 유지하며, 문자는 보내지 않습니다.</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="min-w-0 text-sm font-medium">복원할 방문 날짜
              <input type="date" aria-label="복원할 방문 날짜" value={visitDate} disabled={mutation.isPending} onChange={e => setVisitDate(e.target.value)} className="mt-1 block w-full min-w-0 rounded-lg border bg-background px-2 py-2" />
            </label>
            <label className="min-w-0 text-sm font-medium">복원할 방문 시간
              <select aria-label="복원할 방문 시간" value={visitTime} disabled={mutation.isPending} onChange={e => setVisitTime(e.target.value)} className="mt-1 block w-full min-w-0 rounded-lg border bg-background px-2 py-2">
                <option value="">시간 선택</option>
                {VISIT_TIMES.map(time => <option key={time} value={time}>{time}</option>)}
              </select>
            </label>
          </div>
          {mutation.isError && <p role="alert" className="text-sm text-destructive">{mutation.error.message}</p>}
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" disabled={mutation.isPending} onClick={() => { setTarget(null); mutation.reset(); }}>목록으로</Button>
            <Button disabled={mutation.isPending || !visitDate || !visitTime} onClick={() => void submit()}>{mutation.isPending ? "복원 중…" : "복원하기"}</Button>
          </div>
        </div> : <>
          <div className="min-h-0 flex-1 overflow-y-auto space-y-2">
            {query.isPending && <p role="status" className="py-6 text-center">삭제 목록을 불러오는 중…</p>}
            {query.isError && <div role="alert" className="space-y-2"><p>{query.error.message}</p><Button variant="outline" onClick={() => void query.refetch()}>다시 불러오기</Button></div>}
            {query.isSuccess && query.data.rows.length === 0 && <p className="py-6 text-center text-muted-foreground">복원할 삭제 고객 요청이 없습니다.</p>}
            {query.isSuccess && query.data.rows.map(row => <div key={row.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border p-3">
              <div className="min-w-0 space-y-1">
                <p className="font-bold break-words">{row.customer_name || "이름 없음"}</p>
                <p className="text-sm text-muted-foreground">{row.move_date.slice(0, 10) || "이사일 미입력"}</p>
                <p className="text-xs text-muted-foreground break-all">{row.customer_phone || "연락처 미입력"}</p>
                <p className="text-xs text-muted-foreground">삭제일 {new Date(row.deleted_at).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" })}</p>
              </div>
              <div className="flex items-center gap-1">
                <Button variant="outline" onClick={() => choose(row)} aria-label={`${row.customer_name || "이름 없음"} 고객 요청 복원`}>복원</Button>
                <Button variant="ghost" size="icon" className="text-destructive" aria-label={`${row.customer_name || "이름 없음"} 고객 요청 목록에서 삭제`} title="목록에서 삭제" onClick={() => { deleteMutation.reset(); setDeleteTarget(row); }}><Trash2 className="size-5" /></Button>
              </div>
            </div>)}
          </div>
          <div className="flex shrink-0 justify-between gap-2">
            <Button variant="outline" disabled={offset === 0 || query.isFetching} onClick={() => setOffset(Math.max(0, offset - 50))}>이전 목록</Button>
            <Button variant="outline" disabled={!query.data?.hasMore || query.isFetching} onClick={() => setOffset(offset + 50)}>다음 목록</Button>
          </div>
        </>}
      </DialogContent>
    </Dialog>
    <AlertDialog open={!!deleteTarget} onOpenChange={(value) => { if (!value && !deleteMutation.isPending) { setDeleteTarget(null); deleteMutation.reset(); } }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>복원 목록에서 삭제할까요?</AlertDialogTitle>
          <AlertDialogDescription>
            {deleteTarget?.customer_name || "이름 없음"} · {deleteTarget?.move_date.slice(0, 10) || "이사일 미입력"}<br />
            이 요청은 복원 목록에 다시 표시되지 않습니다. 고객 요청 원본과 연결된 견적서·입금·방문 기록은 그대로 보존합니다.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {deleteMutation.isError && <p role="alert" className="text-sm text-destructive">{deleteMutation.error.message}</p>}
        <AlertDialogFooter className="flex-row gap-2">
          <AlertDialogCancel className="mt-0 flex-1" disabled={deleteMutation.isPending}>취소</AlertDialogCancel>
          <AlertDialogAction className="flex-1 bg-destructive text-destructive-foreground" disabled={deleteMutation.isPending} onClick={(event) => { event.preventDefault(); void submitDelete(); }}>{deleteMutation.isPending ? "삭제 중…" : "목록에서 삭제"}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>;
}
