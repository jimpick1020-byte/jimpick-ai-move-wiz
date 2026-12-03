import { isRouteManual, pickRouteFields, type RouteFieldSource } from "./route-fields";

/**
 * 그 업체·견적의 최신 저장본(estimate_drafts)에서 이동 거리·예상 이동시간만 읽습니다.
 * 견적서 수정·견적 완료는 이 저장본을 갱신하므로, 고객·작업자 링크는 이 값을 최종값으로 씁니다.
 */
export async function latestSavedRoute(companyId: string, estimateId: string): Promise<(Partial<RouteFieldSource> & { routeManual: boolean }) | null> {
  if (!companyId || !estimateId) return null;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("estimate_drafts")
    .select("payload").eq("user_id", companyId).eq("estimate_id", estimateId)
    .is("deleted_at", null).maybeSingle();
  if (error || !data?.payload || typeof data.payload !== "object") return null;
  const payload = data.payload as Record<string, unknown>;
  const picked = pickRouteFields(payload);
  if (picked.distanceKm === undefined && picked.durationMin === undefined) return null;
  return { ...picked, routeManual: isRouteManual(payload as RouteFieldSource) };
}
