import { expect, test } from "vitest";
import { reminderWindowOpen } from "./reminder-window";

const at = (h: number, m: number) => h * 60 + m;

test("오후 1시와 오후 6시 시간대에만 자동 발송한다", () => {
  expect(reminderWindowOpen(at(13, 0))).toBe(true);
  expect(reminderWindowOpen(at(13, 10))).toBe(true);
  expect(reminderWindowOpen(at(18, 0))).toBe(true);
  expect(reminderWindowOpen(at(18, 10))).toBe(true);
});

test("그 밖의 시간에는 보내지 않는다", () => {
  expect(reminderWindowOpen(at(12, 59))).toBe(false);
  expect(reminderWindowOpen(at(13, 30))).toBe(false);
  expect(reminderWindowOpen(at(17, 59))).toBe(false);
  expect(reminderWindowOpen(at(18, 30))).toBe(false);
  expect(reminderWindowOpen(at(9, 0))).toBe(false);
});
