import { describe, expect, it } from "vitest";
import { calcEstimate, newEstimate, storageSettlement } from "./jimpick";
import { reminderScheduledAt } from "./reminder.server";

const base = () => ({ ...newEstimate(), moveType: "보관이사", storageStart: "2026-12-01", storageEnd: "2026-12-11", storageDaily: 20000 }) as ReturnType<typeof newEstimate>;

describe("보관료 최종 정산", () => {
  it("종료일 확정 전에는 첫 견적 합계에서 보관료를 빼고 0원이 아닌 미확정으로 둔다", () => {
    const e = base();
    const withFee = calcEstimate({ ...e, storageDeferred: false }).total;
    expect(calcEstimate(e).total).toBe(withFee - 200000);
    expect(storageSettlement(e).fee).toBeNull();
  });
  it("종료일 확정 후 보관료를 한 번만 더한다", () => {
    const e = base();
    const move = calcEstimate(e).total;
    const done = { ...e, storageEndConfirmed: true };
    expect(storageSettlement(done).fee).toBe(200000);
    expect(calcEstimate(done).total).toBe(move + 200000);
  });
  it("예전 견적(플래그 없음)은 이미 포함된 보관료를 그대로 둔다", () => {
    const e = { ...base(), storageDeferred: undefined } as unknown as ReturnType<typeof newEstimate>;
    const old = calcEstimate({ ...e, storageDeferred: false }).total;
    expect(calcEstimate(e).total).toBe(old);
  });
});

describe("이사 전날 안내 시각", () => {
  it("전날 한국시간 오후 1시", () => {
    expect(reminderScheduledAt("2026-12-20")).toBe("2026-12-19T04:00:00.000Z");
  });
});
