/** 고객 견적서 하단 캐릭터 말풍선. 저장된 동의·입금 상태만 사용하고 가장 진행된 유효 단계를 고릅니다. */
export type BubbleInput = {
  accepted: boolean;
  paymentStatus?: string | null;
  depositPaid?: number;
  interimPaid?: number;
  balancePaid?: number;
  storage?: boolean;
  depositClaimPending?: boolean;
  interimClaimPending?: boolean;
  balanceClaimPending?: boolean;
};

const pendingText = (k: string) => `${k} 입금 알림이 접수되었습니다.\n알려 주셔서 감사합니다! 업체 확인을 기다려 주세요.`;

export function shareBubbleText(i: BubbleInput): string {
  const voided = i.paymentStatus === "canceled" || i.paymentStatus === "refunded";
  const dep = !voided && (i.depositPaid ?? 0) > 0;
  const mid = !voided && Boolean(i.storage) && (i.interimPaid ?? 0) > 0;
  const bal = !voided && ((i.balancePaid ?? 0) > 0 || i.paymentStatus === "completed");
  if (bal) return "잔금 입금이 확인되었습니다.\n이용해 주셔서 감사합니다!\n좋은 하루 보내시고, 늘 행복하세요!";
  if (!voided && i.balanceClaimPending) return pendingText("잔금");
  if (mid) return "중도금 입금이 확인되었습니다!\n남은 이사 일정도 정성껏 준비하겠습니다.";
  if (!voided && i.storage && i.interimClaimPending) return pendingText("중도금");
  if (dep) return "예약금 입금이 확인되었습니다!\n믿고 맡겨 주셔서 감사합니다.";
  if (!voided && i.depositClaimPending) return pendingText("예약금");
  if (i.accepted) return "동의해 주셔서 감사합니다!\n소중한 이사, 정성껏 준비하겠습니다.";
  return "견적서를 확인하고 동의해 주세요.\n기분 좋은 이사를 준비하겠습니다!";
}
