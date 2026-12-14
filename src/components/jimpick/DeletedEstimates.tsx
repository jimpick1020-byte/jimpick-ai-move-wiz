import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { listOwnerDeletedEstimates, restoreOwnerDeletedEstimate, type DeletedEstimateRow } from "@/lib/deleted-estimates.functions";
import { useApp } from "@/lib/jimpick";

export function DeletedEstimates() {
  const { authUser } = useApp();
  const userId = authUser?.id;
  const [open, setOpen] = useState(false);
  const [offset, setOffset] = useState(0);
  const [target, setTarget] = useState<DeletedEstimateRow | null>(null);
  const list = useServerFn(listOwnerDeletedEstimates);
  const restore = useServerFn(restoreOwnerDeletedEstimate);
  const cache = useQueryClient();
  const query = useQuery({
    queryKey: ["deleted-estimates", userId, offset], enabled: open && !!userId,
    queryFn: () => list({ data: { offset } }), staleTime: 0,
  });
  const mutation = useMutation({
    mutationFn: async (estimateId: string) => {
      try { return await restore({ data: { estimateId } }); }
      catch (error) {
        const message = error instanceof Error ? error.message : "";
        throw new Error(message.startsWith("복원") || message.startsWith("영구 삭제")
          ? message : "복원하지 못했습니다. 통신 상태를 확인한 뒤 다시 시도해 주세요.");
      }
    },
    onSuccess: async (result) => {
      setTarget(null);
      window.dispatchEvent(new Event("jimpick:payment-updated"));
      await cache.invalidateQueries({ queryKey: ["deleted-estimates", userId] });
      toast.success(result.already ? "이미 복원된 견적입니다" : "견적을 복원했습니다", {
        description: "견적 내역에서 확인하세요. 완료 보관함과 저장된 예약·입금 상태는 유지됩니다.",
      });
    },
  });
  const choose = (row: DeletedEstimateRow) => { mutation.reset(); setTarget(row); };
  return <>
    <Button variant="outline" className="w-full min-h-11 gap-2" onClick={() => { setOffset(0); setOpen(true); }}>
      <RotateCcw className="h-4 w-4" /> 삭제한 견적 복원
    </Button>
    <Dialog open={open} onOpenChange={(value) => { if (!mutation.isPending) { setOpen(value); setTarget(null); mutation.reset(); } }}>
      <DialogContent className="flex flex-col overflow-hidden" style={{ maxHeight: "calc(100% - 2rem)", width: "calc(100% - 2rem)" }}>
        <DialogHeader className="shrink-0">
          <DialogTitle>삭제한 견적 복원</DialogTitle>
          <DialogDescription>이 업체에서 삭제한 견적·계약만 표시합니다. 영구 삭제된 기록은 복원할 수 없습니다.</DialogDescription>
        </DialogHeader>
        {target ? <div className="space-y-4">
          <div className="rounded-xl border p-4 space-y-1">
            <p className="font-bold break-words">{target.customer_name || "이름 없음"}</p>
            <p className="text-sm text-muted-foreground break-words">{target.move_date.slice(0, 10) || "이사일 미입력"} · {target.sheet_no || target.estimate_id}</p>
          </div>
          <p className="text-sm break-keep">이 견적을 복원하시겠습니까? 금액·입금 기록은 그대로 유지합니다. 달력은 저장된 예약 상태에 따라 표시하며, 취소된 문자·작업자 링크·방문 요청은 자동으로 재개하지 않습니다.</p>
          {mutation.isError && <p role="alert" className="text-sm text-destructive">{mutation.error.message}</p>}
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" disabled={mutation.isPending} onClick={() => { setTarget(null); mutation.reset(); }}>목록으로</Button>
            <Button disabled={mutation.isPending} onClick={() => { if (!mutation.isPending) mutation.mutate(target.estimate_id); }}>{mutation.isPending ? "복원 중…" : "복원하기"}</Button>
          </div>
        </div> : <>
          <div className="min-h-0 flex-1 overflow-y-auto space-y-2">
            {query.isPending && <p role="status" className="py-6 text-center">삭제 목록을 불러오는 중…</p>}
            {query.isError && <div role="alert" className="space-y-2"><p>{query.error.message}</p><Button variant="outline" onClick={() => void query.refetch()}>다시 불러오기</Button></div>}
            {query.isSuccess && query.data.rows.length === 0 && <p className="py-6 text-center text-muted-foreground">복원할 삭제 견적이 없습니다.</p>}
            {query.isSuccess && query.data.rows.map(row => <div key={row.estimate_id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border p-3">
              <div className="min-w-0 space-y-1">
                <p className="font-bold break-words">{row.customer_name || "이름 없음"}</p>
                <p className="text-sm text-muted-foreground">{row.move_date.slice(0, 10) || "이사일 미입력"}</p>
                <p className="text-xs text-muted-foreground break-all">{row.sheet_no || row.estimate_id}</p>
                <p className="text-xs text-muted-foreground">삭제일 {new Date(row.deleted_at).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" })}</p>
              </div>
              <Button variant="outline" onClick={() => choose(row)} aria-label={`${row.customer_name || "이름 없음"} 견적 복원`}>복원</Button>
            </div>)}
          </div>
          <div className="flex shrink-0 justify-between gap-2">
            <Button variant="outline" disabled={offset === 0 || query.isFetching} onClick={() => setOffset(Math.max(0, offset - 50))}>이전 목록</Button>
            <Button variant="outline" disabled={!query.data?.hasMore || query.isFetching} onClick={() => setOffset(offset + 50)}>다음 목록</Button>
          </div>
        </>}
      </DialogContent>
    </Dialog>
  </>;
}