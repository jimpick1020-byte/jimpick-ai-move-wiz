/**
 * 이사 전날 안내 자동 발송 시간대 (한국시간, 서비스 관리자 본인 업체만).
 *
 * 오후 1시에 보내고, 오후 6시에 못 나간 건만 한 번 더 집습니다.
 * 실제 차단은 데이터베이스 claim_move_reminders 가 같은 시간대로 합니다 — 함께 바꿔야 합니다.
 */
export const REMINDER_WINDOWS: readonly { start: number; end: number }[] = [
  { start: 13 * 60, end: 13 * 60 + 30 },
  { start: 18 * 60, end: 18 * 60 + 30 },
];

/** 한국시간 자정부터 지난 분(0~1439)이 자동 발송 시간대 안인지 */
export function reminderWindowOpen(kstMinutes: number): boolean {
  return REMINDER_WINDOWS.some((w) => kstMinutes >= w.start && kstMinutes < w.end);
}
