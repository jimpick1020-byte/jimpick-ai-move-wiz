import { describe, expect, it } from "vitest";
import { canSendTrialCode, normalizeMobile } from "./trial-phone";
import { computeEntitlement } from "./entitlement.functions";

const base = { plan: "free", status: "trialing", trial_started_at: null, trial_ends_at: new Date(0).toISOString(), current_period_start: new Date(0).toISOString(), current_period_end: new Date(0).toISOString(), created_at: new Date(0).toISOString() };

describe("trial phone verification", () => {
  it("new signups cannot use the app until the phone is verified", () => {
    const e = computeEntitlement({ ...base, trial_verification_required: true, trial_phone_verified_at: null }, false, Date.now());
    expect(e.allowed).toBe(false);
    expect(e.needsPhoneVerification).toBe(true);
  });
  it("verified trial runs until its saved end", () => {
    const now = Date.now();
    const e = computeEntitlement({ ...base, trial_verification_required: false, trial_phone_verified_at: new Date(now).toISOString(), trial_started_at: new Date(now).toISOString(), trial_ends_at: new Date(now + 10 * 86400000).toISOString() }, false, now);
    expect(e.state).toBe("trial");
    expect(e.trialDaysLeft).toBe(10);
  });
  it("existing accounts without the flag keep their trial", () => {
    const now = Date.now();
    const e = computeEntitlement({ ...base, trial_ends_at: new Date(now + 86400000).toISOString() }, false, now);
    expect(e.allowed).toBe(true);
  });
  it("limits code sends: 1 minute cooldown and 5 per day", () => {
    const now = 1_000_000_000;
    expect(canSendTrialCode([now - 30_000], now).ok).toBe(false);
    expect(canSendTrialCode([1, 2, 3, 4, 5].map((i) => now - i * 3600_000), now)).toEqual({ ok: false, reason: "daily" });
    expect(canSendTrialCode([now - 2 * 86400000], now).ok).toBe(true);
  });
  it("accepts only Korean mobile numbers", () => {
    expect(normalizeMobile("010-1234-5678")).toBe("01012345678");
    expect(normalizeMobile("02-123-4567")).toBeNull();
  });
});

import { isPushServiceUrl } from "./push-endpoint";
describe("push destinations", () => {
  it("only browser push services are accepted", () => {
    expect(isPushServiceUrl("https://fcm.googleapis.com/fcm/send/abc")).toBe(true);
    expect(isPushServiceUrl("https://web.push.apple.com/xyz")).toBe(true);
    expect(isPushServiceUrl("https://evil.example.com/hook")).toBe(false);
    expect(isPushServiceUrl("http://fcm.googleapis.com/x")).toBe(false);
  });
});
