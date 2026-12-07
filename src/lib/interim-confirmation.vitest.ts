import { beforeEach, expect, test, vi } from "vitest";

const fake = vi.hoisted(() => ({ userId: "11111111-1111-4111-8111-111111111111", query: { select: vi.fn(), eq: vi.fn(), maybeSingle: vi.fn() }, supabase: { from: vi.fn(), rpc: vi.fn() } }));
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => {
  let validator: (input: unknown) => unknown = input => input;
  const chain = { middleware: () => chain, inputValidator: (fn: typeof validator) => { validator = fn; return chain; }, handler: (fn: (arg: unknown) => unknown) => async (args: { data: unknown }) => fn({ data: validator(args.data), context: { userId: fake.userId, supabase: fake.supabase } }) };
  return chain;
} }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
import { confirmOwnerInterim } from "./storage-payment.functions";
const receiptId = "33333333-3333-4333-8333-333333333333";
beforeEach(() => {
  vi.clearAllMocks();
  fake.query.select.mockReturnValue(fake.query); fake.query.eq.mockReturnValue(fake.query);
  fake.supabase.from.mockReturnValue(fake.query);
  fake.query.maybeSingle.mockResolvedValue({ data: { id: receiptId }, error: null });
  fake.supabase.rpc.mockResolvedValue({ data: { ok: true }, error: null });
});
test("existing receipt only: owner, estimate and interim linkage; supplied owner/amount ignored", async () => {
  await confirmOwnerInterim({ data: { estimateId: "test", receiptId, userId: "attacker", amount: 999999999 } as never });
  expect(fake.query.eq.mock.calls).toEqual([["id", receiptId], ["user_id", fake.userId], ["estimate_id", "test"], ["payment_kind", "interim"]]);
  expect(fake.supabase.rpc).toHaveBeenCalledExactlyOnceWith("confirm_payment_receipt", { _receipt_id: receiptId });
});
test("missing receipt cannot create a new payment", async () => {
  await expect(confirmOwnerInterim({ data: { estimateId: "test" } as never })).rejects.toThrow();
  expect(fake.supabase.rpc).not.toHaveBeenCalled();
});
test("foreign/mismatched/missing linked record fails before confirmation", async () => {
  fake.query.maybeSingle.mockResolvedValue({ data: null, error: null });
  expect(await confirmOwnerInterim({ data: { estimateId: "other", receiptId } })).toMatchObject({ ok: false });
  expect(fake.supabase.rpc).not.toHaveBeenCalled();
});
test("failed save does not report success and allows retry of the same receipt", async () => {
  fake.supabase.rpc.mockResolvedValueOnce({ data: null, error: { message: "failure" } });
  expect(await confirmOwnerInterim({ data: { estimateId: "test", receiptId } })).toMatchObject({ ok: false });
  expect(await confirmOwnerInterim({ data: { estimateId: "test", receiptId } })).toMatchObject({ ok: true });
});