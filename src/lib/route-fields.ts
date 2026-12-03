/**
 * 이동 거리·예상 이동시간 공용 규칙.
 * - 업체가 직접 입력한 값은 routeManualKey(입력 당시 출발·도착 좌표)로 표시합니다.
 *   좌표가 같으면 뒤늦게 도착한 자동 경로 계산이 그 값을 덮어쓰지 않습니다.
 * - 값이 없을 때만 표시하지 않습니다. 직접 입력한 0은 0으로 보여 줍니다
 *   (자동 계산 실패로 남은 0은 "값 없음"입니다).
 */
export interface RouteFieldSource {
  distanceKm?: number | null;
  durationMin?: number | null;
  fromX?: number | null; fromY?: number | null; toX?: number | null; toY?: number | null;
  routeManualKey?: string | null;
  /** 서버가 저장본 기준으로 판정해 링크에 실어 보내는 값 */
  routeManual?: boolean;
}

export function routeCoordKey(d: RouteFieldSource): string {
  return [d.fromX, d.fromY, d.toX, d.toY].map((v) => (typeof v === "number" && Number.isFinite(v) ? String(v) : "")).join(",");
}

export function isRouteManual(d: RouteFieldSource): boolean {
  if (d.routeManual === true) return true;
  return !!d.routeManualKey && d.routeManualKey === routeCoordKey(d);
}

function shown(v: unknown, manual: boolean): number | null {
  if (typeof v !== "number" || !Number.isFinite(v) || v < 0) return null;
  if (v === 0 && !manual) return null;
  return v;
}

export function routeDistance(d: RouteFieldSource): number | null { return shown(d.distanceKm, isRouteManual(d)); }
export function routeDuration(d: RouteFieldSource): number | null { return shown(d.durationMin, isRouteManual(d)); }

export function routeDistanceText(d: RouteFieldSource, empty = "-"): string {
  const v = routeDistance(d); return v == null ? empty : `${v}km`;
}
export function routeDurationText(d: RouteFieldSource, empty = "-"): string {
  const v = routeDuration(d); return v == null ? empty : `${v}분`;
}

/** 저장본에서 이동 거리·시간 관련 값만 꺼냅니다 (다른 값은 건드리지 않습니다) */
export function pickRouteFields(d: Record<string, unknown> | null | undefined): Partial<RouteFieldSource> {
  if (!d || typeof d !== "object") return {};
  const out: Partial<RouteFieldSource> = {};
  if (typeof d.distanceKm === "number" && Number.isFinite(d.distanceKm)) out.distanceKm = d.distanceKm;
  if (typeof d.durationMin === "number" && Number.isFinite(d.durationMin)) out.durationMin = d.durationMin;
  if (typeof d.routeManualKey === "string") out.routeManualKey = d.routeManualKey;
  return out;
}
