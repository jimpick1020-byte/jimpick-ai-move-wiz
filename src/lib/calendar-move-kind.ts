import type { ReservationRow } from "./terms.functions";

/** 달력 칸 약칭. 저장된 이사 유형만 쓰며, 누락은 일반으로 추정하지 않습니다. */
export function moveKindShort(moveType: string | null | undefined): string {
  switch (moveType) {
    case "보관이사": return "보관";
    case "포장이사": return "포장";
    case "반포장이사": return "반포";
    case "일반이사": return "일반";
    case "사무실이사": return "사무";
    default: return "미정";
  }
}

export type MoveKindChip = { label: string; count: number; done: boolean };

/** 같은 날짜 일정을 종류별로 묶습니다. 모두 완료된 종류는 done=true. */
export function moveKindChips(rows: Pick<ReservationRow, "moveType">[], isDone: (i: number) => boolean): MoveKindChip[] {
  const order = ["보관", "포장", "반포", "일반", "사무", "미정"];
  const map = new Map<string, { count: number; open: number }>();
  rows.forEach((r, i) => {
    const k = moveKindShort(r.moveType);
    const v = map.get(k) ?? { count: 0, open: 0 };
    v.count += 1; if (!isDone(i)) v.open += 1;
    map.set(k, v);
  });
  return [...map.entries()].sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0])).map(([label, v]) => ({ label, count: v.count, done: v.open === 0 }));
}
