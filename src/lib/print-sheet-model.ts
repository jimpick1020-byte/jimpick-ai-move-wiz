/**
 * A4 인쇄·PDF 전용 견적서에 들어가는 값 정리.
 * 금액은 기존 계산 결과(parts·total)만 다시 나눠 보여 주고, 새로 계산하지 않습니다.
 */
import type { Estimate } from "./jimpick";

export interface PrintCostRow {
  label: string;
  /** 금액(원). text 가 있으면 금액 대신 그 글을 씁니다 */
  amount?: number;
  text?: string;
}

type Part = { label: string; amount: number };

const sumOf = (parts: Part[], test: (label: string) => boolean) =>
  parts.filter((p) => test(p.label)).reduce((s, p) => s + (Number(p.amount) || 0), 0);

/** 비용 상세 줄 — 해당하는 항목만, 합계가 총 견적금액과 같도록 맞춥니다 */
export function printCostRows(
  draft: Pick<Estimate, "discount" | "extraCharges">,
  parts: Part[],
  total: number,
): { rows: PrintCostRow[]; vatIncluded: boolean } {
  const extraLabels = new Set((draft.extraCharges ?? []).map((x) => x.label || "추가 항목"));
  const ADJUST = "할인·조정";
  const ladder = sumOf(parts, (l) => l === "사다리차 비용");
  const option = sumOf(parts, (l) => l === "옵션 비용");
  const storage = sumOf(parts, (l) => l === "보관료");
  const vat = Math.max(0, sumOf(parts, (l) => l === "부가세 별도"));
  const storagePending = parts.some((p) => p.label.startsWith("보관료 별도"));
  const adjustSaved = sumOf(parts, (l) => l === ADJUST);
  const extras = sumOf(parts, (l) => l !== ADJUST && extraLabels.has(l));
  const special = (l: string) =>
    ["사다리차 비용", "옵션 비용", "보관료", "부가세 별도", "폐기물 처리비", ADJUST].includes(l) ||
    l.startsWith("보관료 별도") ||
    extraLabels.has(l);
  const base = sumOf(parts, (l) => !special(l));
  const discount = Math.max(0, Number(draft.discount) || 0);
  const shown = base + ladder + option + storage + extras + adjustSaved - discount + vat;
  /** 총액을 직접 고친 견적은 차액을 「금액 조정」 한 줄로 보여 줘 합계가 어긋나지 않게 합니다 */
  const adjust = adjustSaved + (Math.round(total) - Math.round(shown));

  const rows: PrintCostRow[] = [];
  if (base) rows.push({ label: "기본 운송비", amount: base });
  if (ladder) rows.push({ label: "사다리차 비용", amount: ladder });
  if (option) rows.push({ label: "추가 작업 비용", amount: option });
  if (storage) rows.push({ label: "보관료", amount: storage });
  else if (storagePending) rows.push({ label: "보관료", text: "별도 정산 (보관 종료 후)" });
  if (extras) rows.push({ label: "기타 비용", amount: extras });
  if (discount) rows.push({ label: "할인금액", amount: -discount });
  if (adjust) rows.push({ label: "금액 조정", amount: adjust });
  if (vat) rows.push({ label: "부가세", amount: vat });
  return { rows, vatIncluded: vat > 0 };
}

/** 1,360,000원 · -50,000원 */
export function printWon(n: number): string {
  const v = Math.round(Number(n) || 0);
  return `${v < 0 ? "-" : ""}${Math.abs(v).toLocaleString("ko-KR")}원`;
}

/** 짐도리_이사견적서_박수진_20261213 (파일 이름에 쓸 수 없는 글자는 뺍니다) */
export function printFileName(company: string, customer: string, moveDate: string | number | null | undefined): string {
  const clean = (s: string) => s.replace(/[\\/:*?"<>|.\s]+/g, "").trim();
  let ymd = "";
  if (moveDate) {
    const m = typeof moveDate === "string" ? /^(\d{4})-(\d{2})-(\d{2})/.exec(moveDate) : null;
    if (m) ymd = `${m[1]}${m[2]}${m[3]}`;
    else {
      const d = new Date(moveDate);
      if (!Number.isNaN(d.getTime()))
        ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
    }
  }
  return [clean(company), "이사견적서", clean(customer), ymd].filter(Boolean).join("_");
}

/** 차량 종류와 대수 — 1톤 · 3.5톤 · 5톤 순서 */
export function printTruckText(d: Pick<Estimate, "truck1t" | "truck35t" | "truck5t">): string {
  const n = (v: unknown) => Math.max(0, Math.floor(Number(v) || 0));
  return [
    n(d.truck1t) > 0 ? `1톤 트럭 ${n(d.truck1t)}대` : "",
    n(d.truck35t) > 0 ? `3.5톤 트럭 ${n(d.truck35t)}대` : "",
    n(d.truck5t) > 0 ? `5톤 트럭 ${n(d.truck5t)}대` : "",
  ].filter(Boolean).join(" · ") || "미정";
}
