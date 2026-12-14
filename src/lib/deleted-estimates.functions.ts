import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const deletedRow = z.object({
  estimate_id: z.string(), customer_name: z.string(), move_date: z.string(),
  sheet_no: z.string(), deleted_at: z.string(),
});
export type DeletedEstimateRow = z.infer<typeof deletedRow>;

export const listOwnerDeletedEstimates = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ offset: z.number().int().min(0).max(100000) }).parse(d))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("list_owner_deleted_estimates", { p_offset: data.offset });
    const parsed = z.object({ ok: z.boolean(), rows: z.array(deletedRow) }).safeParse(result.data);
    if (result.error || !parsed.success || !parsed.data.ok) throw new Error("삭제 목록을 불러오지 못했습니다. 다시 시도해 주세요.");
    return { rows: parsed.data.rows.slice(0, 50), hasMore: parsed.data.rows.length > 50 };
  });

export const restoreOwnerDeletedEstimate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ estimateId: z.string().min(1).max(120) }).parse(d))
  .handler(async ({ data, context }) => {
    const result = await context.supabase.rpc("restore_owner_deleted_estimate", { p_estimate_id: data.estimateId });
    const parsed = z.object({ ok: z.boolean(), already: z.boolean().optional(), reason: z.string().optional() }).safeParse(result.data);
    if (result.error || !parsed.success) throw new Error("복원하지 못했습니다. 다시 시도해 주세요.");
    if (!parsed.data.ok) throw new Error(parsed.data.reason === "purged"
      ? "영구 삭제된 기록은 복원할 수 없습니다."
      : "복원할 기록을 찾지 못했습니다. 삭제 목록을 다시 확인해 주세요.");
    return { ok: true, already: parsed.data.already ?? false };
  });