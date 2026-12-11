import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { isIdentityEvent, recoverAuthSession } from "./auth-recovery";
import { ITEMS_1000, CATS20 } from "./items-catalog-1000";
import { INTAKE_EXTRA_ITEMS } from "./intake";
import { useDraftAutosave, type DraftSaveState } from "./use-draft-autosave";
import { loadEstimateDraft } from "./draft-sync.functions";
import { registerCustomIcons } from "./jimpick-icon3d";
import { mergeItemCatalog } from "./item-catalog-merge";
import { applyLadderAuto } from "./ladder-fee";
import { extraLadderIncluded, type ExtraOrigin } from './multi-origin';
import { usePersistentItemCatalog } from "./use-persistent-item-catalog";
import { FEATURED_HOUSEHOLD_100 } from "./featured-household-100";
import { saveSafeSnapshot } from "./safe-state";
import { formatDraftPhones } from "./format-input";
import { DEFAULT_AI_SCAN_ENABLED, aiScanSettingKey, parseAiScanSetting } from "./ai-scan-setting";
import { mergeSavedSheet } from './saved-sheet';

// ============ Types ============
export type MoveType = "포장이사" | "반포장이사" | "일반이사" | "보관이사" | "사무실이사";
export type WorkEnv = "없음" | "계단" | "엘리베이터" | "계단+엘리베이터";
/** 한 장소(출발지/도착지)의 작업 방식 — 둘 중 하나만 선택 */
export type WorkMethod = "계단" | "엘리베이터";
export type EstimateStatus = "작성중" | "진행중" | "완료" | "취소";

export interface RoomItems {
  [itemId: string]: number;
}
export interface Room {
  id: string;
  originId?: string;
  name: string;
  /** 방 그림 종류(처음 이름) — 이름을 바꿔도 그림은 그대로 둡니다 */
  kind?: string;
  items: RoomItems;
  /**
   * 품목별 폐기물 표시 (item_id → true). 방마다·품목마다 따로 저장합니다.
   * 없으면 일반 이사짐입니다. AI 분석은 이 값을 바꾸지 않습니다.
   */
  disposal?: Record<string, boolean>;
}

/** 폐기로 표시한 품목 목록 (방 이름, 품목 id, 수량) — 일반 이사짐과 분리된 폐기물 데이터 */
export function disposalItems(e: { rooms?: Room[] }): { room: string; id: string; qty: number }[] {
  const out: { room: string; id: string; qty: number }[] = [];
  for (const r of e.rooms ?? []) {
    for (const [id, qty] of Object.entries(r.items ?? {})) {
      if (qty > 0 && r.disposal?.[id]) out.push({ room: r.name, id, qty });
    }
  }
  return out;
}
export function hasDisposalItems(e: { rooms?: Room[] }): boolean {
  return disposalItems(e).length > 0;
}

export function isDisposal(room: { disposal?: Record<string, boolean> } | null | undefined, itemId: string): boolean {
  return !!room?.disposal?.[itemId];
}
export interface OptionItem {
  id: string;
  name: string;
  /** 옵션 추가 당시 선택한 카탈로그 ID와 영구 그림 경로 (구 기록은 생략 가능). */
  catalogItemId?: string;
  imageUrl?: string;
  enabled: boolean;
  price: number;
  /** 별도(견적 합계에서 제외) */
  separate: boolean;
}
export interface CustomItem {
  id: string;
  name: string;
  cat: string;
  extra: number;
  /** 직접 고른 3D 아이콘 경로 (없으면 이름으로 추천한 아이콘) */
  icon?: string;
  /** 생성 품목의 같은 종류 묶음과 크기 — 구 견적에는 없어도 됩니다. */
  subgroup?: string;
  size?: "소형" | "중형" | "대형";
  /**
   * 목록에서 지웠는지 (지운 뒤에도 지난 견적서에는 이름·수량이 그대로 남도록
   * 실제로 지우지 않고 이 값만 false 로 바꿉니다)
   */
  active?: boolean;
}
export interface Estimate {
  id: string;
  extraOrigin?: ExtraOrigin;
  houseLinked?: boolean;
  /** 두 집 견적에서 지금 작성 중인 집 (from* 필드에 들어 있는 집) */
  activeHouse?: 'origin-1' | 'origin-2';
  /** 집별 마지막 작성 단계 */
  houseSteps?: Record<string, string>;
  routeMode?: 'sequential' | 'separate';
  routeSegments?: { distanceKm: number; durationMin: number }[];
  lastWritingScreen?: string;
  intakeOwnerStartedAt?: string;
  createdAt: number;
  status: EstimateStatus;
  customerName: string;
  phone: string;
  moveType: MoveType;
  moveDate: string;
  moveTime: string;
  fromAddress: string;
  fromDetail: string;
  toAddress: string;
  toDetail: string;
  fromJibun?: string;
  fromZip?: string;
  toJibun?: string;
  toZip?: string;
  /** 출발지·도착지 좌표 (경도 x, 위도 y) */
  fromX?: number | null;
  fromY?: number | null;
  toX?: number | null;
  toY?: number | null;
  distanceKm: number;
  durationMin: number;
  /** 이동 거리·시간을 직접 입력했을 때의 좌표 키 (route-fields.ts) */
  routeManualKey?: string | null;
  /** @deprecated 출발지·도착지 공용 작업환경(구 데이터 호환용). 새 코드는 fromEnv/toEnv 를 씁니다. */
  workEnv: WorkEnv;
  /**
   * 출발지·도착지 작업 방식(계단/엘리베이터) — 각각 독립적으로 저장합니다.
   * 값이 없으면 아직 선택하지 않은 것으로 봅니다(구 데이터). 임의로 계단으로 간주하지 않습니다.
   */
  fromEnv?: WorkMethod;
  toEnv?: WorkMethod;
  /** 고객 사전정보에서 「방문 후 결정」을 고른 경우 */
  fromDecideOnVisit?: boolean;
  toDecideOnVisit?: boolean;
  fromFloor: number;
  toFloor: number;
  /** 사장님이 층수를 직접 고친 경우 표시 — 주소에서 찾은 층수로 덮어쓰지 않습니다 */
  fromFloorEdited?: boolean;
  toFloorEdited?: boolean;
  workers: number;
  assignedWorkerIds?: string[];
  kitchenStaff: number;
  truck1t: number;
  truck35t?: number;
  /** Explicit company quote per 3.5-ton vehicle; missing is not a free vehicle. */
  truck35Price?: number;
  truck5t: number;
  ladder: number;
  /** 사다리차 상세 */
  ladderFrom: boolean;
  ladderFromTruck5t?: number;
  ladderFromTruck1t?: number;
  ladderToTruck5t?: number;
  ladderToTruck1t?: number;
  ladderTo: boolean;
  ladderFromPrice: number;
  ladderToPrice: number;
  ladderPrice: number;
  ladderSeparate: boolean;
  /** 사다리차 출발지·도착지 별도 여부 (견적 합계에서 제외) */
  ladderFromSeparate: boolean;
  ladderToSeparate: boolean;
  /** 사장님이 사다리차 금액을 직접 입력한 지점 — 자동 계산으로 덮어쓰지 않습니다 */
  ladderFromManual?: boolean;
  ladderToManual?: boolean;
  /** 자동 계산 기준이 없을 때 안내 문구(금액 미확정) */
  ladderFromNote?: string;
  ladderToNote?: string;
  /** 사장님이 방을 추가·이름 변경·순서 변경·삭제한 견적 — 화면은 rooms 순서만 따릅니다 */
  roomsCustomized?: boolean;
  /** 상세 내역에서 직접 추가·수정하는 항목 */
  extraCharges: { id: string; label: string; amount: number }[];
  /** 고객 메모 */
  memo: string;
  /** 특약사항 */
  specialTerms: string;
  rooms: Room[];
   /** 4단계에서 고른 평수 구간 (예: "30~40평") */
  sizeTab?: string;
  /** 4단계에서 고른 도착지 평수 구간 — 없으면 미선택(출발지 값을 복사하지 않음) */
  toSizeTab?: string;
  customItems: CustomItem[];
  hiddenItems: string[];
  /** 사장님이 수정한 품목 이름(작성 당시 고정). 품목 ID는 그대로입니다. */
  itemNames?: Record<string, string>;
  /** 최근 선택한 품목 id (최신순, 품목 화면 위쪽에 표시) */
  recentItems?: string[];
  options: OptionItem[];

  storageStart: string;
  storageEnd: string;
  storageDaily: number;
  /** 보관이사가 아니어도 보관 서비스를 추가한 경우 */
  storageEnabled?: boolean;
  /** true: 보관료를 처음 견적에 넣지 않고 보관 종료 후 최종 정산에서만 더합니다. 없으면(예전 견적) 기존처럼 이미 포함. */
  storageDeferred?: boolean;
  /** 업체가 실제 보관 종료일을 확정했는지 (확정 전에는 보관료를 0원으로 처리하지 않고 '최종 정산 준비 중') */
  storageEndConfirmed?: boolean;
  /** 보관이사 납부 계획. 비용이 아니며 미설정은 0원입니다. */
  plannedInterim?: number;

  /** 기본 운송료 직접 입력 (null이면 자동 계산) */
  transportOverride?: number | null;
  /** 예상 견적 금액 직접 입력 (null이면 자동 합계) */
  totalOverride?: number | null;
  total: number;
  /** Revision of the last explicitly saved final sheet, not an autosave. */
  sheetSavedRevision?: number;
  /** @deprecated 구 견적 호환용. 폐기 품목은 견적 합계에서 제외합니다. */
  disposalFee?: number | null;
  /** @deprecated 구 견적 호환용. 현재 화면에는 폐기 안내문구를 표시하지 않습니다. */
  disposalNotice?: string;
  showDisposalNotice?: boolean;

  // ── 종이 견적서 ─────────────────────────────────────────
  /** 견적번호 — 예) JP-2026-0810-001. 견적서를 처음 열 때 붙습니다 */
  sheetNo?: string;
  /** 견적서 차수 — 1차, 2차 수정 견적서 … */
  sheetVersion?: number;
  /** 담당자 이름 (견적서 서명란) */
  staffName?: string;
  /** 담당자 연락처 — 고객이 바로 전화할 수 있게 견적서·공유 화면에 표시됩니다 */
  staffPhone?: string;
  /** 입금 계좌 — 은행 / 계좌번호 / 예금주 */
  bankName?: string;
  bankAccount?: string;
  bankHolder?: string;
  /** 약관 동의 기록 (고객이 공유 화면에서 예약을 확정하면 채워집니다) */
  termsSentAt?: number;
  termsVersion?: string;
  termsViewedAt?: number;
  termsAcceptedAt?: number;
  termsSnapshot?: string;
  reservationConfirmedAt?: number;
  /** 할인 금액 */
  discount?: number;
  /** Owner-entered VAT, included once in the final quote. */
  vatAmount?: number;
  /** 예약금 (잔금은 총액 − 예약금으로 계산합니다) */
  deposit?: number;
  /** Manually agreed reservation amount, separate from actual payment evidence. */
  depositOverride?: number;
  /** 견적서 안내 문구 */
  sheetNote?: string;
  /** 확정한 시각 — 확정 뒤에는 금액이 바뀌어도 이 스냅샷을 씁니다 */
  sheetConfirmedAt?: number;
  /** 확정 당시 그대로 얼려 둔 내용 */
  sheetSnapshot?: EstimateSheetSnapshot | null;
  /**
   * 고객용 보안 링크 토큰.
   * 견적번호로 유추할 수 없도록 무작위로 만듭니다.
   * 견적서를 고쳐 차수가 올라가면 새로 만듭니다.
   */
  shareToken?: string;
  /** 그 토큰이 몇 차 견적서의 것인지 */
  shareTokenVersion?: number;
  /** 수정·발송 이력 */
  sheetHistory?: SheetHistoryEntry[];
  /** 고객 사전정보 링크로 만든 초안이면 그 요청 id */
  intakeRequestId?: string;
  /** 고객 상세주소에서 확실히 찾은 층수 또는 「방문 확인 예정」 (참고용) */
  intakeFromFloor?: string;
  intakeFromSize?: string;
  /** 고객이 사전정보에서 고른 도착지 평수(참고) */
  intakeToSize?: string;
  intakeSubmittedAt?: string;
  intakeToFloor?: string;
  /** 고객이 고른 방별 품목·폐기물 요약 */
  intakeNote?: string;
  intakeSiteDecision?: string;
  intakeDisposalFee?: string;
}

/** 확정 당시의 견적서 내용 (단가가 바뀌어도 이 값이 유지됩니다) */
export interface EstimateSheetSnapshot {
  sheetNo: string;
  version: number;
  confirmedAt: number;
  total: number;
  parts: { label: string; amount: number }[];
  rooms: { name: string; items: { id: string; name: string; qty: number }[] }[];
}

/** 견적서 수정·발송 이력 한 줄 */
export interface SheetHistoryEntry {
  version: number;
  at: number;
  staff: string;
  beforeTotal: number;
  afterTotal: number;
  /** 발송한 경우에만 */
  sentAt?: number;
  sentResult?: string;
}

/**
 * 견적번호를 만듭니다 — JP-연도-월일-순번
 * 같은 날 이미 만든 번호를 보고 순번을 올려 중복되지 않게 합니다.
 */
export function makeSheetNo(existing: Estimate[], now = new Date()): string {
  const y = now.getFullYear();
  const md = `${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const prefix = `JP-${y}-${md}-`;
  const used = existing
    .map((e) => e.sheetNo)
    .filter((n): n is string => !!n && n.startsWith(prefix))
    .map((n) => Number(n.slice(prefix.length)) || 0);
  const next = (used.length ? Math.max(...used) : 0) + 1;
  return `${prefix}${String(next).padStart(3, "0")}`;
}

// ============ Constants ============
export const CATEGORIES = ["전체", "가구", "가전", "주방", "생활용품", "잔짐", "특수"] as const;
export const ITEM_CATALOG: {
  id: string;
  name: string;
  cat: string;
  emoji: string;
  sub?: string;
  extra?: number;
}[] = [
  // ===== 가전 =====
  { id: "fridge", name: "냉장고", cat: "가전", sub: "대형가전", emoji: "🧊", extra: 30000 },
  { id: "kimchi", name: "김치냉장고", cat: "가전", sub: "대형가전", emoji: "🥬", extra: 30000 },
  { id: "minifridge", name: "미니냉장고", cat: "가전", sub: "대형가전", emoji: "🧊" },
  { id: "freezer", name: "냉동고", cat: "가전", sub: "대형가전", emoji: "🧊", extra: 20000 },
  { id: "winecellar", name: "와인셀러", cat: "가전", sub: "대형가전", emoji: "🍷", extra: 20000 },
  { id: "washer", name: "세탁기", cat: "가전", sub: "세탁가전", emoji: "🌀", extra: 20000 },
  { id: "drumwasher", name: "드럼세탁기", cat: "가전", sub: "세탁가전", emoji: "🌀", extra: 20000 },
  { id: "dryer", name: "건조기", cat: "가전", sub: "세탁가전", emoji: "♨️", extra: 20000 },
  { id: "styler", name: "스타일러", cat: "가전", sub: "세탁가전", emoji: "👔", extra: 20000 },
  { id: "tv", name: "TV", cat: "가전", sub: "영상·음향", emoji: "📺", extra: 10000 },
  {
    id: "bigtv",
    name: "대형TV(75인치+)",
    cat: "가전",
    sub: "영상·음향",
    emoji: "📺",
    extra: 30000,
  },
  { id: "walltv", name: "벽걸이TV", cat: "가전", sub: "영상·음향", emoji: "📺", extra: 20000 },
  { id: "projector", name: "프로젝터", cat: "가전", sub: "영상·음향", emoji: "📽️" },
  { id: "speaker", name: "오디오·스피커", cat: "가전", sub: "영상·음향", emoji: "🔊" },
  { id: "console", name: "게임기", cat: "가전", sub: "영상·음향", emoji: "🎮" },
  { id: "aircon", name: "스탠드 에어컨", cat: "가전", sub: "냉난방", emoji: "❄️", extra: 30000 },
  {
    id: "wallaircon",
    name: "벽걸이 에어컨",
    cat: "가전",
    sub: "냉난방",
    emoji: "❄️",
    extra: 20000,
  },
  { id: "airpurifier", name: "공기청정기", cat: "가전", sub: "냉난방", emoji: "🍃" },
  { id: "dehumid", name: "제습기", cat: "가전", sub: "냉난방", emoji: "💨" },
  { id: "humid", name: "가습기", cat: "가전", sub: "냉난방", emoji: "💧" },
  { id: "fan", name: "선풍기", cat: "가전", sub: "냉난방", emoji: "🌬️" },
  { id: "heater", name: "온풍기·히터", cat: "가전", sub: "냉난방", emoji: "🔥" },
  { id: "electricmat", name: "전기장판", cat: "가전", sub: "냉난방", emoji: "🛏️" },
  { id: "pc", name: "컴퓨터·모니터", cat: "가전", sub: "사무·기타", emoji: "🖥️" },
  { id: "printer", name: "프린터", cat: "가전", sub: "사무·기타", emoji: "🖨️" },
  { id: "vacuum", name: "청소기", cat: "가전", sub: "사무·기타", emoji: "🧹" },
  { id: "robotvac", name: "로봇청소기", cat: "가전", sub: "사무·기타", emoji: "🤖" },
  { id: "bidet", name: "비데", cat: "가전", sub: "사무·기타", emoji: "🚽" },
  { id: "sewing", name: "재봉틀", cat: "가전", sub: "사무·기타", emoji: "🧵" },
  {
    id: "digitalpiano",
    name: "디지털 피아노",
    cat: "가전",
    sub: "사무·기타",
    emoji: "🎹",
    extra: 20000,
  },

  // ===== 주방 =====
  { id: "microwave", name: "전자레인지", cat: "주방", sub: "주방가전", emoji: "🍱" },
  { id: "oven", name: "오븐", cat: "주방", sub: "주방가전", emoji: "🔥" },
  { id: "airfryer", name: "에어프라이어", cat: "주방", sub: "주방가전", emoji: "🍟" },
  { id: "gasrange", name: "가스레인지", cat: "주방", sub: "주방가전", emoji: "🔥" },
  { id: "induction", name: "인덕션", cat: "주방", sub: "주방가전", emoji: "🍳" },
  { id: "dishwasher", name: "식기세척기", cat: "주방", sub: "주방가전", emoji: "🍽️", extra: 20000 },
  { id: "waterpurifier", name: "정수기", cat: "주방", sub: "주방가전", emoji: "💧" },
  { id: "riceCooker", name: "밥솥", cat: "주방", sub: "주방가전", emoji: "🍚" },
  { id: "coffee", name: "커피머신", cat: "주방", sub: "주방가전", emoji: "☕" },
  { id: "blender", name: "믹서기", cat: "주방", sub: "주방가전", emoji: "🥤" },
  { id: "toaster", name: "토스터", cat: "주방", sub: "주방가전", emoji: "🍞" },
  { id: "kettle", name: "전기포트", cat: "주방", sub: "주방가전", emoji: "🫖" },
  { id: "dishrack", name: "식기건조대", cat: "주방", sub: "주방살림", emoji: "🍽️" },
  { id: "dishcabinet", name: "그릇장", cat: "주방", sub: "주방살림", emoji: "🍽️", extra: 10000 },
  { id: "kitchencabinet", name: "주방 수납장", cat: "주방", sub: "주방살림", emoji: "🗄️" },
  { id: "potset", name: "냄비·주방용품", cat: "주방", sub: "주방살림", emoji: "🍲" },
  { id: "ricebin", name: "쌀통", cat: "주방", sub: "주방살림", emoji: "🍚" },
  { id: "kimchipot", name: "김치통·장독", cat: "주방", sub: "주방살림", emoji: "🏺" },

  // ===== 가구 =====
  { id: "bed", name: "침대(싱글)", cat: "가구", sub: "침실", emoji: "🛏️", extra: 20000 },
  { id: "bedq", name: "침대(퀸·킹)", cat: "가구", sub: "침실", emoji: "🛏️", extra: 30000 },
  { id: "bunkbed", name: "2층침대", cat: "가구", sub: "침실", emoji: "🛏️", extra: 30000 },
  { id: "babybed", name: "아기침대", cat: "가구", sub: "침실", emoji: "🛏️" },
  { id: "mattress", name: "매트리스", cat: "가구", sub: "침실", emoji: "🛏️", extra: 20000 },
  { id: "wardrobe", name: "장롱", cat: "가구", sub: "침실", emoji: "🚪", extra: 30000 },
  { id: "builtin", name: "붙박이장", cat: "가구", sub: "침실", emoji: "🚪", extra: 30000 },
  { id: "hanger", name: "행거", cat: "가구", sub: "침실", emoji: "👕" },
  { id: "vanity", name: "화장대", cat: "가구", sub: "침실", emoji: "💄" },
  { id: "drawer", name: "서랍장", cat: "가구", sub: "침실", emoji: "🗄️" },
  { id: "nightstand", name: "협탁", cat: "가구", sub: "침실", emoji: "🛋️" },
  { id: "sofa", name: "소파(3인)", cat: "가구", sub: "거실", emoji: "🛋️", extra: 20000 },
  { id: "sofabig", name: "소파(4인 이상)", cat: "가구", sub: "거실", emoji: "🛋️", extra: 30000 },
  { id: "recliner", name: "리클라이너", cat: "가구", sub: "거실", emoji: "🛋️", extra: 20000 },
  { id: "floorsofa", name: "좌식소파", cat: "가구", sub: "거실", emoji: "🛋️" },
  { id: "tvstand", name: "TV장·거실장", cat: "가구", sub: "거실", emoji: "📺", extra: 10000 },
  { id: "teatable", name: "티테이블", cat: "가구", sub: "거실", emoji: "☕" },
  { id: "displaycase", name: "장식장·진열장", cat: "가구", sub: "거실", emoji: "🏺", extra: 10000 },
  { id: "shoerack", name: "신발장", cat: "가구", sub: "거실", emoji: "👟" },
  { id: "table", name: "식탁(4인)", cat: "가구", sub: "주방·식당", emoji: "🍽️", extra: 10000 },
  {
    id: "table6",
    name: "식탁(6인 이상)",
    cat: "가구",
    sub: "주방·식당",
    emoji: "🍽️",
    extra: 20000,
  },
  {
    id: "marbletable",
    name: "대리석 식탁",
    cat: "가구",
    sub: "주방·식당",
    emoji: "🪨",
    extra: 30000,
  },
  { id: "island", name: "아일랜드 식탁", cat: "가구", sub: "주방·식당", emoji: "🍽️", extra: 20000 },
  { id: "chair", name: "의자", cat: "가구", sub: "주방·식당", emoji: "🪑" },
  { id: "desk", name: "책상", cat: "가구", sub: "서재·사무", emoji: "🖥️", extra: 10000 },
  {
    id: "officedesk",
    name: "사무용 책상",
    cat: "가구",
    sub: "서재·사무",
    emoji: "🖥️",
    extra: 10000,
  },
  { id: "officechair", name: "사무용 의자", cat: "가구", sub: "서재·사무", emoji: "🪑" },
  { id: "shelf", name: "책장", cat: "가구", sub: "서재·사무", emoji: "📚", extra: 10000 },
  { id: "wallshelf", name: "벽선반", cat: "가구", sub: "서재·사무", emoji: "🪵" },
  { id: "partition", name: "파티션", cat: "가구", sub: "서재·사무", emoji: "🚧" },
  { id: "foldtable", name: "접이식 테이블", cat: "가구", sub: "서재·사무", emoji: "🪑" },

  // ===== 생활용품 =====
  { id: "drying", name: "빨래건조대", cat: "생활용품", sub: "생활", emoji: "🧺" },
  { id: "toolbox", name: "공구함", cat: "생활용품", sub: "생활", emoji: "🧰" },
  { id: "cleaning", name: "청소도구", cat: "생활용품", sub: "생활", emoji: "🧽" },
  { id: "ladder2", name: "사다리", cat: "생활용품", sub: "생활", emoji: "🪜" },
  { id: "standlight", name: "스탠드 조명", cat: "생활용품", sub: "생활", emoji: "💡" },
  { id: "mirror", name: "전신거울", cat: "생활용품", sub: "생활", emoji: "🪞" },
  { id: "frame", name: "액자", cat: "생활용품", sub: "생활", emoji: "🖼️" },
  { id: "curtain", name: "커튼·블라인드", cat: "생활용품", sub: "생활", emoji: "🪟" },
  { id: "carpet", name: "카펫·러그", cat: "생활용품", sub: "생활", emoji: "🧶" },
  { id: "blanket", name: "이불세트", cat: "생활용품", sub: "생활", emoji: "🛌" },
  { id: "storagebin", name: "정리함", cat: "생활용품", sub: "생활", emoji: "🗃️" },
  { id: "luggage", name: "캐리어·여행가방", cat: "생활용품", sub: "생활", emoji: "🧳" },
  { id: "plant", name: "화분", cat: "생활용품", sub: "취미·레저", emoji: "🪴" },
  {
    id: "bigplant",
    name: "대형화분",
    cat: "생활용품",
    sub: "취미·레저",
    emoji: "🌳",
    extra: 20000,
  },
  { id: "bicycle", name: "자전거", cat: "생활용품", sub: "취미·레저", emoji: "🚲" },
  { id: "kickboard", name: "킥보드", cat: "생활용품", sub: "취미·레저", emoji: "🛴" },
  { id: "golf", name: "골프백", cat: "생활용품", sub: "취미·레저", emoji: "🏌️" },
  { id: "camping", name: "캠핑용품", cat: "생활용품", sub: "취미·레저", emoji: "⛺" },
  { id: "ski", name: "스키·보드", cat: "생활용품", sub: "취미·레저", emoji: "🎿" },
  { id: "fitness", name: "운동기구", cat: "생활용품", sub: "취미·레저", emoji: "🏋️" },
  { id: "stroller", name: "유모차", cat: "생활용품", sub: "유아·반려", emoji: "🍼" },
  { id: "babyitems", name: "아기용품", cat: "생활용품", sub: "유아·반려", emoji: "🧸" },
  { id: "petcage", name: "반려동물 케이지", cat: "생활용품", sub: "유아·반려", emoji: "🐶" },
  { id: "cattower", name: "캣타워", cat: "생활용품", sub: "유아·반려", emoji: "🐱" },

  // ===== 특수·리스크 =====
  { id: "piano", name: "피아노", cat: "특수", sub: "특수운반", emoji: "🎹", extra: 100000 },
  {
    id: "grandpiano",
    name: "그랜드 피아노",
    cat: "특수",
    sub: "특수운반",
    emoji: "🎹",
    extra: 200000,
  },
  { id: "safe", name: "금고", cat: "특수", sub: "특수운반", emoji: "🔐", extra: 100000 },
  { id: "aquarium", name: "어항·수족관", cat: "특수", sub: "특수운반", emoji: "🐠", extra: 50000 },
  { id: "massagechair", name: "안마의자", cat: "특수", sub: "특수운반", emoji: "💆", extra: 50000 },
  { id: "treadmill", name: "러닝머신", cat: "특수", sub: "특수운반", emoji: "🏃", extra: 30000 },
  { id: "bike2", name: "실내자전거", cat: "특수", sub: "특수운반", emoji: "🚴" },
  { id: "art", name: "미술품·조각", cat: "특수", sub: "특수운반", emoji: "🗿", extra: 50000 },
  { id: "waste", name: "폐기물 처리", cat: "특수", sub: "특수운반", emoji: "🗑️" },

  // ===== 잔짐 =====
  { id: "box", name: "이삿짐 박스", cat: "잔짐", sub: "포장 단위", emoji: "📦" },
  { id: "clothbox", name: "옷박스", cat: "잔짐", sub: "포장 단위", emoji: "👕" },
  { id: "bigbox", name: "대박스", cat: "잔짐", sub: "포장 단위", emoji: "📦" },
  { id: "midbox", name: "중박스", cat: "잔짐", sub: "포장 단위", emoji: "🗃️" },
  { id: "bookbox", name: "도서 박스", cat: "잔짐", sub: "포장 단위", emoji: "📚" },
  { id: "kitchenbox", name: "주방 박스", cat: "잔짐", sub: "포장 단위", emoji: "🍽️" },
  { id: "smallbox", name: "잡화 박스", cat: "잔짐", sub: "포장 단위", emoji: "🧺" },
  { id: "basket", name: "바구니", cat: "잔짐", sub: "포장 단위", emoji: "🧺" },
  { id: "bag", name: "잡화 가방", cat: "잔짐", sub: "포장 단위", emoji: "👜" },
  { id: "blanketbag", name: "이불백", cat: "잔짐", sub: "포장 단위", emoji: "🛌" },
  { id: "vinyl", name: "비닐 포장", cat: "잔짐", sub: "포장 단위", emoji: "🛍️" },

  // ===== 새로 추가한 품목 =====
  { id: "cubeshelf", name: "큐브 선반", cat: "가구", sub: "수납", emoji: "🗄️" },
  { id: "cornershelf", name: "코너 선반", cat: "가구", sub: "수납", emoji: "🗄️" },
  { id: "magazinerack", name: "매거진 랙", cat: "가구", sub: "수납", emoji: "🗞️" },
  { id: "recordcabinet", name: "LP장", cat: "가구", sub: "수납", emoji: "💿" },
  { id: "bathcabinet", name: "욕실장", cat: "가구", sub: "수납", emoji: "🚿" },
  { id: "washbasin", name: "세면대", cat: "가구", sub: "수납", emoji: "🚰", extra: 20000 },
  { id: "kitchencart", name: "주방 카트", cat: "주방", sub: "주방 가구", emoji: "🛒" },
  { id: "rollingdrawer", name: "이동식 서랍", cat: "가구", sub: "수납", emoji: "🗃️" },
  { id: "storagebench", name: "수납 벤치", cat: "가구", sub: "거실", emoji: "🪑" },
  { id: "foldwardrobe", name: "접이식 옷장", cat: "가구", sub: "옷·수납", emoji: "🚪" },
  { id: "nestingtable", name: "네스팅 테이블", cat: "가구", sub: "테이블", emoji: "🪑" },
  { id: "bedtable", name: "베드 테이블", cat: "가구", sub: "테이블", emoji: "💻" },
  { id: "kneelchair", name: "무릎 의자", cat: "가구", sub: "의자", emoji: "🪑" },
  { id: "pianobench", name: "피아노 의자", cat: "가구", sub: "의자", emoji: "🎹" },
  { id: "roundstool", name: "원형 스툴", cat: "가구", sub: "의자", emoji: "🪑" },
  { id: "umbrellastand", name: "우산꽂이", cat: "생활용품", sub: "생활", emoji: "☂️" },
  { id: "plantstand", name: "화분 스탠드", cat: "생활용품", sub: "생활", emoji: "🪴" },
  { id: "electricblanket", name: "전기요", cat: "생활용품", sub: "침구", emoji: "🛌" },
  { id: "washerstand", name: "세탁기 받침대", cat: "가전", sub: "세탁가전", emoji: "🧺" },
  { id: "steamer", name: "스팀다리미", cat: "가전", sub: "생활가전", emoji: "♨️" },
  { id: "iron", name: "다리미", cat: "가전", sub: "생활가전", emoji: "👔" },
  { id: "towerfan", name: "타워 선풍기", cat: "가전", sub: "계절가전", emoji: "🌀" },
  { id: "ceilingfan", name: "실링팬", cat: "가전", sub: "계절가전", emoji: "🌀" },
  {
    id: "windowac",
    name: "창문형 에어컨",
    cat: "가전",
    sub: "계절가전",
    emoji: "❄️",
    extra: 20000,
  },
  {
    id: "portableac",
    name: "이동식 에어컨",
    cat: "가전",
    sub: "계절가전",
    emoji: "❄️",
    extra: 10000,
  },
  { id: "breadmaker", name: "제빵기", cat: "주방", sub: "주방가전", emoji: "🍞" },
  { id: "icemaker", name: "제빙기", cat: "주방", sub: "주방가전", emoji: "🧊" },
  { id: "juicer", name: "착즙기", cat: "주방", sub: "주방가전", emoji: "🥤" },
  { id: "handmixer", name: "핸드믹서", cat: "주방", sub: "주방가전", emoji: "🥄" },
  { id: "sandwichgrill", name: "샌드위치 그릴", cat: "주방", sub: "주방가전", emoji: "🥪" },
  { id: "highchair", name: "아기 식탁의자", cat: "생활용품", sub: "유아", emoji: "🍼" },
  { id: "changingtable", name: "기저귀 교환대", cat: "생활용품", sub: "유아", emoji: "🍼" },
  { id: "playpen", name: "놀이울", cat: "생활용품", sub: "유아", emoji: "🧸" },
  { id: "safetygate", name: "안전문", cat: "생활용품", sub: "유아", emoji: "🚧" },
  { id: "toybox", name: "장난감 정리함", cat: "생활용품", sub: "유아", emoji: "🧸" },
  { id: "kidsslide", name: "미끄럼틀", cat: "생활용품", sub: "유아", emoji: "🛝" },
  { id: "doghouse", name: "개집", cat: "생활용품", sub: "반려동물", emoji: "🐶" },
  { id: "petstroller", name: "펫 유모차", cat: "생활용품", sub: "반려동물", emoji: "🐕" },
  { id: "birdcage", name: "새장", cat: "생활용품", sub: "반려동물", emoji: "🐦" },
  { id: "reptiletank", name: "파충류 사육장", cat: "생활용품", sub: "반려동물", emoji: "🦎" },
  { id: "bbqgrill", name: "바비큐 그릴", cat: "생활용품", sub: "레저", emoji: "🍖" },
  { id: "parasol", name: "파라솔", cat: "생활용품", sub: "레저", emoji: "⛱️" },
  { id: "campingtable", name: "캠핑 테이블", cat: "생활용품", sub: "레저", emoji: "🏕️" },
  { id: "bikestand", name: "자전거 거치대", cat: "생활용품", sub: "레저", emoji: "🚲" },
  { id: "surfboard", name: "서핑보드", cat: "생활용품", sub: "레저", emoji: "🏄" },
  { id: "kayak", name: "카약", cat: "특수", sub: "대형", emoji: "🛶", extra: 30000 },
  { id: "sleepingbag", name: "침낭", cat: "생활용품", sub: "레저", emoji: "🛌" },
  { id: "fishing", name: "낚시 장비", cat: "생활용품", sub: "레저", emoji: "🎣" },
  { id: "wheelchair", name: "휠체어", cat: "특수", sub: "의료", emoji: "♿" },
  { id: "hospitalbed", name: "환자용 침대", cat: "특수", sub: "의료", emoji: "🛏️", extra: 30000 },
  { id: "massagetable", name: "마사지 테이블", cat: "특수", sub: "의료", emoji: "💆" },
  { id: "turntable", name: "턴테이블", cat: "가전", sub: "영상·음향", emoji: "🎵" },
  { id: "guitar", name: "기타", cat: "특수", sub: "악기", emoji: "🎸" },
  { id: "cello", name: "첼로·바이올린", cat: "특수", sub: "악기", emoji: "🎻" },
  { id: "drumset", name: "드럼 세트", cat: "특수", sub: "악기", emoji: "🥁", extra: 30000 },
  { id: "karaoke", name: "노래방 기계", cat: "가전", sub: "영상·음향", emoji: "🎤" },
  { id: "camera", name: "카메라 장비", cat: "생활용품", sub: "취미", emoji: "📷" },
  { id: "telescope", name: "망원경", cat: "생활용품", sub: "취미", emoji: "🔭" },
  { id: "dressform", name: "마네킹", cat: "생활용품", sub: "취미", emoji: "👗" },
  { id: "easel", name: "이젤", cat: "생활용품", sub: "취미", emoji: "🎨" },
  { id: "potterywheel", name: "도예 물레", cat: "특수", sub: "취미", emoji: "🏺", extra: 20000 },
  { id: "yogamat", name: "요가 매트", cat: "생활용품", sub: "취미", emoji: "🧘" },
  { id: "rowing", name: "로잉머신", cat: "특수", sub: "운동", emoji: "🚣", extra: 20000 },
  { id: "boardgame", name: "보드게임", cat: "잔짐", sub: "취미", emoji: "🎲" },
  { id: "figurecase", name: "피규어 진열장", cat: "생활용품", sub: "취미", emoji: "🤖" },

  // ===== 신규 품목 (새 블루/화이트 3D 아이콘) =====
  {
    id: "sidefridge",
    name: "양문형냉장고",
    cat: "가전",
    sub: "대형가전",
    emoji: "🧊",
    extra: 30000,
  },
  {
    id: "frenchfridge",
    name: "프렌치도어 냉장고",
    cat: "가전",
    sub: "대형가전",
    emoji: "🧊",
    extra: 30000,
  },
  {
    id: "bizfridge",
    name: "업소용 냉장고",
    cat: "가전",
    sub: "대형가전",
    emoji: "🧊",
    extra: 30000,
  },
  { id: "washtower", name: "워시타워", cat: "가전", sub: "세탁가전", emoji: "🌀", extra: 30000 },
  { id: "electricrange", name: "전기레인지", cat: "주방", sub: "주방가전", emoji: "🔥" },
  { id: "ceilingac", name: "천장형 에어컨", cat: "가전", sub: "냉난방", emoji: "❄️", extra: 30000 },
  { id: "sofa1", name: "소파(1인)", cat: "가구", sub: "거실", emoji: "🛋️", extra: 10000 },
  { id: "sofa2", name: "소파(2인)", cat: "가구", sub: "거실", emoji: "🛋️", extra: 20000 },
  { id: "cornersofa", name: "코너소파", cat: "가구", sub: "거실", emoji: "🛋️", extra: 30000 },
  { id: "sofabed", name: "소파베드", cat: "가구", sub: "거실", emoji: "🛋️", extra: 20000 },
  {
    id: "marblecoffee",
    name: "대리석 소파테이블",
    cat: "가구",
    sub: "거실",
    emoji: "☕",
    extra: 10000,
  },
  { id: "tvwall", name: "벽면 수납장(TV)", cat: "가구", sub: "거실", emoji: "📺", extra: 20000 },
  { id: "glasscabinet", name: "유리 진열장", cat: "가구", sub: "거실", emoji: "🏺", extra: 10000 },
  { id: "sideboard", name: "사이드보드", cat: "가구", sub: "거실", emoji: "🗄️", extra: 10000 },
  { id: "grandclock", name: "괘종시계", cat: "가구", sub: "거실", emoji: "🕰️" },
  { id: "bedss", name: "침대(슈퍼싱글)", cat: "가구", sub: "침실", emoji: "🛏️", extra: 20000 },
  { id: "beddouble", name: "침대(더블)", cat: "가구", sub: "침실", emoji: "🛏️", extra: 20000 },
  { id: "bedking", name: "침대(킹)", cat: "가구", sub: "침실", emoji: "🛏️", extra: 30000 },
  { id: "loftbed", name: "벙커침대(책상형)", cat: "가구", sub: "침실", emoji: "🛏️", extra: 30000 },
  { id: "storagebed", name: "수납침대", cat: "가구", sub: "침실", emoji: "🛏️", extra: 30000 },
  { id: "canopybed", name: "캐노피침대", cat: "가구", sub: "침실", emoji: "🛏️", extra: 30000 },
  { id: "wardrobe4", name: "옷장(4도어)", cat: "가구", sub: "침실", emoji: "🚪", extra: 30000 },
  {
    id: "slidewardrobe",
    name: "슬라이딩 옷장",
    cat: "가구",
    sub: "침실",
    emoji: "🚪",
    extra: 30000,
  },
  { id: "chestdrawer", name: "서랍장(높은)", cat: "가구", sub: "침실", emoji: "🗄️", extra: 10000 },
  { id: "table8", name: "식탁(8인)", cat: "가구", sub: "주방·식당", emoji: "🍽️", extra: 30000 },
  { id: "roundtable", name: "원형 식탁", cat: "가구", sub: "주방·식당", emoji: "🍽️", extra: 10000 },
  {
    id: "extendtable",
    name: "확장형 식탁",
    cat: "가구",
    sub: "주방·식당",
    emoji: "🍽️",
    extra: 20000,
  },
  {
    id: "kitchenisland",
    name: "주방 아일랜드",
    cat: "가구",
    sub: "주방·식당",
    emoji: "🍽️",
    extra: 30000,
  },
  { id: "pantry", name: "팬트리장", cat: "주방", sub: "주방살림", emoji: "🗄️", extra: 20000 },
  {
    id: "kitchensideboard",
    name: "주방 사이드보드",
    cat: "주방",
    sub: "주방살림",
    emoji: "🗄️",
    extra: 10000,
  },
  { id: "worktable", name: "스텐 작업대", cat: "주방", sub: "주방살림", emoji: "🍽️", extra: 10000 },
  { id: "cafetable", name: "카페 테이블", cat: "가구", sub: "주방·식당", emoji: "🪑" },
  { id: "homebar", name: "홈바", cat: "가구", sub: "거실", emoji: "🍷", extra: 20000 },
  {
    id: "microwavestand",
    name: "전자레인지장",
    cat: "주방",
    sub: "주방살림",
    emoji: "🗄️",
    extra: 10000,
  },

  // ===== 신규 품목 2차 (전자·오피스·헬스/게임·소형가전·수납/생활·업소용) =====
  { id: "curvedtv", name: "커브드 TV", cat: "가전", sub: "영상·음향", emoji: "📺" },
  { id: "projectiontv", name: "프로젝션 TV", cat: "가전", sub: "영상·음향", emoji: "📺" },
  { id: "subwoofer", name: "서브우퍼", cat: "가전", sub: "영상·음향", emoji: "🔊" },
  { id: "audioset", name: "오디오 세트", cat: "가전", sub: "영상·음향", emoji: "🔊" },
  { id: "organ", name: "전자오르간", cat: "가전", sub: "영상·음향", emoji: "🎹" },
  { id: "arcade", name: "오락실 게임기", cat: "가전", sub: "영상·음향", emoji: "🕹️" },
  { id: "execdesk", name: "임원 책상", cat: "가구", sub: "서재·사무", emoji: "🪑", extra: 20000 },
  { id: "ldesk", name: "L자 책상", cat: "가구", sub: "서재·사무", emoji: "🪑", extra: 20000 },
  {
    id: "workstation",
    name: "2인 워크스테이션",
    cat: "가구",
    sub: "서재·사무",
    emoji: "🪑",
    extra: 30000,
  },
  {
    id: "conferencetable",
    name: "회의 탁자",
    cat: "가구",
    sub: "서재·사무",
    emoji: "🪑",
    extra: 30000,
  },
  { id: "standdesk", name: "높이조절 책상", cat: "가구", sub: "서재·사무", emoji: "🪑" },
  {
    id: "reception",
    name: "리셉션 데스크",
    cat: "가구",
    sub: "서재·사무",
    emoji: "🪑",
    extra: 20000,
  },
  { id: "filecabinet", name: "파일 캐비닛", cat: "가구", sub: "서재·사무", emoji: "🗄️" },
  {
    id: "doccabinet",
    name: "서류 수납장",
    cat: "가구",
    sub: "서재·사무",
    emoji: "🗄️",
    extra: 10000,
  },
  { id: "serverrack", name: "서버랙", cat: "가전", sub: "사무·기타", emoji: "🖥️", extra: 20000 },
  { id: "draftingtable", name: "제도판", cat: "가구", sub: "서재·사무", emoji: "📐" },
  { id: "whiteboard", name: "화이트보드", cat: "가구", sub: "서재·사무", emoji: "📋" },
  {
    id: "meetingtable",
    name: "회의 테이블(소)",
    cat: "가구",
    sub: "서재·사무",
    emoji: "🪑",
    extra: 10000,
  },
  {
    id: "officehutch",
    name: "사무 데스크(상부장)",
    cat: "가구",
    sub: "서재·사무",
    emoji: "🪑",
    extra: 10000,
  },
  { id: "podium", name: "연단", cat: "가구", sub: "서재·사무", emoji: "🎤" },
  { id: "servicecart", name: "서비스 카트", cat: "가구", sub: "수납", emoji: "🛒" },
  { id: "elliptical", name: "일립티컬", cat: "특수", sub: "운동", emoji: "🏃", extra: 20000 },
  { id: "spinbike", name: "스피닝 바이크", cat: "특수", sub: "운동", emoji: "🚴", extra: 10000 },
  { id: "squatrack", name: "스쿼트랙", cat: "특수", sub: "운동", emoji: "🏋️", extra: 20000 },
  { id: "benchpress", name: "벤치프레스", cat: "특수", sub: "운동", emoji: "🏋️", extra: 20000 },
  { id: "dumbbell", name: "덤벨 세트", cat: "특수", sub: "운동", emoji: "🏋️" },
  { id: "inversion", name: "거꾸리(인버전)", cat: "특수", sub: "운동", emoji: "🤸" },
  { id: "pilates", name: "필라테스 리포머", cat: "특수", sub: "운동", emoji: "🧘", extra: 20000 },
  { id: "massagebed", name: "안마베드", cat: "특수", sub: "운동", emoji: "💆", extra: 20000 },
  { id: "sauna", name: "사우나", cat: "특수", sub: "특수운반", emoji: "🧖", extra: 30000 },
  { id: "airhockey", name: "에어하키", cat: "특수", sub: "취미", emoji: "🏒", extra: 20000 },
  { id: "foosball", name: "풋볼 테이블", cat: "특수", sub: "취미", emoji: "⚽", extra: 10000 },
  { id: "wetvac", name: "건습식 청소기", cat: "가전", sub: "사무·기타", emoji: "🧹" },
  { id: "oilheater", name: "오일히터", cat: "가전", sub: "냉난방", emoji: "🔥" },
  { id: "steamcleaner", name: "스팀청소기", cat: "가전", sub: "사무·기타", emoji: "🧹" },
  { id: "disposer", name: "음식물처리기", cat: "주방", sub: "주방가전", emoji: "🗑️" },
  { id: "standmixer", name: "스탠드 믹서", cat: "주방", sub: "주방가전", emoji: "🥣" },
  { id: "bigcabinet", name: "대형 수납장", cat: "가구", sub: "수납", emoji: "🗄️", extra: 20000 },
  { id: "cabinet2", name: "수납장(2문)", cat: "가구", sub: "수납", emoji: "🗄️", extra: 10000 },
  {
    id: "outdoorcabinet",
    name: "야외 수납장",
    cat: "가구",
    sub: "수납",
    emoji: "🗄️",
    extra: 10000,
  },
  { id: "anglerack", name: "앵글 선반", cat: "가구", sub: "수납", emoji: "🗄️", extra: 10000 },
  { id: "toolcart", name: "공구 카트", cat: "가구", sub: "수납", emoji: "🧰" },
  { id: "shoeopenrack", name: "신발 정리대", cat: "가구", sub: "수납", emoji: "👟" },
  { id: "entrybench", name: "현관 벤치", cat: "가구", sub: "수납", emoji: "🪑" },
  { id: "mirrorcabinet", name: "거울 수납장", cat: "가구", sub: "침실", emoji: "🪞" },
  { id: "foldscreen", name: "가리개(병풍)", cat: "가구", sub: "거실", emoji: "🎐" },
  {
    id: "laundrycabinet",
    name: "세탁실 수납장",
    cat: "생활용품",
    sub: "생활",
    emoji: "🧺",
    extra: 10000,
  },
  { id: "bathvanity", name: "세면대장", cat: "생활용품", sub: "생활", emoji: "🚰", extra: 10000 },
  {
    id: "showcasefridge",
    name: "쇼케이스 냉장고",
    cat: "가전",
    sub: "대형가전",
    emoji: "🧊",
    extra: 30000,
  },
  {
    id: "chestfreezer",
    name: "뚜껑형 냉동고",
    cat: "가전",
    sub: "대형가전",
    emoji: "🧊",
    extra: 20000,
  },
  {
    id: "beveragefridge",
    name: "음료 냉장고",
    cat: "가전",
    sub: "대형가전",
    emoji: "🥤",
    extra: 20000,
  },
  {
    id: "bizdishwasher",
    name: "업소용 식기세척기",
    cat: "주방",
    sub: "주방가전",
    emoji: "🍽️",
    extra: 20000,
  },
  {
    id: "convectionoven",
    name: "컨벡션 오븐",
    cat: "주방",
    sub: "주방가전",
    emoji: "🔥",
    extra: 20000,
  },
  { id: "deckoven", name: "제빵 오븐", cat: "주방", sub: "주방가전", emoji: "🥖", extra: 20000 },
  {
    id: "bizgasrange",
    name: "업소용 가스레인지",
    cat: "주방",
    sub: "주방가전",
    emoji: "🔥",
    extra: 20000,
  },
  { id: "rangehood", name: "렌지후드", cat: "주방", sub: "주방가전", emoji: "💨" },
  { id: "vending", name: "자판기", cat: "특수", sub: "특수운반", emoji: "🥤", extra: 30000 },
  { id: "waterdispenser", name: "냉온수기", cat: "주방", sub: "주방가전", emoji: "🚰" },
  {
    id: "bizwasher",
    name: "업소용 세탁기",
    cat: "가전",
    sub: "세탁가전",
    emoji: "🌀",
    extra: 20000,
  },
  {
    id: "bizdryer",
    name: "업소용 건조기",
    cat: "가전",
    sub: "세탁가전",
    emoji: "♨️",
    extra: 20000,
  },
  { id: "medbed", name: "진료용 베드", cat: "특수", sub: "특수운반", emoji: "🛏️", extra: 10000 },
  { id: "salonchair", name: "미용 의자", cat: "특수", sub: "특수운반", emoji: "💇" },
  {
    id: "shampoochair",
    name: "샴푸 의자",
    cat: "특수",
    sub: "특수운반",
    emoji: "💇",
    extra: 10000,
  },
  {
    id: "antiquecabinet",
    name: "앤틱 장식장",
    cat: "가구",
    sub: "거실",
    emoji: "🏺",
    extra: 20000,
  },
  { id: "pooltable", name: "당구대", cat: "특수", sub: "취미", emoji: "🎱", extra: 30000 },
  { id: "pingpong", name: "탁구대", cat: "특수", sub: "취미", emoji: "🏓", extra: 20000 },
  {
    id: "bathvanity2",
    name: "세면대장(더블)",
    cat: "생활용품",
    sub: "생활",
    emoji: "🚰",
    extra: 10000,
  },
  { id: "bathtub", name: "욕조", cat: "생활용품", sub: "생활", emoji: "🛁", extra: 10000 },
  // ===== 가정용 대형 가전·가구 100종 (실제 3D 아이콘) =====
  ...FEATURED_HOUSEHOLD_100.map((item) => ({
    id: item.id,
    name: item.name,
    cat: item.cat,
    sub: item.sub,
    emoji: item.cat === "가전" ? "🔌" : "🪑",
  })),
];

// ============ 트럭 적재량 ============
/**
 * 품목 1개가 차지하는 부피 (루베 = m³).
 *
 * 현장에서 쓰는 어림값입니다. 회사마다 기준이 다르면 이 숫자만 고치면
  * 4단계 품목 적재량 게이지가 통째로 따라 움직입니다.
 */
export const ITEM_VOLUME: Record<string, number> = {
  ...Object.fromEntries(FEATURED_HOUSEHOLD_100.map((item) => [item.id, item.vol])),
  // 가전
  fridge: 1.0,
  kimchi: 0.8,
  minifridge: 0.3,
  freezer: 0.6,
  winecellar: 0.5,
  washer: 0.6,
  drumwasher: 0.7,
  dryer: 0.6,
  styler: 0.5,
  tv: 0.3,
  bigtv: 0.6,
  walltv: 0.25,
  projector: 0.1,
  speaker: 0.25,
  console: 0.08,
  aircon: 0.5,
  wallaircon: 0.3,
  airpurifier: 0.2,
  dehumid: 0.2,
  humid: 0.1,
  fan: 0.15,
  heater: 0.15,
  electricmat: 0.08,
  pc: 0.2,
  printer: 0.1,
  vacuum: 0.1,
  robotvac: 0.08,
  bidet: 0.08,
  sewing: 0.3,
  digitalpiano: 0.5,
  // 주방
  microwave: 0.12,
  oven: 0.15,
  airfryer: 0.06,
  gasrange: 0.1,
  induction: 0.05,
  dishwasher: 0.4,
  waterpurifier: 0.2,
  riceCooker: 0.05,
  coffee: 0.08,
  blender: 0.04,
  toaster: 0.03,
  kettle: 0.03,
  dishrack: 0.1,
  dishcabinet: 0.8,
  kitchencabinet: 0.7,
  potset: 0.15,
  ricebin: 0.1,
  kimchipot: 0.12,
  // 가구
  bed: 1.2,
  bedq: 1.8,
  bunkbed: 2.5,
  babybed: 0.6,
  mattress: 0.8,
  wardrobe: 2.0,
  builtin: 2.0,
  hanger: 0.3,
  vanity: 0.5,
  drawer: 0.6,
  nightstand: 0.2,
  sofa: 1.6,
  sofabig: 2.2,
  recliner: 1.0,
  floorsofa: 0.8,
  tvstand: 0.7,
  teatable: 0.4,
  displaycase: 0.9,
  shoerack: 0.5,
  table: 0.8,
  table6: 1.2,
  marbletable: 1.2,
  island: 1.0,
  chair: 0.2,
  desk: 0.6,
  officedesk: 0.8,
  officechair: 0.3,
  shelf: 0.7,
  wallshelf: 0.2,
  partition: 0.3,
  foldtable: 0.2,
  // 생활용품
  drying: 0.15,
  toolbox: 0.08,
  cleaning: 0.1,
  ladder2: 0.2,
  standlight: 0.15,
  mirror: 0.2,
  frame: 0.1,
  curtain: 0.05,
  carpet: 0.15,
  blanket: 0.12,
  storagebin: 0.12,
  luggage: 0.15,
  plant: 0.1,
  bigplant: 0.4,
  bicycle: 0.5,
  kickboard: 0.15,
  golf: 0.2,
  camping: 0.3,
  ski: 0.15,
  fitness: 0.3,
  stroller: 0.3,
  babyitems: 0.2,
  petcage: 0.2,
  cattower: 0.35,
  // 특수
  piano: 1.5,
  grandpiano: 3.0,
  safe: 0.4,
  aquarium: 0.8,
  massagechair: 1.5,
  treadmill: 1.2,
  bike2: 0.6,
  art: 0.3,
  waste: 0.5,
  // 잔짐
  box: 0.1,
  clothbox: 0.15,
  bigbox: 0.12,
  midbox: 0.08,
  bookbox: 0.06,
  kitchenbox: 0.08,
  smallbox: 0.06,
  basket: 0.06,
  bag: 0.05,
  blanketbag: 0.14,
  vinyl: 0.05,
};

/** 목록에 없는 품목(직접 추가·AI 인식)은 분류만 보고 어림잡습니다 */
const VOLUME_BY_CAT: Record<string, number> = {
  가전: 0.4,
  주방: 0.15,
  가구: 0.8,
  생활용품: 0.15,
  특수: 1.0,
  잔짐: 0.1,
};
const DEFAULT_VOLUME = 0.3;

/**
 * 차량 한 대가 싣는 부피 (루베).
 * 적재함 실치수에서 쌓는 높이를 고려한 실적재 기준입니다.
 *   1톤 탑차 약 2.8 × 1.6 × 1.8 m,  5톤 약 6.2 × 2.1 × 2.2 m
 */
export const TRUCK_CAPACITY = { truck1t: 8, truck5t: 28 } as const;

/** 품목 1개의 부피 */
export function volumeOf(id: string, cat?: string): number {
  return ITEM_VOLUME[id] ?? _vol1000.get(id) ?? VOLUME_BY_CAT[cat ?? ""] ?? DEFAULT_VOLUME;
}

// ── 1,000개 품목 마스터 통합 ────────────────────────────────────
// 기존 ITEM_CATALOG(이미지·가격·AI id 보존)에 20카테고리 품목을 더합니다.
// 같은 한글명은 기존 것을 우선(실물 아이콘·요금 유지), 나머지 신규만 추가 → 이름 중복 없음.

/** 기존 품목의 소분류(sub) → 20카테고리 */
const SUB_TO_CAT20: Record<string, string> = {
  대형가전: "대형가전",
  세탁가전: "대형가전",
  대형: "대형가전",
  주방가전: "주방가전",
  생활가전: "생활가전",
  의료: "생활가전",
  "사무·기타": "생활가전",
  냉난방: "계절가전",
  계절가전: "계절가전",
  "영상·음향": "영상·음향기기",
  악기: "영상·음향기기",
  "서재·사무": "사무가구",
  의자: "사무가구",
  거실: "거실가구",
  테이블: "거실가구",
  침실: "침실가구",
  침구: "침실가구",
  "주방·식당": "주방가구",
  "주방 가구": "주방가구",
  주방살림: "주방용품",
  수납: "수납가구",
  "옷·수납": "수납가구",
  유아: "아동가구",
  "유아·반려": "아동가구",
  반려동물: "반려동물용품",
  "취미·레저": "운동·레저용품",
  레저: "운동·레저용품",
  취미: "운동·레저용품",
  운동: "운동·레저용품",
  생활: "생활용품",
  특수운반: "기타 이삿짐 및 폐기물",
  "포장 단위": "기타 이삿짐 및 폐기물",
};
/** 대분류(cat) → 20카테고리 (sub 로 못 정할 때) */
const CAT_TO_CAT20: Record<string, string> = {
  가전: "생활가전",
  주방: "주방용품",
  가구: "거실가구",
  생활용품: "생활용품",
  특수: "기타 이삿짐 및 폐기물",
  잔짐: "기타 이삿짐 및 폐기물",
};
/** 임의의 대분류/소분류를 20카테고리 하나로 */
export function cat20For(cat?: string, sub?: string): string {
  return (sub && SUB_TO_CAT20[sub]) || (cat && CAT_TO_CAT20[cat]) || "기타 이삿짐 및 폐기물";
}

/** 품목 선택 화면 상단 5개 대분류 탭 */
export const CATS5 = ["가구", "가전", "주방", "생활용품", "운동·레저용품", "기타"] as const;

/** 임의의 대분류/소분류를 상단 카테고리 탭 하나로 묶습니다 */
export function cat5For(cat?: string, sub?: string): string {
  const s = sub ?? "";
  // 운동·레저·취미는 대분류와 상관없이 「운동·레저용품」으로
  if (["운동", "취미", "취미·레저", "레저"].includes(s)) return "운동·레저용품";
  // 주방 관련(주방가전·주방살림·식탁·주방가구)은 모두 「주방」 탭으로 모읍니다
  if (cat === "주방") return "주방";
  if (s === "주방·식당" || s === "주방 가구") return "주방";
  if (cat === "가전") return "가전";
  if (cat === "가구") return "가구";
  if (cat === "생활용품") return "생활용품";
  return "기타"; // 특수·잔짐 등
}

/** 품목 이름에 따라 어느 공간에 두는 것이 자연스러운지 고릅니다 */
const ROOM_HINT: [RegExp, string][] = [
  [
    /냉장고|김치|냉동고|와인|전자레인지|오븐|에어프라이|가스레인지|인덕션|식기|정수기|밥솥|커피|믹서|토스터|전기포트|그릇|주방|냄비|쌀통|식탁|아일랜드/,
    "부엌",
  ],
  [/세탁기|건조기|스타일러|빨래|청소도구|공구|사다리|화분|장독/, "베란다"],
  [/침대|매트리스|장롱|붙박이|행거|화장대|서랍장|협탁|이불/, "안방"],
  [/책상|책장|의자|컴퓨터|모니터|프린터|파티션|피아노|아기|유모차|2층/, "작은방"],
  [
    /소파|리클라이너|좌식|TV|티비|거실장|티테이블|장식장|진열장|카펫|러그|커튼|블라인드|안마의자|러닝머신|실내자전거|어항|수족관|스피커|오디오|프로젝터|에어컨|공기청정기|제습기|가습기|스탠드 조명/,
    "거실",
  ],
  [/신발장|우산|전신거울/, "입구방"],
];

/**
 * 품목을 자동으로 배정할 공간 이름을 돌려줍니다.
 * 어울리는 공간을 못 찾으면 undefined — 이때는 부르는 쪽에서 고른 공간을 씁니다.
 */
export function suggestRoomName(itemName: string, rooms: string[]): string | undefined {
  if (rooms.length === 0) return undefined;
  for (const [re, room] of ROOM_HINT) {
    if (re.test(itemName) && rooms.includes(room)) return room;
  }
  return undefined;
}

export interface BrowseItem {
  id: string;
  name: string;
  cat20: string;
  /** 5개 대분류 탭 */
  cat5: string;
  /** 그룹 소제목 */
  sub: string;
  emoji: string;
  extra?: number;
  /** 이름 수정 전 원래 이름 (규격·분류는 원래 이름 기준) */
  baseName?: string;
}

/**
 * 기본 가정집 선택 화면에서는 겹치는 변형과 업소·사무·시설 전용 품목을 감춥니다.
 * ITEM_CATALOG에는 계속 남겨 두므로 기존 견적의 이름·부피·아이콘은 보존됩니다.
 */
const HIDDEN_FROM_HOUSEHOLD_BROWSE = new Set([
  // 기존 대표 품목과 용도·그림이 겹치는 신규 변형
  "clothing-care-machine-01",
  "builtin-dishwasher-01",
  "electric-oven-01",
  "gas-oven-range-01",
  "electric-adjustable-bed-01",
  "system-air-conditioner-01",
  "ice-maker-01",
  "large-kimchi-refrigerator-01",
  "large-water-purifier-01",
  "tv-85-inch-01",
  "kimchi-stand-refrigerator-01",
  "ceragem-01",
  "sofa-01",
  "three-seat-sofa-01",
  "living-room-table-01",
  "sofa-side-table-01",
  "tv-stand-01",
  "living-room-cabinet-01",
  "display-cabinet-01",
  "showcase-cabinet-01",
  "carpet-01",
  "rug-01",
  "living-massage-chair-01",
  "single-recliner-01",
  "storage-bench-01",
  "bed-01",
  "single-bed-01",
  "super-single-bed-01",
  "double-bed-01",
  "queen-bed-01",
  "king-bed-01",
  "bedside-table-01",
  "dining-table-01",
  "four-seat-dining-table-01",
  "dining-chair-01",
  "island-storage-01",
  "dish-rack-shelf-01",
  "rice-storage-cabinet-01",
  // 일반 가정 이사 목록에서 불필요한 사무·업소·시설 전용 품목
  "officechair",
  "partition",
  "execdesk",
  "ldesk",
  "filecabinet",
  "serverrack",
  "draftingtable",
  "whiteboard",
  "podium",
  "servicecart",
  "worktable",
  "cafetable",
  "arcade",
  "wetvac",
  "toolcart",
  "deckoven",
  "vending",
  "watercooler",
  "medbed",
  "salonchair",
  "pooltable",
  "pingpong",
  "hospitalbed",
  "massagetable",
  "potterywheel",
  "sauna",
  "commercial-refrigerator-01",
  "commercial-freezer-01",
  "showcase-refrigerator-01",
  // 지나치게 유사하거나 가정 이사에서 거의 선택하지 않는 소품
  "hot-water-mat-boiler-01",
  "water-softener-01",
  "fireplace-heater-01",
  "audio-cabinet-01",
  "magazine-rack-01",
  "bar-stool-01",
  "fridge-base-stand-01",
  "kitchen-storage-bench-01",
  "wine-rack-01",
]);

/**
 * 품목 선택 화면 목록.
 * 실제 3D 그림이 있는 품목(ITEM_CATALOG)만 보여 줍니다.
 * 1,000개 자동 목록(ITEMS_1000)은 그림 파일이 없어 기본 박스로만 표시되므로
 * 선택 목록에서 제외합니다. (이름·부피 조회는 아래에서 그대로 유지 →
 * 예전에 저장된 견적/고객 데이터는 그대로 해석됩니다)
 */
export const BROWSE_ITEMS: BrowseItem[] = ITEM_CATALOG.filter(
  (i) => !HIDDEN_FROM_HOUSEHOLD_BROWSE.has(i.id),
).map((i) => ({
  id: i.id,
  name: i.name,
  cat20: cat20For(i.cat, i.sub),
  cat5: cat5For(i.cat, i.sub),
  sub: i.sub ?? i.cat,
  emoji: i.emoji,
  extra: i.extra,
}));

export { CATS20 };

// 이름·부피 조회 — 견적서·고객정보·직원공유가 신규 품목도 동일하게 해석하도록.
const _nameById = new Map<string, string>();
for (const i of ITEM_CATALOG) _nameById.set(i.id, i.name);
for (const i of ITEMS_1000) if (!_nameById.has(i.id)) _nameById.set(i.id, i.name);
// 고객 사전정보 링크 전용 품목(1인용 소파, TV 인치별 등)도 견적 화면에서 이름·부피를 알 수 있게 합니다.
for (const i of INTAKE_EXTRA_ITEMS) if (!_nameById.has(i.id)) _nameById.set(i.id, i.name);
const _vol1000 = new Map<string, number>([
  ...ITEMS_1000.map((i) => [i.id, i.vol] as [string, number]),
  ...INTAKE_EXTRA_ITEMS.map((i) => [i.id, i.vol ?? 0.3] as [string, number]),
]);

/** id 로 한글 품목명을 찾습니다(기존 + 1,000). 없으면 undefined. */
export function itemNameById(id: string): string | undefined {
  return _nameById.get(id);
}

/** 필요한 차량 조합을 가장 적은 대수로 계산 */
export function suggestTrucks(volume: number): { truck1t: number; truck5t: number } {
  if (volume <= 0) return { truck1t: 0, truck5t: 0 };
  let truck5t = Math.floor(volume / TRUCK_CAPACITY.truck5t);
  const rest = volume - truck5t * TRUCK_CAPACITY.truck5t;
  let truck1t = Math.ceil(rest / TRUCK_CAPACITY.truck1t);
  // 1톤 여러 대를 부르느니 5톤 한 대가 낫습니다
  // (1톤들이 5톤 한 대의 3/4 이상을 채우면 5톤으로 올립니다)
  if (truck1t * TRUCK_CAPACITY.truck1t >= TRUCK_CAPACITY.truck5t * 0.75) {
    truck5t += 1;
    truck1t = 0;
  }
  return { truck1t, truck5t };
}

// ============ 자주 담는 품목 ============
/** 이력이 없을 때 처음 보여 줄 기본 목록 */
const DEFAULT_FREQUENT = ["fridge", "washer", "bed", "wardrobe", "sofa", "tv", "table", "midbox"];

/**
 * 지금까지 쓴 견적에서 자주 담은 품목을 뽑습니다.
 *
 * "몇 개를 담았나"가 아니라 "몇 건의 견적에 나왔나"로 셉니다.
 * 박스를 20개 담은 견적 한 건 때문에 박스가 1등이 되는 걸 막기 위해서입니다.
 */
export function frequentItemIds(estimates: Estimate[], limit = 8): string[] {
  const count = new Map<string, number>();
  for (const e of estimates ?? []) {
    const seen = new Set<string>();
    for (const room of e.rooms ?? []) {
      for (const [id, qty] of Object.entries(room.items ?? {})) {
        if (qty > 0) seen.add(id);
      }
    }
    for (const id of seen) count.set(id, (count.get(id) ?? 0) + 1);
  }

  const ranked = [...count.entries()]
    // 딱 한 번 나온 품목은 "자주"가 아닙니다.
    // (피아노를 한 번 옮겼다고 자주 담는 품목에 올라오면 안 됩니다)
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id)
    // 지워졌거나 이 기기에 없는 직접추가 품목은 뺍니다
    .filter((id) => ITEM_CATALOG.some((i) => i.id === id));

  // 이력이 모자라면 기본 목록으로 채웁니다
  const out = [...ranked];
  for (const id of DEFAULT_FREQUENT) {
    if (out.length >= limit) break;
    if (!out.includes(id)) out.push(id);
  }
  return out.slice(0, limit);
}

export const DEFAULT_ROOMS = ["안방", "작은방", "입구방", "거실", "부엌", "베란다"];
/** 옵션 품목은 기본값 없이 사용자가 직접 추가합니다. */
export const DEFAULT_OPTIONS: OptionItem[] = [];
/** 견적서에 자주 쓰는 옵션 금액 (빠른 추가용, 금액은 수정 가능) */
export const OPTION_PRESETS: { name: string; price: number }[] = [
  { name: "에어컨 이전 설치", price: 150000 },
  { name: "에어컨 철거", price: 80000 },
  { name: "세탁기 설치", price: 30000 },
  { name: "입주 청소", price: 250000 },
  { name: "폐기물 처리", price: 100000 },
  { name: "장롱 분해·조립", price: 100000 },
  { name: "피아노 운반", price: 200000 },
  { name: "금고 운반", price: 150000 },
  { name: "포장 자재비", price: 50000 },
  { name: "주차/도로 사용료", price: 30000 },
];

/** 기본 품목 프리셋 없음 — 품목은 사장님이 직접 담습니다. */
export const PRESET_30PY: Record<string, RoomItems> = {};

// ============ Pricing ============
export interface Pricing {
  truck1t: number;
  truck5t: number;
  ladder: number;
  worker: number;
  kitchenStaff: number;
  baseKm: number;
  perKm: number;
  stairPerFloor: number;
}

export const DEFAULT_PRICING: Pricing = {
  truck1t: 250000,
  truck5t: 850000,
  ladder: 200000,
  worker: 150000,
  kitchenStaff: 150000,
  baseKm: 20,
  perKm: 2000,
  stairPerFloor: 30000,
};

const PRICING_KEY = "jimpick_pricing_v1";

/** 업체별 단가 (설정 화면에서 수정 가능) */
export function getPricing(): Pricing {
  if (typeof window === "undefined") return DEFAULT_PRICING;
  try {
    const raw = localStorage.getItem(PRICING_KEY);
    if (!raw) return DEFAULT_PRICING;
    return { ...DEFAULT_PRICING, ...(JSON.parse(raw) as Partial<Pricing>) };
  } catch {
    return DEFAULT_PRICING;
  }
}

export function savePricing(p: Pricing) {
  try {
    localStorage.setItem(PRICING_KEY, JSON.stringify(p));
  } catch {}
}

/** @deprecated getPricing() 사용 */
export const PRICING = DEFAULT_PRICING;

const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

/** totalOverride already includes VAT; apply only the change when editing VAT alone. */
export function applyVatPatch(draft: Estimate, patch: Partial<Estimate>): Estimate {
  const next = { ...draft, ...patch };
  if (patch.vatAmount !== undefined) {
    next.vatAmount = Math.max(0, Math.round(num(patch.vatAmount)));
    if (patch.totalOverride === undefined && draft.totalOverride != null) {
      next.totalOverride = Math.max(0, draft.totalOverride + next.vatAmount - Math.max(0, num(draft.vatAmount)));
    }
  }
  return next;
}

/** 옵션 비용은 만 원 단위로 올려서 계산합니다 (155,000 → 160,000). */
export const OPTION_PRICE_UNIT = 10000;
export function roundUpOptionPrice(v: unknown): number {
  const n = Math.max(0, num(v));
  return Math.ceil(n / OPTION_PRICE_UNIT) * OPTION_PRICE_UNIT;
}


/** 보관 일수 (시작일·종료일 기준). 종료일이 빠르면 -1 */
export function storageDays(start: string, end: string): number {
  if (!start || !end) return 0;
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  if (!Number.isFinite(s) || !Number.isFinite(e)) return 0;
  const d = Math.round((e - s) / 86400000);
  return d < 0 ? -1 : d;
}

/** 보관 서비스 사용 여부 */
export function usesStorage(e: Estimate): boolean {
  return e.moveType === "보관이사" || Boolean(e.storageEnabled);
}

export function storageFeeOf(e: Estimate): number {
  if (!usesStorage(e)) return 0;
  const days = storageDays(e.storageStart, e.storageEnd);
  if (days <= 0) return 0;
  return days * Math.max(0, num(e.storageDaily));
}

/**
 * 보관료 최종 정산 상태. 보관료 = 실제 보관 일수 × 하루 보관료 (일수 기준은 storageDays).
 * deferred 견적에서 종료일이 확정되기 전에는 fee=null (0원으로 보지 않음).
 */
export function storageSettlement(e: Estimate): { deferred: boolean; ready: boolean; days: number; fee: number | null } {
  const deferred = usesStorage(e) && e.storageDeferred === true;
  const days = storageDays(e.storageStart, e.storageEnd);
  const ready = deferred && e.storageEndConfirmed === true && Boolean(e.storageStart && e.storageEnd) && days >= 0;
  return { deferred, ready, days: Math.max(0, days), fee: !deferred ? storageFeeOf(e) : ready ? Math.max(0, days) * Math.max(0, num(e.storageDaily)) : null };
}

/** 총액에 실제로 들어가는 보관료 — 예전 견적은 기존 그대로, 정산형은 확정된 경우에만 한 번 */
export function includedStorageFee(e: Estimate): number {
  const st = storageSettlement(e);
  return st.fee ?? 0;
}

/** 5톤 차량 1대에 기본 포함되는 인원 */
export const BASE_WORKERS = 2;
export const BASE_KITCHEN = 1;

/** 중앙 견적 계산 서비스 — 모든 화면이 이 함수만 사용합니다. */
export function calcEstimate(
  e: Estimate,
  pricing: Pricing = getPricing(),
): { total: number; parts: { label: string; amount: number }[] } {
  // 출발지·도착지를 따로 고른 견적은 위치별 반영금액만 더합니다(별도 체크 위치는 0원).
  // 금액이 0원이어도 예전 공용 단가로 되돌아가지 않습니다.
  const usesSides = !!e.ladderFrom || !!e.ladderTo || !!e.extraOrigin?.ladder;
  const ladderCount = num(e.ladder) || (e.ladderFrom ? 1 : 0) + (e.ladderTo ? 1 : 0);
  const ladderFee = e.ladderSeparate
    ? 0
    : usesSides
      ? ladderIncludedAmount(e, "from") + ladderIncludedAmount(e, "to") + extraLadderIncluded(e)
      : num(e.ladderPrice) || ladderCount * pricing.ladder;

  /** 5톤은 기본 차량이라 1회만, 1톤은 고른 대수만큼 금액이 더해집니다 */
  const truck5Fee = num(e.truck5t) > 0 ? pricing.truck5t : 0;
  const truck1Count = Math.max(0, num(e.truck1t));
  const truck1Fee = truck1Count * pricing.truck1t;
  const truck35Count = Math.max(0, num(e.truck35t));
  const truck35Fee = truck35Count * Math.max(0, num(e.truck35Price));
  const extraKm = Math.max(0, num(e.distanceKm) - pricing.baseKm);
  const distanceFee = Math.round(extraKm * pricing.perKm);
  // 계단 추가비는 각 장소가 「계단」으로 선택된 경우에만, 그 장소의 층수로만 계산합니다.
  // 엘리베이터로 선택된 장소에는 계단 추가비를 매기지 않습니다.
  // (fromEnv/toEnv 가 없는 구 데이터는 과거 workEnv 가 "계단"일 때만 양쪽을 계단으로 봅니다.)
  // 사다리차를 쓰는 장소는 계단이 아닙니다(계단/엘리베이터/사다리차 중 하나만).
  const fromIsStair = !e.ladderFrom && (e.fromEnv ? e.fromEnv === "계단" : e.workEnv === "계단");
  const toIsStair = !e.ladderTo && (e.toEnv ? e.toEnv === "계단" : e.workEnv === "계단");
  const stairFloors =
    (fromIsStair ? Math.max(0, num(e.fromFloor) - 1) : 0) +
    (toIsStair ? Math.max(0, num(e.toFloor) - 1) : 0) +
    (e.extraOrigin?.env === '계단' && !e.extraOrigin.ladder ? Math.max(0, num(e.extraOrigin.floor) - 1) : 0);
  // 계단을 선택해도 추가 비용은 받지 않습니다(층수 정보는 작업 안내용으로만 보존).
  void stairFloors;
  const stairFee = 0;

  // 수작업 비용은 견적 합계·상세 내역에서 제외합니다.
  // (과거에 저장된 견적의 저장 금액은 그대로 보존되며, 여기서는 새 계산에만 반영하지 않습니다.)

  /**
   * 기본 운송료 — 사다리차는 여기에 넣지 않습니다.
   * 사다리 금액은 사장님이 직접 넣는 값이라, 운송료를 직접 입력해 두었더라도
   * 옵션·보관료처럼 항상 따로 더해져야 합니다.
   */
  const autoTransport = truck5Fee + truck1Fee + truck35Fee + distanceFee + stairFee;
  const overridden = e.transportOverride !== null && e.transportOverride !== undefined;
  const transport = overridden ? num(e.transportOverride) : autoTransport;

  /** 옵션 비용은 각 항목을 만 원 단위로 올려서 더합니다. */
  const optionFee = e.options
    .filter((o) => o.enabled && !o.separate)
    .reduce((s, o) => s + roundUpOptionPrice(o.price), 0);

  const storageFee = includedStorageFee(e);
  const extras = (e.extraCharges ?? []).reduce((s2, x) => s2 + num(x.amount), 0);

  /** 할인 금액은 합계에서 바로 빼 줍니다 (총액이 자동으로 줄어듭니다) */
  const discount = Math.max(0, num(e.discount));
  // 폐기 품목과 과거에 저장된 폐기물 처리비는 총 견적금액에서 제외합니다.
  const vatAmount = Math.max(0, Math.round(num(e.vatAmount)));
  const sum = transport + ladderFee + optionFee + storageFee + extras - discount + vatAmount;
  const raw =
    e.totalOverride === null || e.totalOverride === undefined ? sum : num(e.totalOverride);
  const total = Math.max(0, Math.round(Number.isFinite(raw) ? raw : 0));

  const parts = overridden
    ? [{ label: "기본 운송료 (직접 입력)", amount: transport }]
    : [
        { label: "기본 차량 비용 (5톤)", amount: truck5Fee },
        { label: `차 증차비용 (1톤 ${truck1Count}대)`, amount: truck1Fee },
        { label: `차 증차비용 (3.5톤 ${truck35Count}대)`, amount: truck35Fee },
        {
          label: `거리 추가비 (${pricing.baseKm}km 초과 ${extraKm.toFixed(1)}km)`,
          amount: distanceFee,
        },
      ].filter((p) => p.amount > 0);

  return {
    total,
    parts: [
      ...(parts.length > 0 ? parts : [{ label: "기본 운송료", amount: transport }]),
      // 사다리차는 운송료를 직접 입력해도 항상 따로 보여 줍니다
      ...(ladderFee > 0 ? [{ label: "사다리차 비용", amount: ladderFee }] : []),
      ...(optionFee > 0 ? [{ label: "옵션 비용", amount: optionFee }] : []),
      ...(e.vatAmount != null ? [{ label: "부가세 별도", amount: vatAmount }] : []),
      ...(storageFee > 0 ? [{ label: "보관료", amount: storageFee }] : []),
      ...(storageSettlement(e).deferred && !storageSettlement(e).ready ? [{ label: "보관료 별도 · 보관 종료 후 정산", amount: 0 }] : []),
      ...(e.extraCharges ?? []).map((x) => ({
        label: x.label || "추가 항목",
        amount: num(x.amount),
      })),
    ],
  };
}

// ============ Store ============
export function newEstimate(): Estimate {
  return {
    id: `est_${Date.now()}`,
    createdAt: Date.now(),
    status: "작성중",
    customerName: "",
    phone: "",
    moveType: "포장이사",
    moveDate: "",
    moveTime: "오전 09:00",
    fromAddress: "",
    fromDetail: "",
    toAddress: "",
    toDetail: "",
    fromX: null,
    fromY: null,
    toX: null,
    toY: null,
    distanceKm: 0,
    durationMin: 0,
    // 고르지 않은 값을 미리 정해 두지 않습니다 (엘리베이터로 잘못 표시되는 문제)
    workEnv: "엘리베이터",
    fromEnv: "엘리베이터",
    toEnv: "엘리베이터",
    fromFloor: 1,
    toFloor: 1,
    workers: 2,
    kitchenStaff: 1,
    truck1t: 0,
    truck35t: 0,
    truck5t: 0,

    ladder: 0,
    ladderFrom: false,
    ladderTo: false,
    ladderFromPrice: 0,
    ladderToPrice: 0,
    ladderPrice: 0,
    ladderSeparate: false,
    ladderFromSeparate: false,
    ladderToSeparate: false,
    extraCharges: [],
    memo: "",
    specialTerms: "",
    rooms: DEFAULT_ROOMS.map((n) => ({ id: `r_${n}`, name: n, items: {} as RoomItems })),
    sizeTab: "30~40평",

    customItems: [],
    hiddenItems: [],
    options: [...DEFAULT_OPTIONS],
    storageStart: "",
    storageEnd: "",
    storageDaily: 20000,
    storageEnabled: false,
    storageDeferred: true,
    storageEndConfirmed: false,

    transportOverride: null,
    totalOverride: null,
    total: 0,
  };
}

export type Screen =
  | "splash"
  | "login"
  | "home"
  | "step1"
  | "step2"
  | "step3"
  | "step4"
  | "step6"
  | "scan"
  | "plan"
  | "options"
  | "result"
  | "history"
  | "customers"
  | "requests"
  | "signup"
  | "forgot"
  | "subscription"
  | "settings"
  | "stats"
  | "adminAccounts"
  | "errorLogs"
  | "bankSms";

interface AppState {
  loggedIn: boolean;
  savedId: string;
  screen: Screen;
  draft: Estimate;
  estimates: Estimate[];
  currentRoomId: string;
   /** 4단계 품목 입력 직전에 자동 저장되는 스냅샷 */
  stepSnapshot?: Estimate | null;
  /** 견적 결과(Result) 화면에서 뒤로가기로 돌아갈 화면 (목록에서 열었을 때 기록) */
  resultFrom?: string;
  /**
   * 품목 목록에서 지운 품목 id (앱 전체 공통).
   * 견적별(draft.hiddenItems)과 달리 새 견적·새로고침에도 계속 유지됩니다.
   */
  catalogHidden: string[];
}

export interface CustomerFlow {
  /** 관리자가 추가한 고객용 카드 (짐픽 기본 품목 위에 더해집니다) */
  catalog: { id: string; name: string; cat: string; cat5: string; sub: string; group?: string; emoji: string; extra: number }[];
  /** 고객 화면에서 숨길 짐픽 기본 품목 ID */
  hidden?: string[];
  persist: (draft: Estimate) => Promise<void>;
}

interface Ctx extends AppState {
  aiScanEnabled: boolean;
  setAiScanEnabled: (enabled: boolean) => boolean;
  customerFlow?: CustomerFlow;
  authUser: { id: string; email?: string } | null;
  authChecking: boolean;
  retryAuthCheck: () => void;
  /** 작성 중인 견적 자동 임시저장 상태 */
  draftSaveState: DraftSaveState;
  /** 마지막으로 임시저장이 끝난 시각 */
  draftSavedAt: number | null;
  /** 현재 로그인 업체가 보유한 영구 생성 품목 */
  companyItems: CustomItem[];
  refreshCompanyItems: () => Promise<CustomItem[]>;

  setScreen: (s: Screen) => void;
  login: (id: string, remember: boolean) => void;
  logout: () => Promise<void>;
  updateDraft: (patch: Partial<Estimate>) => void;
  /**
   * 항상 「가장 최신 견적」을 기준으로 값을 바꿉니다.
   * 품목 여러 개를 잇달아 만들 때 앞서 만든 품목이 지워지지 않게 합니다.
   */
  patchDraft: (make: (current: Estimate) => Partial<Estimate>) => void;
  resetDraft: () => void;
  saveDraft: () => void;
  commitSavedSheet: (draft: Estimate) => void;
  /** 서버에서 받은 견적(고객 사전정보 초안)을 견적 내역에 넣거나 최신으로 바꿉니다 */
  upsertServerEstimates: (list: Estimate[]) => void;
  deleteEstimate: (id: string) => void;
  loadEstimate: (id: string) => void;
  /** 저장된 견적을 1단계부터 열어 입력 내용을 단계별로 확인하게 합니다 */
  loadEstimateToStep1: (id: string) => void;
  /** 그 견적번호의 고객 이름을 최신 이름으로 맞춥니다(작성 중 견적 + 저장된 견적 목록) */
  applyCustomerName: (estimateId: string, name: string) => void;
  /** 서버에서 불러온 견적서(이 기기에 없는 계약)를 상세 화면으로 바로 엽니다 */
  openEstimate: (e: Estimate) => void;
  /** 서버에서 불러온 견적서를 1단계부터 엽니다 */
  openEstimateToStep1: (e: Estimate) => void;
  /** 견적 결과 화면의 뒤로가기 목적지를 지정합니다 */
  setResultFrom: (s: string) => void;
  /** 품목을 목록에서 영구히(앱 전체) 숨깁니다 — 새 견적·새로고침에도 유지 */
  hideCatalogItem: (id: string) => void;
  setCurrentRoom: (id: string) => void;
   /** 품목 단계 진입 직전 스냅샷으로 즉시 복원 */
  restoreStepSnapshot: () => boolean;
  /**
   * 견적 완료 후 첫 화면으로. 작성 중이던 임시 화면 상태만 정리하고
   * 저장된 견적·고객정보는 그대로 둡니다. 기록을 쌓지 않고 바꿔치기(replace)하므로
   * 휴대폰 뒤로가기를 눌러도 완료된 견적 단계로 돌아가지 않습니다.
   */
  finishToHome: () => void;
}

const AppCtx = createContext<Ctx | null>(null);

/** Public intake uses the actual estimate screens without mounting company auth/storage. */
export function CustomerFlowProvider({ children, draft, updateDraft, setScreen, flow }: {
  children: ReactNode; draft: Estimate; updateDraft: Ctx["updateDraft"]; setScreen: Ctx["setScreen"]; flow: CustomerFlow;
}) {
  const value: Ctx = {
    aiScanEnabled: false, setAiScanEnabled: () => false,
    draft, updateDraft, setScreen, customerFlow: flow, loggedIn: false, savedId: "", screen: "step1",
    estimates: [], currentRoomId: "", catalogHidden: [], authUser: null, authChecking: false,
    draftSaveState: "idle", draftSavedAt: null, companyItems: draft.customItems,
    patchDraft: (make) => updateDraft(make(draft)), refreshCompanyItems: async () => draft.customItems,
    retryAuthCheck: () => {}, login: () => {}, logout: async () => {}, resetDraft: () => {}, saveDraft: () => {}, commitSavedSheet: () => {},
    upsertServerEstimates: () => {}, deleteEstimate: () => {}, loadEstimate: () => {}, loadEstimateToStep1: () => {}, applyCustomerName: () => {},
    openEstimate: () => {}, openEstimateToStep1: () => {}, setResultFrom: () => {}, hideCatalogItem: () => {}, setCurrentRoom: () => {},
    restoreStepSnapshot: () => false, finishToHome: () => {},
  };
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

const STORAGE_KEY = "jimpick_v8_state";
const OAUTH_CONSENT_KEY = "jimpick_pending_oauth_consent";
/**
 * 직접 만든 3D 품목만 따로 보관하는 칸.
 * 견적 전체 저장이 실패해도(저장 공간 부족 등) 만든 품목 그림은 남아 있게 합니다.
 * 화면을 아래로 당겨 새로고침해도 그대로 보입니다.
 */
async function savePendingOAuthConsent(userId: string): Promise<void> {
  try {
    const raw = localStorage.getItem(OAUTH_CONSENT_KEY);
    if (!raw) return;
    const pending = JSON.parse(raw) as {
      termsAccepted?: boolean;
      privacyAccepted?: boolean;
      marketingAccepted?: boolean;
      acceptedAt?: string;
      version?: string;
    };
    if (!pending.termsAccepted || !pending.privacyAccepted || !pending.acceptedAt) return;
    const { error } = await supabase
      .from("profiles")
      .update({
        terms_accepted_at: pending.acceptedAt,
        privacy_accepted_at: pending.acceptedAt,
        marketing_accepted: !!pending.marketingAccepted,
        marketing_accepted_at: pending.marketingAccepted ? pending.acceptedAt : null,
        consent_version: pending.version ?? "2026-09-13",
      })
      .eq("id", userId);
    if (!error) localStorage.removeItem(OAUTH_CONSENT_KEY);
  } catch {
    // OAuth 동의 기록이 실패하면 다음 인증 상태 확인 때 다시 시도합니다.
  }
}

export function JimpickProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<AppState>(() => ({
    loggedIn: false,
    savedId: "",
    screen: "splash" as Screen,
    draft: newEstimate(),
    estimates: [],
    currentRoomId: "",
    stepSnapshot: null,
    resultFrom: "",
    catalogHidden: [],
  }));

  const [hydrated, setHydrated] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);
  const [authRetry, setAuthRetry] = useState(0);
  const [authUserId, setAuthUserId] = useState("");
  const [authUser, setAuthUser] = useState<Ctx["authUser"]>(null);
  const [scanPreference, setScanPreference] = useState({ userId: "", enabled: DEFAULT_AI_SCAN_ENABLED });
  const aiScanEnabled = scanPreference.userId === authUserId && scanPreference.enabled;
  useEffect(() => {
    if (!authUserId) { setScanPreference({ userId: "", enabled: false }); return; }
    try { setScanPreference({ userId: authUserId, enabled: parseAiScanSetting(localStorage.getItem(aiScanSettingKey(authUserId))) }); }
    catch { setScanPreference({ userId: authUserId, enabled: false }); }
  }, [authUserId]);
  const companyCatalog = usePersistentItemCatalog(
    hydrated && state.loggedIn && authChecked,
    authUserId,
  );

  // 하이드레이션 이후에 저장된 상태를 불러옵니다 (SSR 불일치 방지).
  // 로그인 여부는 저장된 값을 믿지 않고 Supabase 세션으로만 판단합니다(아래 세션 효과).
  // 그래서 항상 loggedIn=false, 첫 화면=splash 로 시작하고, 세션이 확인되면 승격합니다.
  // (견적·고객·품목 등 나머지 데이터는 그대로 보존합니다.)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const s = JSON.parse(raw) as AppState;
        setState({
          ...s,
          catalogHidden: s.catalogHidden ?? [],
          loggedIn: false,
          screen: "splash",
        });
      }
    } catch {}
    setHydrated(true);
  }, []);


  // 로그인 상태의 유일한 근거 = Supabase Auth 세션.
  //  - 세션이 있으면 loggedIn=true (자동 로그인 유지, refresh token 자동 갱신).
  //  - 세션이 없거나 만료되면 loggedIn=false 로 내리고 로그인 화면으로 보냅니다.
  //  - 비밀번호 원문은 어디에도 저장하지 않습니다.
  useEffect(() => {
    if (!hydrated) return;
    let alive = true;
    let revision = 0;
    let validatedUserId = authUserId;
    let recovery: Promise<void> | undefined;
    const apply = (hasSession: boolean, userId?: string) => {
      let previousUserId = validatedUserId;
      try { previousUserId ||= localStorage.getItem("jimpick.state.owner") ?? ""; } catch { /* storage unavailable */ }
      const identityChanged = hasSession && !!previousUserId && previousUserId !== userId;
      if (hasSession && userId) {
        try { localStorage.setItem("jimpick.state.owner", userId); } catch { /* storage unavailable */ }
      }
      if (identityChanged) queryClient.clear();
      if (hasSession && userId) void savePendingOAuthConsent(userId);
      setAuthUserId(hasSession && userId ? userId : "");
      setState((s) => {
        if (hasSession) {
          if (identityChanged) {
            return { ...s, loggedIn: true, screen: "home", draft: newEstimate(), estimates: [], currentRoomId: "", stepSnapshot: null, resultFrom: "", catalogHidden: [] };
          }
          const entryScreens: Screen[] = ["splash", "login", "signup"];
          return { ...s, loggedIn: true, screen: entryScreens.includes(s.screen) ? "home" : s.screen };
        }
        const publicScreens: Screen[] = ["login", "signup", "forgot"];
        return {
          ...s,
          loggedIn: false,
          screen: publicScreens.includes(s.screen) ? s.screen : "login",
        };
      });
    };

    setAuthChecked(false);
    const recover = () => {
      if (recovery) return recovery;
      recovery = (async () => {
      const current = ++revision;
      try {
        const session = await recoverAuthSession(supabase.auth);
        if (!alive || current !== revision) return;
        setAuthUser(session?.user ?? null);
        apply(!!session, session?.user.id);
        validatedUserId = session?.user.id ?? "";
        setAuthChecked(true);
      } catch {
        // 통신 실패는 세션 삭제/로그인 강제 이동이 아닙니다. 로딩에서 재시도합니다.
      }
      })().finally(() => { recovery = undefined; });
      return recovery;
    };
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!alive) return;
      if (!isIdentityEvent(event)) return;
      if (event === "SIGNED_OUT") {
        ++revision;
        queryClient.clear();
        setAuthUser(null);
        apply(false);
        setAuthChecked(true);
      } else if (session) {
        // SDK 저장 잠금 해제 이후 검증하므로 콜백에서 인증 API를 await하지 않습니다.
        queueMicrotask(() => { if (alive) void recover(); });
      }
    });
    void recover();
    const resume = () => {
      if (document.visibilityState === "visible") void recover();
    };
    window.addEventListener("pageshow", resume);
    window.addEventListener("online", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
      window.removeEventListener("pageshow", resume);
      window.removeEventListener("online", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [authRetry, hydrated, queryClient]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // 저장 공간이 꽉 찬 경우: 무거운 화면 백업을 비우고 다시 저장해 봅니다
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, stepSnapshot: null }));
      } catch {}
    }
  }, [state, hydrated]);


  // 단계가 바뀔 때마다 "마지막으로 정상 작동한 상태"를 따로 백업합니다.
  // 화면 오류가 났을 때 이 백업으로 되돌릴 수 있습니다(저장된 견적 원본은 건드리지 않습니다).
  useEffect(() => {
    if (!hydrated) return;
    saveSafeSnapshot();
  }, [state.screen, hydrated]);


  // 휴대폰(갤럭시 등) 뒤로가기 버튼 처리.
  // 쌓아 둔 기록으로 돌아가고, 기록이 없으면 첫 화면으로 갑니다.
  // 작성 중인 고객·품목 정보는 그대로 두고 화면만 바꿉니다.
  useEffect(() => {
    if (!hydrated) return;
    const onPop = (e: PopStateEvent) => {
      const s = (e.state as { jpScreen?: Screen } | null)?.jpScreen;
      setState((prev) => {
        if (!prev.loggedIn) return prev;
        // 이전 버전의 방문기록에 삭제된 AI 화면이 남아 있어도 일반 견적 흐름으로 복구합니다.
        return { ...prev, screen: (s as string) === "ai" || (s === "scan" && !aiScanEnabled) ? "step6" : (s ?? "home") };
      });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [hydrated, aiScanEnabled]);

  /**
   * 작성 중인 견적 자동 임시저장.
   * 편집본만 따로 보관하고, 저장된 견적·고객 원본은 건드리지 않습니다.
   * 아직 아무것도 입력하지 않은 빈 견적은 보내지 않습니다.
   */
  const draftPayload = useMemo(() => {
    const d = state.draft;
    if (!d?.id) return "";
    const hasSomething =
      !!d.customerName ||
      !!d.phone ||
      !!d.moveDate ||
      !!d.fromAddress ||
      !!d.toAddress ||
      (d.rooms ?? []).some((r) => Object.values(r.items ?? {}).some((v) => Number(v) > 0));
    return hasSomething ? JSON.stringify(d) : "";
  }, [state.draft]);

  const autosave = useDraftAutosave(
    hydrated && state.loggedIn && authChecked,
    state.draft?.id ?? "",
    draftPayload,
  );

  // 새로고침·다시 로그인했을 때 서버에 남은 마지막 편집본을 되살립니다.
  // 이 기기에 더 새로운 값이 있으면 덮어쓰지 않습니다.
  const [recoveredFor, setRecoveredFor] = useState<string>("");
  useEffect(() => {
    const id = state.draft?.id ?? "";
    if (!hydrated || !state.loggedIn || !authChecked || !id || recoveredFor === id) return;
    setRecoveredFor(id);
    const requestedDraft = state.draft;
    void loadEstimateDraft({ data: { estimateId: id } })
      .then((r) => {
        if (!r.ok || !r.found || !r.payload) return;
        let localRev = 0;
        try {
          localRev = Number(localStorage.getItem("jimpick.draft.revision") || 0) || 0;
        } catch {
          /* 무시 */
        }
        if (Number(r.revision ?? 0) <= localRev) return;
        try {
          const server = JSON.parse(r.payload) as Estimate;
          if (server?.id !== id) return;
          setState((s) => {
            if (s.draft.id !== id || s.draft !== requestedDraft) return s;
            const merged = { ...s.draft, ...server } as Estimate;
            // 직접 만든 3D 품목은 서버 편집본으로 덮어쓰지 않고 합칩니다.
            // (업그레이드·게시 직후에도 새로 만든 품목 그림이 사라지지 않게)
            {
              const union = [...(s.draft.customItems || [])];
              const pos = new Map(union.map((c, i) => [c.id, i]));
              for (const c of server.customItems || []) {
                const i = pos.get(c.id);
                if (i === undefined) {
                  pos.set(c.id, union.length);
                  union.push(c);
                } else if (!union[i].icon && c.icon) {
                  union[i] = { ...union[i], ...c };
                }
              }
              merged.customItems = union;
            }
            // 앱 전체에서 지운 품목(catalogHidden)은 서버 편집본에서도 되살아나지
            // 않도록 방·품목 목록에서 걸러 냅니다. (삭제가 새로고침·업그레이드에도 유지됨)
            const hidden = new Set(s.catalogHidden || []);
            if (hidden.size) {
              merged.rooms = (merged.rooms || []).map((room) => {
                const items = { ...room.items };
                for (const k of Object.keys(items)) if (hidden.has(k)) delete items[k];
                return { ...room, items };
              });
              merged.customItems = (merged.customItems || []).map((c) =>
                hidden.has(c.id) ? { ...c, active: false } : c,
              );
              merged.hiddenItems = Array.from(new Set([...(merged.hiddenItems || []), ...hidden]));
            }
            return { ...s, draft: merged };
          });
        } catch {
          /* 읽을 수 없으면 이 기기 값을 그대로 씁니다 */
        }
      })
      .catch(() => {});
  }, [hydrated, state.loggedIn, authChecked, state.draft?.id, recoveredFor]);

  // 업체 영구 품목은 견적과 별도로 읽고, 현재 견적에는 스냅샷으로 합칩니다.
  // 새 견적·기존 견적 전환이 이 목록을 지우지 못합니다.
  useEffect(() => {
    if (!companyCatalog.items.length) return;
    setState((s) => {
      const merged = mergeItemCatalog(companyCatalog.items, s.draft.customItems || []);
      return { ...s, draft: { ...s.draft, customItems: merged } };
    });
  }, [companyCatalog.items]);

  // 직접 추가·AI 로 만든 품목의 아이콘을 등록해 견적서·공유 화면에서도 같은 그림이 나오게 합니다
  registerCustomIcons(state.draft?.customItems);

  const ctx: Ctx = {
    ...state,
    aiScanEnabled,
    setAiScanEnabled: (enabled) => {
      if (!authUserId) return false;
      try {
        localStorage.setItem(aiScanSettingKey(authUserId), String(enabled));
        setScanPreference({ userId: authUserId, enabled });
        return true;
      } catch { return false; }
    },
    authUser,
    authChecking: !hydrated || !authChecked,
    draftSaveState: autosave.state,
    draftSavedAt: autosave.savedAt,
    companyItems: companyCatalog.items,
    refreshCompanyItems: companyCatalog.refresh,

    retryAuthCheck: () => setAuthRetry((value) => value + 1),
    setScreen: (screen) => {
      // 휴대폰 뒤로가기 버튼이 앱을 닫지 않고 이전 화면으로 가도록
      // 화면을 옮길 때마다 기록을 하나 쌓습니다 (갤럭시 크롬 포함).
      // 그리는 도중이 아니라 누른 시점에 쌓아야 합니다.
      if (typeof window !== "undefined" && screen !== state.screen) {
        try {
          window.history.pushState({ jpScreen: screen }, "");
        } catch {
          /* 기록을 못 쌓아도 화면 이동은 그대로 합니다 */
        }
      }
      setState((s) => {
         // 4단계(품목 입력) 진입 직전 상태를 스냅샷으로 보관합니다
        const enteringItems =
          screen === "step6" && s.screen !== "step6" && s.screen !== "plan";
        return {
          ...s,
          screen,
          draft: ["step1", "step2", "step3", "step4", "scan", "step6", "plan", "options", "result"].includes(screen)
            ? { ...s.draft, lastWritingScreen: screen } : s.draft,
          stepSnapshot: enteringItems ? JSON.parse(JSON.stringify(s.draft)) : s.stepSnapshot,
        };
      });
    },
    restoreStepSnapshot: () => {
      let ok = false;
      setState((s) => {
        if (!s.stepSnapshot) return s;
        ok = true;
        return { ...s, draft: JSON.parse(JSON.stringify(s.stepSnapshot)), currentRoomId: "" };
      });
      return ok || !!state.stepSnapshot;
    },

    login: (id, remember) =>
      setState((s) => ({ ...s, loggedIn: true, savedId: remember ? id : "", screen: "home" })),
    logout: async () => {
      await queryClient.cancelQueries();
      queryClient.clear();
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      window.history.replaceState({ jpScreen: "login" }, "");
    },
    updateDraft: (patch) => setState((s) => {
      const plain = applyVatPatch(s.draft, patch);
      const merged = applyLadderAuto(plain, patch);
      const next = merged === plain ? merged : {
        ...merged,
        ladder: (merged.ladderFrom ? 1 : 0) + (merged.ladderTo ? 1 : 0),
        ladderPrice: (merged.ladderFrom ? merged.ladderFromPrice : 0) + (merged.ladderTo ? merged.ladderToPrice : 0),
      };
      return { ...s, draft: formatDraftPhones(next) };
    }),
    patchDraft: (make) => setState((s) => ({ ...s, draft: formatDraftPhones({ ...s.draft, ...make(s.draft) }) })),
    commitSavedSheet: (draft) => setState((s) => {
      if (s.draft.id !== draft.id) return s;
      const saved = formatDraftPhones(draft);
      return { ...s, draft: saved, estimates: s.estimates.some(e => e.id === saved.id)
        ? s.estimates.map(e => e.id === saved.id ? saved : e) : [saved, ...s.estimates] };
    }),
    resetDraft: () =>
      setState((s) => ({
        ...s,
        estimates: s.draft.intakeRequestId && s.draft.status !== "완료"
          ? [s.draft, ...s.estimates.filter(e => e.id !== s.draft.id)] : s.estimates,
        draft: { ...newEstimate(), customItems: companyCatalog.items },
        currentRoomId: "",
      })),
    saveDraft: () =>
      setState((s) => {
        const { total } = calcEstimate(s.draft);
        const finalized: Estimate = formatDraftPhones({ ...s.draft, total, status: "완료" });
        const idx = s.estimates.findIndex((e) => e.id === finalized.id);
        const estimates =
          idx >= 0
            ? s.estimates.map((e) => (e.id === finalized.id ? finalized : e))
            : [finalized, ...s.estimates];
        return { ...s, estimates, draft: finalized };
      }),
    upsertServerEstimates: (list) =>
      setState((s) => {
        let changed = false;
        let estimates = s.estimates;
        for (const e of list) {
          if (!e?.id) continue;
          const i = estimates.findIndex((x) => x.id === e.id);
          if (i < 0) { estimates = [formatDraftPhones(e), ...estimates]; changed = true; continue; }
          // 고객이 다시 제출한 경우만 바꿉니다(같은 견적 한 건을 갱신, 중복 없음).
          const cur = estimates[i] as Estimate & { intakeSubmittedAt?: string };
          const nx = e as Estimate & { intakeSubmittedAt?: string };
          if (nx.sheetSavedRevision || (!nx.intakeSubmittedAt && nx.sheetSnapshot)) {
            const merged = mergeSavedSheet(cur, nx);
            if (merged !== cur) { estimates = estimates.map((x, j) => j === i ? merged : x); changed = true; }
          } else if (!cur.intakeOwnerStartedAt && nx.intakeSubmittedAt && nx.intakeSubmittedAt !== cur.intakeSubmittedAt) {
            estimates = estimates.map((x, j) => (j === i ? formatDraftPhones(e) : x));
            changed = true;
          }
        }
        return changed ? { ...s, estimates } : s;
      }),
    deleteEstimate: (id) =>
      setState((s) => ({ ...s, estimates: s.estimates.filter((e) => e.id !== id) })),
    loadEstimate: (id) => {
      // 목록 위에 견적 상세(result) 기록을 하나 쌓아, 휴대폰 뒤로가기를 눌러도
      // 목록을 건너뛰지 않고 견적 상세 → 목록 순으로 한 단계씩 돌아갑니다.
      if (typeof window !== "undefined") {
        try {
          window.history.pushState({ jpScreen: "result" }, "");
        } catch {
          /* 기록을 못 쌓아도 화면 이동은 그대로 합니다 */
        }
      }
      setState((s) => {
        const e = s.estimates.find((x) => x.id === id);
        // 어느 목록에서 열었는지 기록해 두어, 뒤로가기로 그 목록으로 돌아갑니다.
        return e ? { ...s, draft: formatDraftPhones(e), screen: "result", resultFrom: s.screen } : s;
      });
    },
    loadEstimateToStep1: (id) => {
      // 견적 내역·견적 현황에서 열 때 1단계부터 보여 줍니다. 뒤로가기 기록도 쌓습니다.
      if (typeof window !== "undefined") {
        try {
          window.history.pushState({ jpScreen: "step1" }, "");
        } catch {
          /* 기록을 못 쌓아도 화면 이동은 그대로 합니다 */
        }
      }
      setState((s) => {
        const e = s.estimates.find((x) => x.id === id);
        return e ? { ...s, draft: formatDraftPhones(e), screen: "step1", resultFrom: s.screen } : s;
      });
    },
    applyCustomerName: (estimateId, name) => {
      const clean = (name ?? "").trim();
      if (!estimateId || !clean) return; // 빈 값으로는 절대 덮어쓰지 않습니다
      setState((s) => ({
        ...s,
        draft: s.draft.id === estimateId ? { ...s.draft, customerName: clean } : s.draft,
        estimates: s.estimates.map((e) =>
          e.id === estimateId ? { ...e, customerName: clean } : e,
        ),
      }));
    },
    openEstimate: (e) => {
      // 서버에서 불러온 계약 견적서를 상세(result)로 엽니다. 뒤로가기 기록도 loadEstimate 와 동일하게 쌓습니다.
      if (typeof window !== "undefined") {
        try {
          window.history.pushState({ jpScreen: "result" }, "");
        } catch {
          /* 기록을 못 쌓아도 화면 이동은 그대로 합니다 */
        }
      }
      setState((s) => ({ ...s, draft: formatDraftPhones(e), screen: "result", resultFrom: s.screen }));
    },
    openEstimateToStep1: (e) => {
      // 서버에서 불러온 계약 견적서를 1단계부터 엽니다. 뒤로가기 기록도 쌓습니다.
      if (typeof window !== "undefined") {
        try {
          window.history.pushState({ jpScreen: "step1" }, "");
        } catch {
          /* 기록을 못 쌓아도 화면 이동은 그대로 합니다 */
        }
      }
      setState((s) => ({ ...s, draft: formatDraftPhones(e), screen: "step1", resultFrom: s.screen }));
    },
    setResultFrom: (v) => setState((s) => ({ ...s, resultFrom: v })),
    hideCatalogItem: (id) =>
      setState((s) =>
        (s.catalogHidden || []).includes(id)
          ? s
          : { ...s, catalogHidden: [...(s.catalogHidden || []), id] },
      ),
    setCurrentRoom: (id) => setState((s) => ({ ...s, currentRoomId: id })),
    finishToHome: () => {
      if (typeof window !== "undefined") {
        try {
          // 기록을 쌓지 않고 바꿔치기 — 뒤로가기로 완료된 견적 단계에 돌아가지 않습니다
          window.history.replaceState({ jpScreen: "home" }, "");
        } catch {
          /* 기록을 못 바꿔도 화면 이동은 그대로 합니다 */
        }
      }
      setState((s) => ({
        ...s,
        // 저장된 견적·고객정보(estimates)는 그대로 두고 작성 중 상태만 정리합니다
        draft: { ...newEstimate(), customItems: companyCatalog.items },
        currentRoomId: "",
        stepSnapshot: null,
        screen: "home",
      }));
    },
  };

  return <AppCtx.Provider value={ctx}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp outside provider");
  return c;
}

/** Provider 밖(고객 공유 화면 등)에서도 안전하게 쓰는 훅 — 없으면 null */
export function useAppSafe() {
  return useContext(AppCtx);
}

export function formatPhone(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length < 4) return d;
  if (d.length < 8) return `${d.slice(0, 3)}-${d.slice(3)}`;
  return `${d.slice(0, 3)}-${d.slice(3, 7)}-${d.slice(7)}`;
}
export function won(n: number) {
  const v = Number.isFinite(n) ? Math.round(n) : 0;
  return v.toLocaleString("ko-KR") + "원";
}

/** "2026-08-01" + "오전 09:00" → "2026년 8월 1일 오전 09:00" */
export function formatMoveDateTime(date: string, time: string): string {
  if (!date) return "이사 날짜 미입력";
  const [y, m, d] = date.split("-").map(Number);
  if (!y || !m || !d) return `${date} ${time ?? ""}`.trim();
  return `${y}년 ${m}월 ${d}일${time ? ` ${time}` : ""}`;
}

/** 방별 품목 요약: 품목 종류 수와 총 수량 */
export function roomSummary(items: RoomItems): { kinds: number; count: number } {
  const values = Object.values(items || {}).filter((v) => Number(v) > 0);
  return { kinds: values.length, count: values.reduce((a, b) => a + Number(b), 0) };
}

/** localStorage에서 견적 ID로 찾기 (공유 페이지 등 Provider 외부에서도 사용) */
export function loadEstimateFromStorage(id: string): Estimate | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const state = JSON.parse(raw) as AppState;
    return state.estimates.find((e) => e.id === id) || null;
  } catch {
    return null;
  }
}

/** 품목 이름만으로 분류(가구/가전/주방/생활용품/잔짐)를 자동 추정 */
const CAT_KEYWORDS: { cat: string; words: string[] }[] = [
  {
    cat: "가전",
    words: [
      "냉장고",
      "김치",
      "세탁기",
      "건조기",
      "tv",
      "티비",
      "텔레비",
      "에어컨",
      "공기청정",
      "청정기",
      "컴퓨터",
      "pc",
      "모니터",
      "프린터",
      "스타일러",
      "안마의자",
      "비데",
      "보일러",
      "선풍기",
      "히터",
      "온풍기",
      "제습기",
      "가습기",
      "오디오",
      "스피커",
      "전자",
      "로봇청소기",
    ],
  },
  {
    cat: "주방",
    words: [
      "전자레인지",
      "레인지",
      "정수기",
      "밥솥",
      "가스",
      "인덕션",
      "식기",
      "오븐",
      "에어프라이",
      "커피",
      "냄비",
      "그릇",
      "주방",
      "싱크",
    ],
  },
  {
    cat: "가구",
    words: [
      "침대",
      "장롱",
      "옷장",
      "붙박이",
      "소파",
      "식탁",
      "의자",
      "책상",
      "책장",
      "화장대",
      "서랍",
      "선반",
      "수납장",
      "테이블",
      "협탁",
      "침구장",
      "피아노",
      "금고",
      "진열장",
      "거울",
      "행거",
    ],
  },
  {
    cat: "생활용품",
    words: [
      "청소기",
      "건조대",
      "공구",
      "화분",
      "자전거",
      "유모차",
      "운동",
      "런닝",
      "골프",
      "캠핑",
      "빨래",
      "다리미",
      "쓰레기",
      "우산",
      "신발",
      "텐트",
    ],
  },
  {
    cat: "잔짐",
    words: ["박스", "바구니", "가방", "상자", "잡화", "기타", "짐"],
  },
];

export function guessCategory(name: string): string {
  const n = name.toLowerCase().replace(/\s/g, "");
  for (const { cat, words } of CAT_KEYWORDS) {
    if (words.some((w) => n.includes(w))) return cat;
  }
  return "잔짐";
}

/**
 * 출발지·도착지 작업 조건 한 줄 — 실제로 고른 값만 적습니다.
 * 그 위치에 사다리차를 쓰면 그 위치는 「층수 · 사다리차」로만 적습니다
 * (반대편에서 고른 계단·엘리베이터를 옮겨 적지 않습니다).
 */
export function sideConditionText(e: Estimate, side: "from" | "to"): string {
  const floor = side === "from" ? e.fromFloor : e.toFloor;
  const ladder = side === "from" ? !!e.ladderFrom : !!e.ladderTo;
  // 그 장소의 작업 방식만 씁니다(반대편 값을 옮겨 적지 않음).
  // 새 필드(fromEnv/toEnv)가 있으면 그것을, 없으면 구 데이터의 공용 workEnv 를 씁니다.
  const sideEnv = side === "from" ? e.fromEnv : e.toEnv;
  const env = String(sideEnv ?? e.workEnv ?? "");
  const parts: string[] = [];
  if (floor) parts.push(`${floor}층`);
  if (ladder) {
    parts.push(isLadderSeparate(e, side) ? LADDER_SEPARATE_TEXT : "사다리차 사용(견적금액 포함)");
    return parts.join(" · ");
  }
  if (env.includes("엘리베이터")) parts.push("엘리베이터 이용");
  else if (env.includes("계단")) parts.push("계단");
  else parts.push("사다리차 미사용");
  return parts.join(" · ");
}

export const LADDER_SEPARATE_TEXT = "사다리차 별도(견적금액 미포함)";

/** 그 위치 사다리차가 별도(견적금액 미포함)인지 */
export function isLadderSeparate(e: Estimate, side: "from" | "to"): boolean {
  const on = side === "from" ? !!e.ladderFrom : !!e.ladderTo;
  if (!on) return false;
  return (side === "from" ? !!e.ladderFromSeparate : !!e.ladderToSeparate) || !!e.ladderSeparate;
}

/** 그 위치 사다리차가 총 견적금액에 들어가는 금액 — 미사용·별도면 0원 */
export function ladderIncludedAmount(e: Estimate, side: "from" | "to"): number {
  const on = side === "from" ? !!e.ladderFrom : !!e.ladderTo;
  if (!on || isLadderSeparate(e, side)) return 0;
  return Math.max(0, Number(side === "from" ? e.ladderFromPrice : e.ladderToPrice) || 0);
}

/** 요약 한 줄 — 출발지·도착지 작업 조건을 각각(서로 바꾸지 않고) 보여 줍니다. */
export function workConditionSummary(e: Estimate): string {
  const f = sideConditionText(e, "from");
  const t = sideConditionText(e, "to");
  return `출발 ${f || "-"} · 도착 ${t || "-"}`;
}

/** 사다리차 비용 한 줄 (별도 결제 표시 포함) */
export function ladderFeeText(e: Estimate, side: "from" | "to"): string {
  const on = side === "from" ? !!e.ladderFrom : !!e.ladderTo;
  if (!on) return "";
  if (isLadderSeparate(e, side)) return LADDER_SEPARATE_TEXT;
  return `${won(ladderIncludedAmount(e, side))} (견적금액 포함)`;
}
