import { expect, test } from "vitest";
import { calcEstimate, newEstimate } from "./jimpick";
import { printCostRows, printFileName, printTruckText, printWon } from "./print-sheet-model";

test("운송비·사다리차·부가세를 한 번씩만 보여 주고 합계가 총액과 같다", () => {
  const draft = { ...newEstimate(), transportOverride: 1360000, ladderTo: true, ladderToPrice: 180000, vatAmount: 154000 };
  const { total, parts } = calcEstimate(draft);
  const { rows, vatIncluded } = printCostRows(draft, parts, total);
  expect(total).toBe(1694000);
  expect(rows).toEqual([
    { label: "기본 운송비", amount: 1360000 },
    { label: "사다리차 비용", amount: 180000 },
    { label: "부가세", amount: 154000 },
  ]);
  expect(vatIncluded).toBe(true);
  expect(rows.reduce((s, r) => s + (r.amount ?? 0), 0)).toBe(total);
});

test("부가세를 넣지 않은 견적에는 부가세 줄과 포함 표시가 없다", () => {
  const draft = { ...newEstimate(), transportOverride: 900000, discount: 50000 };
  const { total, parts } = calcEstimate(draft);
  const { rows, vatIncluded } = printCostRows(draft, parts, total);
  expect(vatIncluded).toBe(false);
  expect(rows).toEqual([{ label: "기본 운송비", amount: 900000 }, { label: "할인금액", amount: -50000 }]);
});

test("총액을 직접 고친 견적은 차액을 금액 조정으로 보여 합계가 맞는다", () => {
  const draft = { ...newEstimate(), transportOverride: 1000000, totalOverride: 950000 };
  const { total, parts } = calcEstimate(draft);
  const { rows } = printCostRows(draft, parts, total);
  expect(rows).toContainEqual({ label: "금액 조정", amount: -50000 });
  expect(rows.reduce((s, r) => s + (r.amount ?? 0), 0)).toBe(950000);
});

test("확정 전 보관료는 금액 대신 별도 정산으로 안내한다", () => {
  const draft = { ...newEstimate(), moveType: "보관이사" as const, transportOverride: 1900000, storageDeferred: true, storageStart: "2027-02-26", storageEnd: "2027-03-28", storageDaily: 3000 };
  const { total, parts } = calcEstimate(draft);
  const { rows } = printCostRows(draft, parts, total);
  expect(total).toBe(1900000);
  expect(rows).toContainEqual({ label: "보관료", text: "별도 정산 (보관 종료 후)" });
});

test("파일 이름·차량·금액 표기", () => {
  expect(printFileName("짐도리", "박수진", "2026-12-13")).toBe("짐도리_이사견적서_박수진_20261213");
  expect(printFileName("", "박/수진", "")).toBe("이사견적서_박수진");
  expect(printTruckText({ truck1t: 0, truck35t: 1, truck5t: 0 })).toBe("3.5톤 트럭 1대");
  expect(printTruckText({ truck1t: 2, truck35t: 0, truck5t: 1 })).toBe("1톤 트럭 2대 · 5톤 트럭 1대");
  expect(printWon(1694000)).toBe("1,694,000원");
  expect(printWon(-50000)).toBe("-50,000원");
});
