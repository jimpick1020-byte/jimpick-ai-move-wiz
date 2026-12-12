/**
 * A4 인쇄 · PDF 전용 견적서 양식.
 *
 * 화면용 견적서(EstimateSheet)·작업자 지시서와 따로 그립니다. 화면 밖에 미리 그려 두었다가
 * 인쇄할 때만 printSheet 가 이 영역만 남깁니다. 예약·입금·동의 상태, 버튼, 캐릭터는 넣지 않습니다.
 * 금액은 기존 계산 결과(parts·total)를 그대로 받아 나눠 적기만 합니다.
 */
import { forwardRef, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Box, MapPin, Truck, User } from "lucide-react";
import type { Estimate } from "@/lib/jimpick";
import { sideConditionText, storageDays, usesStorage } from "@/lib/jimpick";
import { ItemArt } from "@/lib/jimpick-art";
import { formatTel } from "@/lib/format-input";
import { routeDistanceText, routeDurationText } from "@/lib/route-fields";
import { activeHouseOf, houseLabel } from "@/lib/house-workspace";
import { printCostRows, printTruckText, printWon } from "@/lib/print-sheet-model";
import { OptionArt } from "./OptionArt";
import { DisposalX, type SheetRoom } from "./EstimateSheet";

function ymd(v: string | number): string {
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return "";
  const two = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}. ${two(d.getMonth() + 1)}. ${two(d.getDate())}`;
}

export interface PrintSheetProps {
  draft: Estimate;
  rooms: SheetRoom[];
  parts: { label: string; amount: number }[];
  total: number;
  companyName?: string;
  companyPhone?: string;
  /** 설정에 등록한 대표자명 */
  ownerName?: string;
  /** 이 견적 소유 업체의 도장 이미지 주소 — 없으면 (인) 으로 표시합니다 */
  stampUrl?: string | null;
  /** 현장 카드 결제 예약처럼 계좌 안내가 필요 없는 견적 */
  hideBank?: boolean;
}

export const PrintSheet = forwardRef<HTMLDivElement, PrintSheetProps>(function PrintSheet(
  { draft, rooms, parts, total, companyName = "", companyPhone, ownerName = "", stampUrl = null, hideBank = false },
  ref,
) {
  const [stampFailed, setStampFailed] = useState<string | null>(null);
  const company = companyName.trim();
  const owner = ownerName.trim();
  const hasDest = !!draft.toAddress?.trim();
  const { rows, vatIncluded } = printCostRows(draft, parts, total);
  const maleWorkers = Math.max(0, Math.floor(Number(draft.workers) || 0));
  const kitchenWorkers = Math.max(0, Math.floor(Number(draft.kitchenStaff) || 0));
  const workerText = [maleWorkers > 0 ? `남자 작업자 ${maleWorkers}명` : "", kitchenWorkers > 0 ? `주방 작업자 ${kitchenWorkers}명` : ""].filter(Boolean).join(" · ");
  const shownRooms = rooms
    .map((r) => ({ ...r, items: r.items.filter((it) => (Number(it.qty) || 0) > 0) }))
    .filter((r) => r.items.length > 0);
  const addedWork = (draft.options ?? []).filter((o) => o.enabled);
  const bank = { name: draft.bankName?.trim() ?? "", account: draft.bankAccount?.trim() ?? "", holder: draft.bankHolder?.trim() ?? "" };
  const hasBank = !hideBank && !!(bank.name || bank.account || bank.holder);
  const staffPhone = formatTel(draft.staffPhone?.trim() || companyPhone || "");
  const staffName = draft.staffName?.trim() ?? "";
  const storage = usesStorage(draft);
  const showStamp = !!stampUrl && stampFailed !== stampUrl;
  /** 이름이 비었거나 내부 번호가 그대로 들어온 품목은 번호 대신 「품목」으로 적습니다 */
  const itemName = (it: { id: string; name: string }) => (!it.name?.trim() || it.name === it.id ? "품목" : it.name);

  const info: [string, string][] = [
    ["고객명", draft.customerName?.trim() ? `${draft.customerName.trim()} 고객님` : "-"],
    ["연락처", draft.phone?.trim() ? formatTel(draft.phone) : "-"],
    ["이사일", draft.moveDate ? ymd(draft.moveDate) || "미정" : "미정"],
    ["시작 시간", draft.moveTime || "미정"],
    ["출발지 평수", draft.sizeTab?.trim() || "-"],
    ["도착지 평수", draft.toSizeTab?.trim() || "-"],
    ["이동 거리", hasDest ? routeDistanceText(draft, "-") : "-"],
    ["예상 이동시간", hasDest ? routeDurationText(draft, "-") : "-"],
  ];
  const extra = draft.houseLinked && draft.extraOrigin?.address ? draft.extraOrigin : null;
  const addresses: { label: string; value: string; sub: string }[] = [
    { label: extra ? houseLabel(activeHouseOf(draft)) : "출발지", value: `${draft.fromAddress ?? ""} ${draft.fromDetail || ""}`.trim(), sub: sideConditionText(draft, "from") },
    ...(extra ? [{ label: houseLabel(extra.id), value: `${extra.address} ${extra.detail ?? ""}`.trim(), sub: [extra.floor ? `${extra.floor}층` : "", extra.ladder ? "사다리차 사용" : extra.env].filter(Boolean).join(" · ") }] : []),
    ...(hasDest ? [{ label: "도착지", value: `${draft.toAddress} ${draft.toDetail || ""}`.trim(), sub: sideConditionText(draft, "to") }] : []),
  ].filter((a) => a.value);

  return (
    <div ref={ref} className="jpp-host" aria-hidden="true">
      <div className="jpp">
        <div className="jpp-bar" />
        <div className="jpp-head">
          <h1>{company ? `${company} 이사 견적서` : "이사 견적서"}</h1>
          {draft.sheetNo && <span className="jpp-no">{draft.sheetNo}</span>}
        </div>

        <div className="jpp-grid jpp-keep">
          {info.map(([label, value]) => (
            <div key={label} className="jpp-pair">
              <span className="jpp-th">{label}</span>
              <span className="jpp-td">{value}</span>
            </div>
          ))}
        </div>

        {addresses.map((a) => (
          <div key={a.label} className="jpp-row jpp-keep">
            <span className="jpp-row-label"><MapPin size={17} strokeWidth={2.2} />{a.label}</span>
            <span className="jpp-row-body">
              <span className="jpp-addr">{a.value}</span>
              {a.sub && <span className="jpp-sub">{a.sub}</span>}
            </span>
          </div>
        ))}

        <div className="jpp-grid jpp-keep">
          <div className="jpp-pair">
            <span className="jpp-th jpp-ico"><Truck size={17} strokeWidth={2.2} />차량</span>
            <span className="jpp-td">{printTruckText(draft)}</span>
          </div>
          <div className="jpp-pair">
            <span className="jpp-th jpp-ico"><Box size={17} strokeWidth={2.2} />이사 유형</span>
            <span className="jpp-td">{draft.moveType || "미정"}</span>
          </div>
          {workerText && (
            <div className="jpp-pair jpp-wide">
              <span className="jpp-th jpp-ico"><User size={17} strokeWidth={2.2} />작업 인원</span>
              <span className="jpp-td">{workerText}</span>
            </div>
          )}
          {storage && (
            <>
              <div className="jpp-pair">
                <span className="jpp-th">보관 기간</span>
                <span className="jpp-td">
                  {draft.storageStart ? ymd(draft.storageStart) : "-"} ~ {draft.storageEnd ? ymd(draft.storageEnd) : "-"}
                  {draft.storageStart && draft.storageEnd ? ` (총 ${Math.max(0, storageDays(draft.storageStart, draft.storageEnd))}일)` : ""}
                </span>
              </div>
              <div className="jpp-pair">
                <span className="jpp-th">하루 보관료</span>
                <span className="jpp-td">{printWon(Math.max(0, Number(draft.storageDaily) || 0))}</span>
              </div>
            </>
          )}
        </div>

        {draft.specialTerms?.trim() && (
          <div className="jpp-row jpp-keep">
            <span className="jpp-row-label">특약사항</span>
            <span className="jpp-row-body"><span className="jpp-note">{draft.specialTerms.trim()}</span></span>
          </div>
        )}
        {draft.memo?.trim() && (
          <div className="jpp-row jpp-keep">
            <span className="jpp-row-label">고객 메모</span>
            <span className="jpp-row-body"><span className="jpp-note">{draft.memo.trim()}</span></span>
          </div>
        )}

        {(shownRooms.length > 0 || addedWork.length > 0) && (
          <>
            <div className="jpp-sec">공간별 품목</div>
            {shownRooms.map((r) => (
              <div key={r.id || r.name} className="jpp-room jpp-keep">
                <span className="jpp-room-name">{r.name.replace(/^출발지 [12] · /, "")}</span>
                <span className="jpp-items">
                  {r.items.map((it) => (
                    <span key={it.id} className="jpp-item">
                      <span className="jpp-art">
                        <ItemArt id={it.id} name={itemName(it)} src={it.icon} size={38} />
                        {it.disposal && <DisposalX />}
                      </span>
                      <span className="jpp-item-text">
                        <span className="jpp-item-name">{itemName(it)}{it.disposal ? " (폐기)" : ""}</span>
                        <span className="jpp-item-qty">{it.qty}</span>
                      </span>
                    </span>
                  ))}
                </span>
              </div>
            ))}
            {addedWork.length > 0 && (
              <div className="jpp-room jpp-keep">
                <span className="jpp-room-name">추가 작업</span>
                <span className="jpp-items">
                  {addedWork.map((o) => (
                    <span key={o.id} className="jpp-item">
                      <span className="jpp-art"><OptionArt option={o} size={38} /></span>
                      <span className="jpp-item-text">
                        <span className="jpp-item-name">{o.name?.trim() || "추가 작업"}</span>
                        {o.separate && <span className="jpp-item-qty">별도</span>}
                      </span>
                    </span>
                  ))}
                </span>
              </div>
            )}
          </>
        )}

        {/* 비용 합계 · 입금 계좌 · 대표자 도장은 마지막 쪽에 함께 둡니다 */}
        <div className="jpp-keep">
          <div className="jpp-sec">비용 상세</div>
          <div className="jpp-cost">
            {rows.map((row) => (
              <div key={row.label} className="jpp-cost-row">
                <span>{row.label}</span>
                <span className="jpp-num">{row.text ?? printWon(row.amount ?? 0)}</span>
              </div>
            ))}
          </div>
          <div className="jpp-total">
            <span className="jpp-total-label">총 견적금액{vatIncluded && <small> (부가세 포함)</small>}</span>
            <span className="jpp-total-amount">{printWon(total)}</span>
          </div>
          {hasBank && (
            <div className="jpp-bank">
              <span className="jpp-bank-label">입금 계좌</span>
              <span className="jpp-bank-cell">{bank.name || "-"}</span>
              <span className="jpp-bank-cell jpp-num jpp-bank-account">{bank.account || "-"}</span>
              <span className="jpp-bank-cell">{bank.holder ? `예금주 ${bank.holder}` : "-"}</span>
            </div>
          )}
          {draft.sheetNote?.trim() && <p className="jpp-sheet-note">{draft.sheetNote.trim()}</p>}
          <div className="jpp-foot">
            <span className="jpp-staff">
              {[staffName ? `담당자 ${staffName}` : "", staffPhone].filter(Boolean).join(" · ")}
            </span>
            <span className="jpp-sign">
              <span className="jpp-sign-name">{[company, owner].filter(Boolean).join(" ")}</span>
              {showStamp ? (
                <img className="jpp-stamp" src={stampUrl ?? ""} alt="업체 도장" onError={() => setStampFailed(stampUrl)} />
              ) : (
                <span className="jpp-seal">(인)</span>
              )}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
});

/** 화면 밖(body 바로 아래)에 인쇄 양식을 그려 둡니다 — 화면 배치에는 영향을 주지 않습니다 */
export const PrintSheetPortal = forwardRef<HTMLDivElement, PrintSheetProps>(function PrintSheetPortal(props, ref) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(<PrintSheet ref={ref} {...props} />, document.body);
});
