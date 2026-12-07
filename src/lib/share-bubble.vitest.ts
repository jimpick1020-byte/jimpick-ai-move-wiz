import { describe, expect, it } from "vitest";
import { shareBubbleText } from "./share-bubble";
import { moveKindChips } from "./calendar-move-kind";

describe("share bubble", () => {
  it("before/after consent", () => {
    expect(shareBubbleText({ accepted: false })).toMatch(/^견적서를 확인하고 동의해/);
    expect(shareBubbleText({ accepted: true })).toMatch(/^동의해 주셔서 감사/);
  });
  it("claim vs confirmed", () => {
    expect(shareBubbleText({ accepted: true, depositClaimPending: true })).toMatch(/^예약금 입금 알림이 접수/);
    expect(shareBubbleText({ accepted: true, depositPaid: 230000 })).toMatch(/^예약금 입금이 확인/);
    expect(shareBubbleText({ accepted: true, depositPaid: 230000, storage: true, interimPaid: 1000000 })).toMatch(/^중도금 입금이 확인/);
    expect(shareBubbleText({ accepted: true, depositPaid: 230000, storage: true, interimPaid: 1000000, balanceClaimPending: true })).toMatch(/^잔금 입금 알림이 접수/);
    expect(shareBubbleText({ accepted: true, depositPaid: 230000, balancePaid: 1258000 })).toMatch(/^잔금 입금이 확인/);
  });
  it("cancelled/refunded never thank for payment", () => {
    expect(shareBubbleText({ accepted: true, paymentStatus: "refunded", depositPaid: 230000, balancePaid: 1 })).toMatch(/^동의해 주셔서/);
  });
});

describe("calendar move kind", () => {
  it("groups and never assumes 일반", () => {
    const rows = [{ moveType: "포장이사" }, { moveType: "포장이사" }, { moveType: "보관이사" }, { moveType: null }];
    expect(moveKindChips(rows, (i) => i === 2)).toEqual([
      { label: "보관", count: 1, done: true }, { label: "포장", count: 2, done: false }, { label: "미정", count: 1, done: false },
    ]);
  });
});
