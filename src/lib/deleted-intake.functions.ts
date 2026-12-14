import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { VISIT_TIMES } from "./intake";

const deletedRow = z.object({
  id: z.string().uuid(), customer_name: z.string().nullable(), customer_phone: z.string().nullable(),
  move_date: z.string(), deleted_at: z.string(),
});
export type DeletedIntakeRow = z.infer<typeof deletedRow>;

export const listOwnerDeletedIntakeRequests = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ offset: z.number().int().min(0).max(100000) }).parse(d))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("list_owner_deleted_intake_requests", { p_offset: data.offset });
    const parsed = z.object({ ok: z.boolean(), rows: z.array(deletedRow) }).safeParse(result.data);
    if (result.error || !parsed.success || !parsed.data.ok) throw new Error("삭제 목록을 불러오지 못했습니다. 다시 시도해 주세요.");
    return { rows: parsed.data.rows.slice(0, 50), hasMore: parsed.data.rows.length > 50 };
  });

export const restoreOwnerDeletedIntakeRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ requestId: z.string().uuid(), visitDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), visitTime: z.string().refine(time => VISIT_TIMES.includes(time)) }).parse(d))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("restore_owner_intake_visit", { p_request_id: data.requestId, p_visit_date: data.visitDate, p_visit_time: data.visitTime });
    const parsed = z.object({ ok: z.boolean(), already: z.boolean().optional(), reason: z.string().optional() }).safeParse(result.data);
    if (result.error || !parsed.success) throw new Error("복원하지 못했습니다. 다시 시도해 주세요.");
    if (!parsed.data.ok) throw new Error("복원할 고객 요청을 찾지 못했습니다. 완료된 방문·견적 또는 예약금 확인·영구 삭제된 기록은 방문 일정으로 복원하지 않습니다.");
    return { ok: true, already: parsed.data.already ?? false };
  });

export const purgeOwnerDeletedIntakeRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ requestId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("purge_owner_deleted_intake_request", { p_request_id: data.requestId });
    const parsed = z.object({ ok: z.boolean(), reason: z.string().optional() }).safeParse(result.data);
    if (result.error || !parsed.success) throw new Error("영구 삭제하지 못했습니다. 통신 상태를 확인한 뒤 다시 시도해 주세요.");
    if (!parsed.data.ok) {
      const message = parsed.data.reason === "formal_preserved" || parsed.data.reason === "protected"
        ? "연결된 정식 견적·입금·완료 방문 기록이 있어 영구 삭제하지 않았습니다."
        : parsed.data.reason === "shared_request"
          ? "같은 견적에 연결된 다른 고객 요청이 있어 영구 삭제하지 않았습니다."
          : "영구 삭제할 고객 요청을 찾지 못했습니다. 삭제 목록을 다시 확인해 주세요.";
      throw new Error(message);
    }
    return { ok: true };
  });
