import { test } from "node:test";
import { strict as assert } from "node:assert";
import { homeReservationStageOf, homeReviewStages, homeInterimEligible, latestTermsByEstimate } from "./home-reservation-stage";

const balance = { amount: 200000, paymentKind: "balance", paymentMethod: "bank_transfer", status: "pending_review", source: "customer_claim", depositorName: "김호영" };
const storageBooking = { moveType: "보관이사", moveDate: "2026-12-31", depositPaid: 230000, paymentStatus: "deposit_paid" };
test("홈 중도금은 달력의 보관이사 예약금 실제 확인 후에만 표시", () => {
  assert.equal(homeInterimEligible(storageBooking, {}, null), true);
  assert.equal(homeInterimEligible(undefined, { depositPaid: 230000 }, null), false);
  assert.equal(homeInterimEligible({ ...storageBooking, depositPaid: 0 }, { paymentStatus: "deposit_paid" }, null), false);
  assert.equal(homeInterimEligible(storageBooking, { depositPaid: 0 }, null), false);
});
test("일반·반포장·포장·사무실·미정 일정은 중도금 카드 숨김", () => {
  for (const moveType of ["일반이사", "반포장이사", "포장이사", "사무실이사", null]) {
    assert.equal(homeInterimEligible({ ...storageBooking, moveType }, { depositPaid: 230000 }, null), false);
  }
});
test("선택 날짜 변경과 해제는 같은 달력 일정 기준으로 중도금 표시", () => {
  assert.equal(homeInterimEligible(storageBooking, {}, "2026-12-31"), true);
  assert.equal(homeInterimEligible(storageBooking, {}, "2026-12-30"), false);
  assert.equal(homeInterimEligible(storageBooking, {}, null), true);
});
test("중도금 대기 0건이어도 예약금 확인 보관이사는 표시하고 취소·환불은 숨김", () => {
  assert.equal(homeInterimEligible(storageBooking, {}, null), true);
  for (const paymentStatus of ["canceled", "cancelled", "refunded"]) {
    assert.equal(homeInterimEligible(storageBooking, { paymentStatus }, null), false);
  }
  assert.equal(homeInterimEligible(storageBooking, { contractCancelled: true }, null), false);
});
test("중도금 숫자와 목록은 예약금 확인된 보관 일정의 미확인 신고만 포함", () => {
  const receipt = { ...balance, paymentKind: "interim" };
  const candidates = [
    { estimateId: "storage", booking: storageBooking, depositPaid: 230000, paymentReceipts: [receipt] },
    { estimateId: "packing", booking: { ...storageBooking, moveType: "포장이사" }, depositPaid: 230000, paymentReceipts: [receipt] },
    { estimateId: "unconfirmed", booking: storageBooking, depositPaid: 0, paymentReceipts: [receipt] },
    { estimateId: "confirmed", booking: storageBooking, depositPaid: 230000, paymentReceipts: [{ ...receipt, status: "confirmed" }] },
  ];
  const list = candidates.filter(row => homeInterimEligible(row.booking, row, "2026-12-31") && homeReviewStages(row).includes("interim_waiting"));
  assert.equal(list.length, 1);
  assert.deepEqual(list.map(row => row.estimateId), ["storage"]);
});
test("동의 후 예약 요청만 있으면 입금 대기로 집계하지 않는다", () => {
  assert.equal(homeReservationStageOf({ acceptedAt: "2026-10-19", paymentStatus: "unpaid" }), "estimate_notice");
  assert.equal(homeReservationStageOf({ paymentStatus: "unpaid" }), "estimate_notice");
});
test("예약금 110000원 확인 뒤 잔금 200000원 신고는 잔금 대기", () => {
  assert.equal(homeReservationStageOf({ depositPaid: 110000, paymentStatus: "deposit_paid", paymentReceipts: [balance] }), "balance_waiting");
  assert.equal(homeReservationStageOf({ depositPaid: 110000, paymentStatus: "deposit_paid", paymentReceipts: [] }), "reservation_confirmed");
});
test("현금 카드와 확인된 잔금은 잔금 대기에서 제외", () => {
  for (const receipt of [{ ...balance, paymentMethod: "cash" }, { ...balance, paymentMethod: "card" }, { ...balance, status: "confirmed" }, { ...balance, amount: 0 }]) {
    assert.equal(homeReservationStageOf({ depositPaid: 110000, paymentStatus: "deposit_paid", paymentReceipts: [receipt] }), "reservation_confirmed");
  }
});
test("전액 결제는 잔금 대기에서 제거하여 완료로 분류", () => {
  assert.equal(homeReservationStageOf({ paymentStatus: "completed", paymentReceipts: [balance] }), "payment_completed");
});
test("은행 문자로 연결된 잔금 180,000원 확인 대기는 잔금 대기", () => {
  const sms = { ...balance, amount: 180000, source: "sms_paste" };
  assert.equal(homeReservationStageOf({ depositPaid: 20000, paymentStatus: "deposit_paid", paymentReceipts: [{ ...balance, paymentKind: "deposit", amount: 20000, status: "confirmed" }, sms] }), "balance_waiting");
});
test("은행 문자로 연결된 예약금 확인 대기는 입금 대기", () => {
  const sms = { ...balance, amount: 20000, paymentKind: "deposit", source: "sms_paste" };
  assert.equal(homeReservationStageOf({ paymentStatus: "unpaid", paymentReceipts: [sms] }), "deposit_waiting");
});
test("completed contract retains its stage but extra balance stays in the review queue", () => {
  assert.equal(homeReservationStageOf({ paymentStatus: "completed", paymentReceipts: [balance] }), "payment_completed");
  assert.deepEqual(homeReviewStages({ paymentStatus: "completed", paymentReceipts: [balance] }), ["balance_waiting"]);
});
test("both receipt kinds count in their own queue; short balance still needs review", () => {
  assert.deepEqual(homeReviewStages({ paymentReceipts: [balance, { ...balance, paymentKind: "deposit", amount: 100000 }] }), ["deposit_waiting", "balance_waiting"]);
});
test("confirmed/rejected and mere unpaid balances never count", () => {
  for (const status of ["confirmed", "rejected"]) assert.deepEqual(homeReviewStages({ paymentStatus: "partial", paymentReceipts: [{ ...balance, status }] }), []);
  assert.deepEqual(homeReviewStages({ paymentStatus: "deposit_paid", depositPaid: 100000 }), []);
});
test("cancelled and refunded contracts are excluded without modifying receipts", () => {
  for (const input of [{ contractCancelled: true }, { paymentStatus: "canceled" }, { paymentStatus: "refunded" }]) assert.deepEqual(homeReviewStages({ ...input, paymentReceipts: [balance] }), []);
});
test("one of multiple balances confirmed keeps review; last confirmed clears; new receipt restores", () => {
  const a = { ...balance, id: "a", status: "confirmed" };
  const b = { ...balance, id: "b" };
  assert.deepEqual(homeReviewStages({ paymentStatus: "partial", paymentReceipts: [a, b] }), ["balance_waiting"]);
  assert.deepEqual(homeReviewStages({ paymentStatus: "partial", paymentReceipts: [a, { ...b, status: "confirmed" }] }), []);
  assert.deepEqual(homeReviewStages({ paymentStatus: "partial", paymentReceipts: [a, { ...b, status: "confirmed" }, { ...balance, id: "c" }] }), ["balance_waiting"]);
});
test("latest version and unique estimate IDs drive both month and home queues", () => {
  const latest = { estimateId: "e", sheetVersion: 2, paymentReceipts: [balance] };
  const rows = latestTermsByEstimate([latest, { ...latest, paymentReceipts: [] }, { ...latest, sheetVersion: 1, paymentReceipts: [] }]);
  assert.deepEqual(rows, [latest]);
  assert.equal(rows.filter(r => homeReviewStages(r).includes("balance_waiting")).length, 1);
});