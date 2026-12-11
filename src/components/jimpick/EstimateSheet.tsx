import { StoragePaymentSummary } from "./StoragePaymentSummary";
import { routeDistanceText, routeDurationText } from "@/lib/route-fields";
import { activeHouseOf, houseLabel } from "@/lib/house-workspace";
/**
 * 짐픽 이사 견적서 (사장님 화면 · 고객 화면 공용).
 *
 * 사장님이 보는 견적서와 고객이 문자로 받아 보는 견적서가
 * 같은 부품을 써서 똑같이 보이도록 만들었습니다.
 *
 * 앞 단계에서 넣은 값을 그대로 채우고, 비어 있는 줄은 감춥니다.
 * 확정한 뒤에는 sheetSnapshot 을 우선 써서, 단가가 나중에 바뀌어도
 * 이미 보낸 견적서 금액이 흔들리지 않습니다.
 */
import { paymentSummaryParts } from "@/lib/payment-method";
import { plannedDeposit } from "@/lib/deposit-rule";
import { formatTel } from "@/lib/format-input";
import { normalizePaymentStatus } from "@/lib/payment.functions";
import { RESERVATION_STAGE_CLASS, RESERVATION_STAGE_LABEL, reservationStageOf } from "@/lib/reservation-status";
import { forwardRef, useState, type ReactNode } from "react";
import {
  CalendarDays,
  ChevronRight,
  Clock,
  FileText,
  MapPin,
  Package,
  Phone,
  Route,
  ShieldCheck,
  Timer,
  Truck,
  User,
  CheckCircle2,
} from "lucide-react";
import type { Estimate } from "@/lib/jimpick";
import { won, sideConditionText, LADDER_SEPARATE_TEXT, usesStorage, storageDays, storageFeeOf, storageSettlement, roundUpOptionPrice } from "@/lib/jimpick";
import { ItemArt } from "@/lib/jimpick-art";
import { OptionArt } from "./OptionArt";
import { SheetInlineEdit, type SheetField } from "./SheetInlineEdit";
import { SheetItemEdit } from "./SheetItemEdit";
import { BankAccountActions } from "./BankAccountActions";
import {
  TERMS_EFFECTIVE_AT,
  TERMS_FULL,
  TERMS_NAME,
  TERMS_NOTICE,
  TERMS_SOURCE,
  TERMS_SUMMARY,
  TERMS_VERSION,
} from "@/lib/terms";

/** 2026-08-20 → 2026. 08. 20 */
function ymd(v: string | number | Date): string {
  const d = v instanceof Date ? v : new Date(v);
  if (Number.isNaN(d.getTime())) return "";
  const two = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}. ${two(d.getMonth() + 1)}. ${two(d.getDate())}`;
}

export interface SheetRoom {
  id?: string;
  name: string;
  /** 공유 자료의 명시적 그림 주소 — 있으면 다른 견적과 공용인 등록 목록 대신 이것만 씁니다 */
  items: { id: string; name: string; qty: number; disposal?: boolean; icon?: string }[];
}

/** 폐기물 품목 사진 위 빨간 X */
export function DisposalX() {
  /** 그림 전체에 겹치는 폐기물 X — 버튼 안에서도 축소되지 않도록 인라인 크기로 지정합니다 */
  return (
    <svg viewBox="0 0 24 24" aria-label="폐기물" className="pointer-events-none absolute inset-0 p-0.5" style={{ width: "100%", height: "100%" }}>
      <path d="M4 4L20 20M20 4L4 20" stroke="var(--sheet-disposal)" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}

/** 아이콘 + 제목 + 값 한 칸 */
function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-1.5 px-2 py-3">
      <span className="shrink-0 text-[#25282D]">{icon}</span>
      <span className="min-w-0">
        <span className="block break-keep text-[15px] leading-tight text-[#6B7280]">{label}</span>
        <span className="mt-0.5 block break-keep text-[16px] font-bold leading-tight text-[#25282D]">
          {value}
        </span>
      </span>
    </div>
  );
}

/** 주소 한 줄 — 값이 없으면 그리지 않습니다 */
function AddressRow({ label, value, sub }: { label: string; value: string; sub?: string }) {
  if (!value.trim()) return null;
  return (
    <div className="flex items-start gap-2.5 px-3.5 py-3">
      <MapPin className="mt-0.5 h-[19px] w-[19px] shrink-0 text-[#25282D]" strokeWidth={2} />
      <span className="w-[52px] shrink-0 text-[16px] font-bold text-[#25282D]">{label}</span>
      <span className="min-w-0">
        <span className="block break-words text-[16px] font-medium text-[#25282D]">{value}</span>
        {sub?.trim() && (
          <span className="mt-0.5 block text-[15px] text-[#6B7280]">
            {sub.split(LADDER_SEPARATE_TEXT).map((part, i, arr) => (
              <span key={i}>
                {part}
                {i < arr.length - 1 && (
                  <span className="font-bold text-[#E8590C]">{LADDER_SEPARATE_TEXT}</span>
                )}
              </span>
            ))}
          </span>
        )}
      </span>
    </div>
  );
}

/** 금액 한 줄 */
function MoneyRow({
  label,
  amount,
  tone = "normal",
}: {
  label: string;
  amount: number;
  tone?: "normal" | "minus";
}) {
  if (!amount) return null;
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <span
        className={`shrink-0 text-[16px] ${tone === "minus" ? "text-[#25282D]" : "text-[#6B7280]"}`}
      >
        {label}
      </span>
      <span
        className={`min-w-0 text-right text-[16px] font-bold tabular-nums ${
          tone === "minus" ? "text-[#25282D]" : "text-[#25282D]"
        }`}
      >
        {tone === "minus" ? "-" : ""}
        {won(amount)}
      </span>
    </div>
  );
}

/** 누를 수 있는 안내 줄 (약관 · 동의 상태) */
function LinkRow({
  icon,
  title,
  desc,
  badge,
  onClick,
}: {
  icon: ReactNode;
  title: string;
  desc: string;
  badge?: ReactNode;
  onClick?: () => void;
}) {
  const inner = (
    <>
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-bold text-[#25282D]">{title}</span>
        <span className="mt-0.5 block break-words text-[15px] text-[#6B7280]">{desc}</span>
      </span>
      {badge}
      <ChevronRight className="mt-0.5 h-[20px] w-[20px] shrink-0 text-[#9CA3AF]" />
    </>
  );
  const cls =
    "flex w-full items-start gap-2.5 rounded-[14px] border border-[#E5E7EB] bg-white px-3.5 py-3.5 text-left";
  return onClick ? (
    <button onClick={onClick} className={`${cls} active:translate-y-[1px]`}>
      {inner}
    </button>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

export interface EstimateSheetProps {
  draft: Estimate;
  rooms: SheetRoom[];
  parts: { label: string; amount: number }[];
  total: number;
  companyName?: string;
  companyPhone?: string;
  /** 고객이 동의했으면 그 일시 */
  acceptedAt?: string | null;
  /** 결제 상태 (결제완료면 「완료」로 표시) */
  reservationPaymentChoice?: string | null;
  cardRequestedAt?: string | null;
  cardConfirmedAt?: string | null;
  paymentStatus?: string | null;
  depositClaimPending?: boolean;
  /** 고객이 실제로 동의한 견적서 차수·약관 버전 (동의 전에는 비워 둡니다) */
  acceptedSheetVersion?: number | null;
  acceptedTermsVersion?: string | null;
  /** 고객 화면에서는 사장님용 안내를 감춥니다 */
  forCustomer?: boolean;
  /** 견적서 아래에 약관·동의 영역을 함께 그릴지 */
  showTerms?: boolean;
  /** 실제로 입금이 확인된 예약금 (원). 있으면 이 금액을 예약금으로 보여 줍니다 */
  paidDeposit?: number;
  paidBalance?: number;
  paidInterim?: number;
  /** 「입금 계좌」 카드 바로 아래에 붙는 예약금 입금 알림 영역 (고객 화면 전용) */
  depositClaimSlot?: React.ReactNode;
  /** 고객이 약관을 펼쳐 볼 때 한 번 알려 줍니다 (열람 기록용) */
  onTermsOpen?: () => void;
  onSave?: (patch: Partial<Estimate>) => Promise<void>;
}

export const EstimateSheet = forwardRef<HTMLDivElement, EstimateSheetProps>(function EstimateSheet(
  {
    draft,
    rooms,
    parts,
    total,
    companyName = "",
    companyPhone,
    acceptedAt = null,
    reservationPaymentChoice, cardRequestedAt, cardConfirmedAt,
    paymentStatus = null,
    depositClaimPending = false,
    acceptedSheetVersion = null,
    acceptedTermsVersion = null,
    forCustomer = false,
    showTerms = true,
    paidDeposit = 0,
    paidBalance = 0,
    paidInterim = 0,
    depositClaimSlot,
    onTermsOpen,
    onSave,
  },

  ref,
) {
  const save = forCustomer ? undefined : onSave;
  const inline = (label: string, fields: SheetField[], children: ReactNode) => <SheetInlineEdit label={label} fields={fields} draft={{ ...draft, transportOverride: draft.transportOverride ?? transport, totalOverride: draft.totalOverride ?? total }} onSave={save}>{children}</SheetInlineEdit>;
  const field = (key: keyof Estimate, label: string, type: SheetField['type'] = 'text'): SheetField => ({ key, label, type });
  const transport = parts
    .filter((p) => !["옵션 비용", "보관료", "사다리차 비용", "폐기물 처리비", "부가세 별도"].includes(p.label))
    .reduce((s, p) => s + p.amount, 0);
  /** 사다리차 비용은 따로 한 줄로 보여 줍니다 */
  const ladderCost = parts
    .filter((p) => p.label === "사다리차 비용")
    .reduce((s, p) => s + p.amount, 0);
  const optionFee = parts
    .filter((p) => p.label === "옵션 비용")
    .reduce((s, p) => s + p.amount, 0);
  /** 보관료는 저장된 실제 총 보관료를 그대로 보여 줍니다 */
  const storageFee = storageSettlement(draft).fee ?? 0;
  const discount = Math.max(0, draft.discount ?? 0);
  /** 입금이 확인된 금액이 있으면 그 금액이 실제 예약금입니다 */
  const paid = Math.max(0, paidDeposit ?? 0);
  // 예약금은 총액의 10%(1만 원 미만 버림). 입금 확인된 금액이 있으면 그 금액을 보여 줍니다.
  const onsiteCard = reservationPaymentChoice === "onsite_card";
  const payment = paymentSummaryParts(total, paid, paidBalance, plannedDeposit(total, draft.depositOverride), paidInterim);
  const deposit = onsiteCard ? 0 : payment.deposit;
  const balance = payment.balance;
  const version = draft.sheetVersion ?? 1;
  /** 사장님이 실제로 켠 추가 작업만 */
  const addedWork = (draft.options ?? []).filter((o) => o.enabled);
  /** 입금 계좌 — 입력한 것이 하나도 없으면 통째로 감춥니다 */
  const bank = {
    name: draft.bankName?.trim() ?? "",
    account: draft.bankAccount?.trim() ?? "",
    holder: draft.bankHolder?.trim() ?? "",
  };
  const hasBank = !!(bank.name || bank.account || bank.holder);
  const [termsOpen, setTermsOpen] = useState(false);
  const [fullOpen, setFullOpen] = useState(false);
  const hasDest = !!draft.toAddress?.trim();
  const payStatus = paymentStatus ? normalizePaymentStatus(paymentStatus) : null;
  const reservationStage = reservationStageOf({
    reservationPaymentChoice, cardRequestedAt, cardConfirmedAt,
    paymentStatus: payStatus,
    depositPaid: paidDeposit,
    acceptedAt,
    depositClaimPending,
  });
  const statusLabel = onsiteCard && cardConfirmedAt && payStatus !== "completed" ? "예약 확정 · 현장 카드 결제 예정" : RESERVATION_STAGE_LABEL[reservationStage];
  const confirmed = reservationStage === "reservation_confirmed" || reservationStage === "payment_completed";

  const truckText =
    [
      draft.truck5t > 0 ? `5톤 트럭${draft.truck5t > 1 ? ` ${draft.truck5t}대` : ""}` : "",
      draft.truck1t > 0 ? `1톤 트럭${draft.truck1t > 1 ? ` ${draft.truck1t}대` : ""}` : "",
      (draft.truck35t ?? 0) > 0 ? `3.5톤 트럭 ${draft.truck35t}대` : "",
    ]
      .filter(Boolean)
      .join(" · ") || "미정";
  /** 저장된 실제 인원만 표시합니다. 0명·잘못된 값은 견적서에서 감춥니다. */
  const maleWorkers = Math.max(0, Math.floor(Number(draft.workers) || 0));
  const kitchenWorkers = Math.max(0, Math.floor(Number(draft.kitchenStaff) || 0));
  const hasWorkers = maleWorkers > 0 || kitchenWorkers > 0;

  return (
    <div ref={ref} className="bg-[#F7F8F5] pb-4">

      <div className="space-y-3 px-3 pt-3">
        {/* 제목 · 견적번호 · 확정 */}
        <div className="rounded-[14px] bg-white px-4 py-4 shadow-[0_2px_10px_rgba(17,24,39,0.06)]">
          {/* 견적번호는 줄여 쓰지 않고 왼쪽에 한 줄로 적습니다 */}
          {draft.sheetNo && (
            <div className="mb-1 text-[15px] font-bold text-[#6B7280]">
              {draft.sheetNo}
            </div>
          )}
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
            <h1 className="min-w-0 break-keep text-[24px] font-black leading-tight text-[#25282D]">
              {companyName.trim() ? `${companyName.trim()} 이사 견적서` : "이사 견적서"}
            </h1>
            <div className="ml-auto shrink-0 text-right">
              <div
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-[15px] font-bold ${
                  RESERVATION_STAGE_CLASS[reservationStage]
                }`}
              >
                {confirmed && <CheckCircle2 className="h-[16px] w-[16px]" strokeWidth={2.4} />}
                {statusLabel}
              </div>
            </div>
          </div>
          {/* 고객에게 수정 차수는 보여 주지 않습니다 (3차·4차 표시가 불신을 일으킵니다) */}

          {/* 고객 · 이사일 */}
          {inline("고객정보·일정", [field("customerName", "고객 이름"), field("phone", "고객 전화번호"), field("moveDate", "이사일", "date"), field("sizeTab", "출발지 평수"), field("toSizeTab", "도착지 평수")], (
          <div className="mt-3 space-y-2 border-t border-[#E5E7EB] pt-3">
            <div className="flex min-w-0 items-center gap-2">
              <User className="h-[19px] w-[19px] shrink-0 text-[#25282D]" strokeWidth={2} />
              {draft.customerName?.trim() ? (
                <span className="min-w-0 truncate text-[17px] font-bold text-[#25282D]">
                  {draft.customerName.trim()}
                  <span className="ml-1 font-medium text-[#6B7280]">고객님</span>
                </span>
              ) : (
                // 이름이 없다고 "고객님"으로 임의 대체하지 않고, 불러오지 못했음을 그대로 알립니다.
                <span className="min-w-0 truncate text-[16px] font-bold text-[#D95C5C]">
                  고객 이름을 불러올 수 없습니다
                </span>
              )}
            </div>
            {draft.phone?.trim() && (
              <div className="flex min-w-0 items-center gap-2">
                <Phone className="h-[19px] w-[19px] shrink-0 text-[#25282D]" strokeWidth={2} />
                <span className="min-w-0 truncate text-[16px] text-[#6B7280]">
                  연락처 <span className="font-bold text-[#25282D]">{formatTel(draft.phone)}</span>
                </span>
              </div>
            )}
            <div className="flex min-w-0 items-center gap-2">
              <CalendarDays className="h-[19px] w-[19px] shrink-0 text-[#25282D]" strokeWidth={2} />
              <span className="min-w-0 truncate text-[16px] text-[#6B7280]">
                이사일{" "}
                <span className="font-bold text-[#25282D]">
                  {draft.moveDate ? ymd(draft.moveDate) : "미정"}
                </span>
              </span>
            </div>
            <div className="flex min-w-0 items-center gap-2">
              <Package className="h-[19px] w-[19px] shrink-0 text-[#25282D]" strokeWidth={2} />
              <span className="min-w-0 truncate text-[16px] text-[#6B7280]">
                출발지 평수{" "}
                <span
                  className={`font-bold ${draft.sizeTab?.trim() ? "text-[#25282D]" : "text-[#D95C5C]"}`}
                >
                  {draft.sizeTab?.trim() || "미입력"}
                </span>
              </span>
            </div>
            <div className="flex min-w-0 items-center gap-2">
              <Package className="h-[19px] w-[19px] shrink-0 text-[#25282D]" strokeWidth={2} />
              <span className="min-w-0 truncate text-[16px] text-[#6B7280]">
                도착지 평수{" "}
                <span
                  className={`font-bold ${draft.toSizeTab?.trim() ? "text-[#25282D]" : "text-[#D95C5C]"}`}
                >
                  {draft.toSizeTab?.trim() || "미입력"}
                </span>
              </span>
            </div>
          </div>
          ))}
        </div>

        {/* 시작 시간 · 이동 거리 · 예상 이동시간 */}
        {inline("시작 시간·이동 거리", [field("moveTime", "시작 시간", "text"), field("distanceKm", "이동 거리 (km)", "decimal"), field("durationMin", "예상 이동시간 (분)", "number")], (
<div className="flex divide-x divide-[#E5E7EB] rounded-[14px] bg-white shadow-[0_2px_10px_rgba(17,24,39,0.06)]">
          <Stat
            icon={<Clock className="h-[19px] w-[19px]" strokeWidth={2} />}
            label="시작 시간"
            value={draft.moveTime || "미정"}
          />
          {hasDest && (
            <Stat
              icon={<Route className="h-[19px] w-[19px]" strokeWidth={2} />}
              label="이동 거리"
              value={routeDistanceText(draft, "미정")}
            />
          )}
          {hasDest && (
            <Stat
              icon={<Timer className="h-[19px] w-[19px]" strokeWidth={2} />}
              label="예상 이동시간"
              value={routeDurationText(draft, "미정")}
            />
          )}
        </div>
        ))}

        {/* 출발지 · 도착지 */}
        {inline("주소·작업 조건", [field("fromAddress", "출발 주소", "text"), field("fromDetail", "출발 상세주소", "text"), field("fromFloor", "출발 층수", "number"), field("toAddress", "도착 주소", "text"), field("toDetail", "도착 상세주소", "text"), field("toFloor", "도착 층수", "number")], (
<div className="divide-y divide-[#E5E7EB] rounded-[14px] bg-white shadow-[0_2px_10px_rgba(17,24,39,0.06)]">
          <AddressRow
            label={draft.houseLinked && draft.extraOrigin?.address ? houseLabel(activeHouseOf(draft)) : "출발지"}
            value={`${draft.fromAddress} ${draft.fromDetail || ""}`.trim()}
            sub={sideConditionText(draft, "from")}
          />
          {draft.houseLinked && draft.extraOrigin?.address && <AddressRow label={houseLabel(draft.extraOrigin.id)} value={`${draft.extraOrigin.address} ${draft.extraOrigin.detail}`.trim()} sub={[draft.extraOrigin.size, draft.extraOrigin.floor ? `${draft.extraOrigin.floor}층` : '', draft.extraOrigin.ladder ? draft.extraOrigin.ladderSeparate ? LADDER_SEPARATE_TEXT : `사다리차 ${won(draft.extraOrigin.ladderPrice || 0)}` : draft.extraOrigin.env].filter(Boolean).join(' · ')} />}
          {hasDest && (
            <>
            <AddressRow
              label="도착지"
              value={`${draft.toAddress} ${draft.toDetail || ""}`.trim()}
              sub={sideConditionText(draft, "to")}
            />
            </>
          )}
        </div>
        ))}

        {/* 고객 메모 — 입력한 내용이 있을 때만 */}
        {draft.memo?.trim() && inline("고객 메모", [field("memo", "고객 메모")], (
          <div className="rounded-[14px] bg-white px-4 py-4 shadow-[0_2px_10px_rgba(17,24,39,0.06)]">
            <div className="mb-1.5 text-[17px] font-black text-[#25282D]">고객 메모</div>
            <p className="whitespace-pre-wrap break-words text-[16px] leading-relaxed text-[#6B7280]">
              {draft.memo}
            </p>
          </div>
        ))}

        {/* 특약사항 — 입력한 내용이 있을 때만 */}
        {draft.specialTerms?.trim() && inline("특약사항", [field("specialTerms", "특약사항")], (
          <div className="rounded-[14px] bg-white px-4 py-4 shadow-[0_2px_10px_rgba(17,24,39,0.06)]">
            <div className="mb-1.5 text-[17px] font-black text-[#25282D]">특약사항</div>
            <p className="whitespace-pre-wrap break-words text-[16px] leading-relaxed text-[#6B7280]">
              {draft.specialTerms}
            </p>
          </div>
        ))}

        {/* 차량 · 이사 유형 */}
        {inline("차량·이사 유형", [field("truck1t", "1톤 트럭 대수", "number"), field("truck35t", "3.5톤 트럭 대수", "number"), field("truck5t", "5톤 트럭 대수", "number"), { key: "moveType", label: "이사 유형", choices: ["포장이사", "반포장이사", "일반이사", "보관이사", "사무실이사"] }], (
<div className="flex divide-x divide-[#E5E7EB] rounded-[14px] bg-white shadow-[0_2px_10px_rgba(17,24,39,0.06)]">
          <Stat
            icon={<Truck className="h-[19px] w-[19px]" strokeWidth={2} />}
            label="차량"
            value={truckText}
          />
          <Stat
            icon={<Package className="h-[19px] w-[19px]" strokeWidth={2} />}
            label="이사 유형"
            value={draft.moveType || "미정"}
          />
        </div>
        ))}

        {/* 작업 인원 — 실제 저장값이 0명인 항목은 표시하지 않습니다 */}
        {(hasWorkers || save) && inline("작업 인원", [field("workers", "남자 작업자", "number"), field("kitchenStaff", "주방 작업자", "number")], (
          <div className="jp-avoid-break rounded-[14px] bg-white px-4 py-4 shadow-[0_2px_10px_rgba(17,24,39,0.06)]">
            <div className="mb-1.5 flex items-center gap-1.5">
              <User className="h-[20px] w-[20px] text-[#25282D]" strokeWidth={2} />
              <span className="text-[17px] font-black text-[#25282D]">작업 인원</span>
            </div>
            {maleWorkers > 0 && (
              <div className="flex items-center justify-between gap-3 py-1.5">
                <span className="text-[16px] text-[#6B7280]">남자 작업자</span>
                <span className="text-[16px] font-bold tabular-nums text-[#25282D]">{maleWorkers}명</span>
              </div>
            )}
            {kitchenWorkers > 0 && (
              <div className="flex items-center justify-between gap-3 py-1.5">
                <span className="text-[16px] text-[#6B7280]">주방 작업자</span>
                <span className="text-[16px] font-bold tabular-nums text-[#25282D]">{kitchenWorkers}명</span>
              </div>
            )}
          </div>
        ))}

        {/* 공간별 품목 */}
        {rooms.length > 0 && (
          <div>
            <div className="mb-2 px-1 text-[17px] font-black text-[#25282D]">공간별 품목</div>
            <div className="space-y-2">
              {rooms.map((r) => (
                <div
                  key={r.id || r.name}
                  className="jp-avoid-break flex items-stretch gap-2 rounded-[14px] bg-white p-2.5 shadow-[0_2px_10px_rgba(17,24,39,0.06)]"
                >
                  <div className="flex w-[64px] shrink-0 items-center justify-center">
                    <span className="text-[17px] font-black text-[#25282D]">{r.name.replace(/^출발지 [12] · /, '')}</span>
                  </div>
                  <div className="flex min-w-0 flex-1 flex-wrap gap-x-3 gap-y-2 border-l border-[#E5E7EB] pl-2.5">
                    {r.items.map((it) => (
                      <SheetItemEdit key={it.id} item={it} roomId={r.id || draft.rooms.find(room => room.name === r.name)?.id || ""} draft={draft} onSave={save} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 추가 작업 — 고른 것만 적습니다 */}
        {addedWork.length > 0 && (
          <div className="rounded-[14px] bg-white px-4 py-4 shadow-[0_2px_10px_rgba(17,24,39,0.06)]">
            <div className="mb-1.5 text-[17px] font-black text-[#25282D]">추가 작업</div>
            {addedWork.map((o) => (
              <SheetInlineEdit key={o.id} label={`${o.name} 옵션`} draft={{ ...draft, customerName: o.name, total: roundUpOptionPrice(o.price), sizeTab: o.separate ? '별도' : '합계 포함' }} fields={[field('customerName', '옵션 이름'), field('total', '옵션 금액', 'number'), { key: 'sizeTab', label: '금액 처리', choices: ['합계 포함', '별도'] }]} onSave={save ? patch => save({ options: draft.options.map(option => option.id === o.id ? { ...option, name: patch.customerName ?? option.name, price: patch.total === undefined ? option.price : roundUpOptionPrice(patch.total), separate: patch.sizeTab === undefined ? option.separate : patch.sizeTab === '별도' } : option) }) : undefined}>
<div className="jp-option-row flex items-center justify-between gap-3 py-1.5">
                <span className="flex min-w-0 items-center gap-2 text-[16px] text-foreground">
                  <OptionArt option={o} size={44} />
                  <span className="min-w-0 break-words">{o.name}</span>
                </span>
                <span className="shrink-0 text-right text-[16px] font-bold tabular-nums text-[#25282D]">
                  {o.separate ? "별도" : won(roundUpOptionPrice(o.price))}
                </span>
              </div>
              </SheetInlineEdit>
            ))}
          </div>
        )}

        {/* 보관 정보 — 보관을 선택한 견적에만 표시합니다 (보관료가 0원이어도 표시) */}
        {usesStorage(draft) && inline("보관 정보", [field("storageStart", "보관 시작일", "date"), field("storageEnd", "보관 종료일", "date"), field("storageDaily", "하루 보관료", "number")], (
          <div className="jp-avoid-break rounded-[14px] bg-white px-4 py-4 shadow-[0_2px_10px_rgba(17,24,39,0.06)]">
            <div className="mb-1.5 flex items-center gap-1.5">
              <Package className="h-[20px] w-[20px] text-[#25282D]" strokeWidth={2} />
              <span className="text-[17px] font-black text-[#25282D]">보관 정보</span>
            </div>
            <div className="py-1.5">
              <div className="text-[16px] text-[#6B7280]">보관 기간</div>
              <div className="mt-0.5 flex flex-wrap gap-x-1.5 text-[16px] font-bold text-[#25282D]">
                <span className="whitespace-nowrap">{draft.storageStart ? ymd(draft.storageStart) : "-"}</span>
                <span className="whitespace-nowrap">~ {draft.storageEnd ? ymd(draft.storageEnd) : "-"}</span>
              </div>
              <div className="whitespace-nowrap text-[16px] font-bold text-[#25282D]">총 {Math.max(0, storageDays(draft.storageStart, draft.storageEnd))}일</div>
            </div>
            <div className="flex items-center justify-between gap-3 py-1.5">
              <span className="shrink-0 text-[16px] text-[#6B7280]">하루 보관료</span>
              <span className="min-w-0 text-right text-[16px] font-bold tabular-nums text-[#25282D]">
                {won(Math.max(0, Number(draft.storageDaily) || 0))}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 py-1.5">
              <span className="shrink-0 text-[16px] text-[#6B7280]">총 보관료</span>
              <span className="min-w-0 text-right text-[16px] font-bold tabular-nums text-[#25282D]">
                {storageSettlement(draft).deferred ? (storageSettlement(draft).ready ? `${won(storageSettlement(draft).fee ?? 0)} (최종 정산)` : <><span className="whitespace-nowrap">보관료 별도 ·</span> <span className="whitespace-nowrap">보관 종료 후 정산</span></>) : won(storageFeeOf(draft))}
              </span>
            </div>
          </div>
        ))}

        {/* 비용 상세 */}
        {inline("금액", [field('transportOverride', '기본 운송비', 'number'), field('ladderFromPrice', '출발 사다리차 비용', 'number'), field('ladderToPrice', '도착 사다리차 비용', 'number'), field('discount', '할인금액', 'number'), field('vatAmount', '부가세 별도 금액', 'number'), field('totalOverride', '총 견적금액', 'number'), ...(usesStorage(draft) ? [field('plannedInterim', '중도금', 'number')] : [])], (
<div className="rounded-[14px] bg-white px-4 py-4 shadow-[0_2px_10px_rgba(17,24,39,0.06)]">
          <div className="mb-1.5 flex items-center gap-1.5">
            <span className="flex h-[22px] w-[22px] items-center justify-center rounded-full bg-[#3578C8] text-[13px] font-black text-white">
              ₩
            </span>
            <span className="text-[17px] font-black text-[#25282D]">비용 상세</span>
          </div>
          <MoneyRow label="기본 운송비" amount={transport} />
          <MoneyRow label="사다리차 비용" amount={ladderCost} />
          <MoneyRow label="추가 작업비" amount={optionFee} />
          {usesStorage(draft) && !(storageSettlement(draft).deferred && !storageSettlement(draft).ready) && <MoneyRow label="보관비" amount={storageFee} />}
          <MoneyRow label="할인금액" amount={discount} tone="minus" />
          {draft.vatAmount != null && <MoneyRow label="부가세 별도" amount={Math.max(0, draft.vatAmount)} />}
          {(deposit > 0 || discount > 0) && (
            <div className="my-1.5 border-t border-dashed border-[#E5E7EB]" />
          )}
          {onsiteCard ? <div className="py-1.5 text-base font-bold text-foreground">{payStatus === "completed" ? "결제 완료 · 남은 금액 0원" : `예약금 없음 · 현장 카드 결제 예정 ${won(total)}`}</div> : usesStorage(draft) ? <StoragePaymentSummary total={total} plannedDeposit={plannedDeposit(total, draft.depositOverride)} plannedInterim={draft.plannedInterim ?? 0} depositPaid={paid} interimPaid={paidInterim} balancePaid={paidBalance}  /> : <><MoneyRow label={payment.planned ? "예정 예약금" : "예약금 입금 확인 완료"} amount={deposit} />{paidBalance > 0 && <MoneyRow label="잔금 입금 확인 완료" amount={paidBalance} />}<MoneyRow label={payment.planned ? "예정 잔금" : "남은 잔금"} amount={balance} />{paid + paidBalance > total && <MoneyRow label="초과입금" amount={paid + paidBalance - total} />}</>}

          <div className="mt-3 flex items-center justify-between gap-3 rounded-[12px] border border-[#E5E7EB] bg-[#F7F8F5] px-3.5 py-3">
            <span className="shrink-0 text-[18px] font-black text-[#25282D]">총 견적금액</span>
            <span className="min-w-0 text-right text-[26px] font-black leading-none tabular-nums text-[#25282D]">
              {won(total)}
            </span>
          </div>
        </div>
        ))}

        {/* 입금 계좌 — 입력한 것만 적습니다 */}
        {hasBank && !onsiteCard && (
          <div className="rounded-[14px] bg-white px-4 py-4 shadow-[0_2px_10px_rgba(17,24,39,0.06)]">
            <div className="mb-1.5 text-[17px] font-black text-[#25282D]">입금 계좌</div>
            {bank.name && (
              <div className="flex items-start justify-between gap-3 py-1">
                <span className="shrink-0 text-[16px] text-[#6B7280]">은행</span>
                <span className="min-w-0 break-words text-right text-[16px] font-bold text-[#25282D]">
                  {bank.name}
                </span>
              </div>
            )}
            {bank.account && (
              <div className="flex items-start justify-between gap-3 py-1">
                <span className="shrink-0 text-[16px] text-[#6B7280]">계좌번호</span>
                <BankAccountActions
                  bankName={bank.name}
                  accountNumber={bank.account}
                  accountHolder={bank.holder}
                  className="text-[16px] tabular-nums text-[#25282D]"
                />
              </div>
            )}
            {bank.holder && (
              <div className="flex items-start justify-between gap-3 py-1">
                <span className="shrink-0 text-[16px] text-[#6B7280]">예금주</span>
                <span className="min-w-0 break-words text-right text-[16px] font-bold text-[#25282D]">
                  {bank.holder}
                </span>
              </div>
            )}
          </div>
        )}

        {/* 「입금 계좌」 카드 바로 아래 — 고객 예약금 입금 알림 영역 */}
        {depositClaimSlot}

        {/* 담당자 · 연락처 */}
        <div className="flex divide-x divide-[#E5E7EB] rounded-[14px] bg-white shadow-[0_2px_10px_rgba(17,24,39,0.06)]">
          <Stat
            icon={<User className="h-[19px] w-[19px]" strokeWidth={2} />}
            label="담당자"
            value={draft.staffName?.trim() || "담당자"}
          />
          <Stat
            icon={<Phone className="h-[19px] w-[19px]" strokeWidth={2} />}
            label="연락처"
            value={formatTel(draft.staffPhone?.trim() || companyPhone || "") || "미입력"}
          />
        </div>

        {/* 이사화물 표준약관 · 고객 동의 — 별도 화면 없이 여기서 모두 봅니다 */}
        {showTerms && (
          <div className="space-y-2">
            <div className="rounded-[14px] border border-[#E5E7EB] bg-white px-3.5 py-3.5">
              <div className="flex items-start gap-2.5">
                <FileText
                  className="mt-0.5 h-[20px] w-[20px] shrink-0 text-[#25282D]"
                  strokeWidth={2}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[16px] font-bold text-[#25282D]">{TERMS_NAME}</div>
                  <div className="mt-0.5 break-words text-[15px] text-[#6B7280]">
                    {TERMS_SOURCE}
                  </div>
                </div>
                <span className="shrink-0 whitespace-nowrap rounded-full border border-[#E5E7EB] px-2 py-0.5 text-[15px] font-bold text-[#25282D]">
                  {TERMS_VERSION}
                </span>
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    setTermsOpen((v) => {
                      if (!v) onTermsOpen?.();
                      return !v;
                    });
                  }}
                  className="rounded-[12px] border border-[#3578C8] bg-white py-2.5 text-[16px] font-bold text-[#25282D] active:translate-y-[1px]"
                >
                  {termsOpen ? "약관 접기" : "약관 보기"}
                </button>
                <button
                  onClick={() => {
                    setFullOpen((v) => {
                      if (!v) onTermsOpen?.();
                      return !v;
                    });
                  }}
                  className="rounded-[12px] border border-[#3578C8] bg-white py-2.5 text-[16px] font-bold text-[#25282D] active:translate-y-[1px]"
                >
                  {fullOpen ? "전체 접기" : "약관 전체보기"}
                </button>
              </div>

              {termsOpen && (
                <div className="mt-2.5 rounded-[12px] bg-[#F7F8F5] p-3">
                  {TERMS_SUMMARY.map((t, i) => (
                    <div key={t.title} className={i > 0 ? "mt-2.5" : ""}>
                      <div className="text-[16px] font-bold text-[#25282D]">{t.title}</div>
                      <div className="mt-0.5 break-words text-[15px] leading-relaxed text-[#6B7280]">
                        {t.body}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {fullOpen && (
                <div className="mt-2.5 space-y-3 rounded-[12px] bg-[#F7F8F5] p-3">
                  {TERMS_FULL.map((t) => (
                    <div key={t.article} className="break-inside-avoid">
                      <div className="text-[16px] font-black text-[#25282D]">
                        {t.article} ({t.title})
                      </div>
                      <div className="mt-0.5 whitespace-pre-line break-words text-[15px] leading-relaxed text-[#6B7280]">
                        {t.body}
                      </div>
                    </div>
                  ))}
                  <div className="text-[15px] text-[#6B7280]">
                    {TERMS_NOTICE} · 적용일 {TERMS_EFFECTIVE_AT}
                  </div>
                </div>
              )}
            </div>

            {/* 고객 동의 상태 — 고객이 직접 동의해야만 바뀝니다 */}
            <div className="rounded-[14px] border border-[#6B7280] bg-white px-3.5 py-3.5">

              <div className="flex items-center gap-2">
                <ShieldCheck
                  className="h-[20px] w-[20px] shrink-0 text-[#25282D]"
                  strokeWidth={2}
                />
                <span className="text-[16px] font-bold text-[#25282D]">고객 동의 상태</span>
                <span
                  className={`ml-auto shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[15px] font-bold ${
                    acceptedAt ? "bg-[#E7F3EE] text-[#3E9B78]" : "bg-[#FEF3C7] text-[#B45309]"
                  }`}
                >
                  {acceptedAt ? "동의 완료" : "동의 대기"}
                </span>
              </div>
              <div className="mt-2 space-y-1">
                <div className="flex items-start justify-between gap-3">
                  <span className="shrink-0 text-[15px] text-[#6B7280]">동의 일시</span>
                  <span className="min-w-0 break-words text-right text-[15px] font-bold text-[#25282D]">
                    {acceptedAt
                      ? new Date(acceptedAt).toLocaleString("ko-KR")
                      : "아직 동의하지 않음"}
                  </span>
                </div>
                {!forCustomer && (
                <div className="flex items-start justify-between gap-3">
                  <span className="shrink-0 text-[15px] text-[#6B7280]">동의한 견적서 버전</span>
                  <span className="min-w-0 break-words text-right text-[15px] font-bold text-[#25282D]">
                    {acceptedSheetVersion
                      ? `${acceptedSheetVersion}차 견적서`
                      : `${version}차 (발송본)`}
                  </span>
                </div>
                )}
                <div className="flex items-start justify-between gap-3">
                  <span className="shrink-0 text-[15px] text-[#6B7280]">동의한 약관 버전</span>
                  <span className="min-w-0 break-words text-right text-[15px] font-bold text-[#25282D]">
                    {acceptedTermsVersion ?? `${TERMS_VERSION} (발송본)`}
                  </span>
                </div>
              </div>
              <div className="mt-1.5 text-[15px] text-[#6B7280]">
                {forCustomer
                  ? "아래에서 직접 확인란을 선택하시면 동의가 기록됩니다."
                  : "고객이 직접 동의한 후 표시됩니다. 업체는 대신 동의할 수 없습니다."}
              </div>
            </div>
          </div>
        )}

        {draft.sheetNote?.trim() && (
          <p className="px-1 text-[16px] font-medium text-[#6B7280]">{draft.sheetNote.trim()}</p>
        )}
      </div>
    </div>
  );
});
