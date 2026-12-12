/**
 * 이사화물 표준약관 발송·동의 기록.
 *
 *  - publishEstimateTerms : 업체가 문자를 보낼 때, 어떤 약관을 어떤 견적에 보냈는지 남깁니다.
 *  - getTermsLink         : 고객이 링크를 열 때, 보안 토큰으로 약관 정보와 동의 여부를 읽습니다.
 *  - acceptTerms          : 고객이 확인란을 선택하고 예약을 확정할 때, 동의 기록을 남깁니다.
 *
 * 동의 기록에는 그때의 약관 원문(스냅샷)을 함께 저장해서,
 * 약관이 나중에 바뀌어도 고객이 동의한 내용이 그대로 남습니다.
 */
import { createServerFn } from "@tanstack/react-start";
import { formatTel } from "./format-input";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireActiveEntitlement } from "@/lib/entitlement.functions";
import { z } from "zod";
import { saveTermsWithStableToken } from "./terms-publish";
import { loadEstimatePayments } from "./estimate-payment";
import { latestTermsByEstimate } from "./home-reservation-stage";
import { calcDeposit } from "./deposit-rule";

export interface TermsLinkInfo {
  reservationPaymentChoice?: string | null;
  cardRequestedAt?: string | null;
  cardConfirmedAt?: string | null;
  ok: boolean;
  error?: string;
  estimateId?: string;
  customerName?: string;
  moveDate?: string | null;
  total?: number;
  contactPhone?: string | null;
  /** 설정에 저장된 현재 상호명 */
  companyName?: string | null;
  /** 설정에 저장된 대표자명 (인쇄용 견적서 서명란) */
  ownerName?: string | null;
  /** 견적 소유 업체의 도장 이미지를 잠깐 볼 수 있는 주소 (없으면 null) */
  stampUrl?: string | null;
  termsName?: string;
  termsVersion?: string;
  termsEffectiveAt?: string | null;
  sheetNo?: string | null;
  sheetVersion?: number;
  sentAt?: string | null;
  /** 이미 동의했으면 그 일시 */
  acceptedAt?: string | null;
  acceptMethod?: string | null;
  /** 보낼 때의 견적서 원본(JSON 글). 고객 화면에 그대로 그립니다 */
  sheetSnapshot?: string | null;
  /** 실제로 입금 확인된 예약금 (원). 확인되지 않은 입금은 들어가지 않습니다 */
  depositPaid?: number;
  /** 확인된 잔금 (원) */
  balancePaid?: number;
  interimPaid?: number;
  plannedInterim?: number;
  storageOriginCompletedAt?: string | null;
  interimClaimPending?: boolean;
  canClaimInterim?: boolean;
  /** 실제 저장된 결제 상태 */
  paymentStatus?: string;
  /** 예약금 입금이 확인된 일시 */
  depositPaidAt?: string | null;
  /** 고객이 「입금했습니다」를 눌렀고 사장님이 아직 확인하지 않은 상태인지 (서버 기록 기준) */
  depositClaimPending?: boolean;
  /** 고객 잔금 입금 신고가 업체 확인 대기 중인지 (서버 기록 기준, 예약금 신고와 별도) */
  balanceClaimPending?: boolean;
  /** 서버가 판단한 고객 잔금 신고 가능 여부 (취소·구버전·완료·업체 보기는 false) */
  canClaimBalance?: boolean;
  /** 업체·관리자 로그인 기기라서 고객용 링크를 거부했는지 */
  staffBlocked?: boolean;
}

/** 업체가 견적서·약관 문자를 보낼 때 기록합니다 */
export const publishEstimateTerms = createServerFn({ method: "POST" })
  .middleware([requireActiveEntitlement])
  .inputValidator((d: unknown) =>
    z
      .object({
        estimateId: z.string().min(1).max(80),
        sheetNo: z.string().max(80).optional(),
        sheetVersion: z.number().int().min(1).max(999).default(1),
        customerName: z.string().max(80).default(""),
        moveDate: z.string().max(40).optional(),
        total: z.number().int().min(0).max(1_000_000_000).default(0),
        contactPhone: z.string().max(40).optional(),
        /** 문자에 적는 업체 연락처 (문의처) */
        companyPhone: z.string().max(40).optional(),
        termsName: z.string().min(1).max(120),
        termsVersion: z.string().min(1).max(40),
        termsEffectiveAt: z.string().max(20).optional(),
        accessToken: z.string().min(8).max(80),
        sentAt: z.number().optional(),
        sentMsgId: z.string().max(80).optional(),
        /** 보낼 때의 견적서 원본(JSON 글) — 고객 화면에 그대로 보여 줍니다 */
        sheetSnapshot: z.string().max(300_000).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }): Promise<{ ok: boolean; error?: string; accessToken?: string }> => {
    const { data: saved, error, token } = await saveTermsWithStableToken({
      // 새 링크 주소는 서버가 무작위로 만듭니다(기존 링크는 그대로 유지).
      token: crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "").slice(0, 8),
      existingToken: async () => {
        const { data: existing, error: readError } = await context.supabase
          .from("estimate_terms")
          .select("access_token")
          .eq("user_id", context.userId)
          .eq("estimate_id", data.estimateId)
          .eq("sheet_version", data.sheetVersion)
          .maybeSingle();
        if (readError) throw new Error("견적서 연결 정보를 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.");
        return existing?.access_token ?? null;
      },
      freshToken: () => crypto.randomUUID().replaceAll("-", ""),
      save: async (accessToken) => await context.supabase
      .from("estimate_terms")
      .upsert(
        {
          user_id: context.userId,
          estimate_id: data.estimateId,
          sheet_no: data.sheetNo ?? null,
          sheet_version: data.sheetVersion,
          customer_name: data.customerName,
          move_date: data.moveDate ?? null,
          total: data.total,
          contact_phone: data.contactPhone == null ? null : formatTel(data.contactPhone),
          company_phone: data.companyPhone == null ? null : formatTel(data.companyPhone),
          terms_name: data.termsName,
          terms_version: data.termsVersion,
          terms_effective_at: data.termsEffectiveAt ?? null,
          access_token: accessToken,
          sent_at: new Date(data.sentAt ?? Date.now()).toISOString(),
          sent_msg_id: data.sentMsgId ?? null,
          sheet_snapshot: data.sheetSnapshot ?? null,
        },
        { onConflict: "user_id,estimate_id,sheet_version" },
      )
      .select("id")
      .maybeSingle(),
    });
    if (error) {
      console.error("[publishEstimateTerms]", error.message);
      return { ok: false, error: "약관 발송 기록을 저장하지 못했습니다." };
    }
    // 이미 예약이 확정된 견적이면, 바뀐 이사 날짜로 전날 안내 문자를 다시 예약합니다
    const savedId = (saved as { id?: string } | null)?.id;
    if (savedId) {
      try {
        const { syncMoveReminder } = await import("./reminder.server");
        await syncMoveReminder(savedId);
      } catch (e) {
        console.error(
          "[publishEstimateTerms] 안내 문자 재예약 실패",
          e instanceof Error ? e.message : e,
        );
      }
    }
    return { ok: true, accessToken: token };
  });

/** 고객용 — 보안 토큰으로 약관 정보와 동의 여부를 읽습니다 */
export const getTermsLink = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ token: z.string().min(8).max(80), ownerView: z.boolean().optional() }).parse(d),
  )
  .handler(async ({ data }): Promise<TermsLinkInfo> => {
    const guard = await import("./customer-link-guard.server");
    const signedIn = await guard.signedInAccountId();
    // 로그인 계정은 「완료 보관함 → 견적서 보기」(ownerView)로만, 그리고 본인 업체 견적 또는 서비스 관리자만 봅니다.
    if (signedIn && !data.ownerView) return { ok: false, staffBlocked: true, error: guard.STAFF_BLOCK_MESSAGE };
    if (!signedIn && data.ownerView) return { ok: false, error: "로그인 후 확인해 주세요." };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: tokenRow, error } = await supabaseAdmin
      .from("estimate_terms")
      .select(
         "id, user_id, estimate_id, customer_name, move_date, total, contact_phone, company_phone, terms_name, terms_version, terms_effective_at, sheet_no, sheet_version, sent_at, sheet_snapshot, deposit_paid, deposit_paid_at, balance_paid, payment_status, reservation_payment_choice, card_requested_at, card_confirmed_at, contract_status, created_at, deleted_at",
      )
      .eq("access_token", data.token)
      .maybeSingle();
    if (error) {
      console.error("[getTermsLink]", error.message);
      return { ok: false, error: "약관 정보를 불러오지 못했습니다." };
    }
    if (!tokenRow) return { ok: false, error: "링크가 만료되었거나 잘못된 주소입니다." };
    // Validate the original token before resolving the latest same-owner estimate.
    const { data: latestRow, error: latestError } = await supabaseAdmin.from("estimate_terms")
      .select("*").eq("user_id", tokenRow.user_id).eq("estimate_id", tokenRow.estimate_id)
      .is("deleted_at", null).order("sheet_version", { ascending: false }).order("created_at", { ascending: false }).limit(1).maybeSingle();
    if (latestError || !latestRow || tokenRow.deleted_at) return { ok: false, error: "견적서를 불러오지 못했습니다." };
    const payments = await loadEstimatePayments(supabaseAdmin, tokenRow.user_id, [tokenRow.estimate_id]);
    const money = payments.get(tokenRow.estimate_id);
    if (!money) return { ok: false, error: "확인된 입금 금액을 불러오지 못했습니다." };
    const row = { ...latestRow, ...money };
    if (signedIn) {
      let allowed = (row as { user_id?: string }).user_id === signedIn;
      if (!allowed) {
        const { data: isAdmin } = await supabaseAdmin.rpc("is_super_admin", { _user_id: signedIn });
        allowed = isAdmin === true;
      }
      if (!allowed) return { ok: false, staffBlocked: true, error: guard.STAFF_BLOCK_MESSAGE };
    }
    // 삭제된 계약의 고객용 링크는 더 이상 열리지 않습니다.
    if ((row as { deleted_at?: string | null }).deleted_at)
      return { ok: false, error: "삭제된 견적서입니다. 업체에 문의해 주세요." };

    const { data: acc } = await supabaseAdmin
      .from("terms_acceptances")
      .select("accepted_at, accept_method")
      .eq("estimate_terms_id", tokenRow.id)
      .maybeSingle();

    // 공유 견적서도 설정에서 바꾼 최신 상호명을 즉시 사용합니다.
    // 보안 토큰으로 확인된 견적 소유자의 프로필 한 건만 읽습니다.
    const { data: profile } = await supabaseAdmin
      .from("profiles")
       .select("company_name, phone, owner_name, stamp_path")
      .eq("id", (row as { user_id?: string }).user_id ?? "")
      .maybeSingle();
    // 도장은 토큰으로 확인한 견적 소유 업체 폴더의 파일만, 짧게 유효한 주소로 내려 줍니다.
    let stampUrl: string | null = null;
    {
      const ownerId = String((row as { user_id?: string }).user_id ?? "");
      const stampPath = profile?.stamp_path?.trim() ?? "";
      if (ownerId && stampPath.startsWith(`${ownerId}/stamp_`)) {
        const { data: signed } = await supabaseAdmin.storage.from("business-docs").createSignedUrl(stampPath, 6 * 60 * 60);
        stampUrl = signed?.signedUrl ?? null;
      }
    }

    // 고객이 「입금했습니다」를 누른 기록 — 서버에 저장된 실제 기록만 봅니다.
    // 새로고침해도 이 기록으로 「입금 확인 대기」 상태가 그대로 유지됩니다.
    let depositClaimPending = false;
    let balanceClaimPending = false;
    let interimClaimPending = false;
    {
      const { data: claims } = await supabaseAdmin
        .from("deposit_records")
        .select("id, status, payment_kind")
        .eq("user_id", (row as { user_id?: string }).user_id ?? "")
        .eq("estimate_id", (row as { estimate_id?: string }).estimate_id ?? "")
        .eq("source", "customer_claim")
        .eq("status", "pending_review")
        .limit(20);
      // 종류별로 나눠 예전 예약금 신고가 잔금 신고를 막지 않게 합니다.
      depositClaimPending = (claims ?? []).some((c) => (c as { payment_kind?: string | null }).payment_kind === "deposit");
    }
    {
      // 잔금은 은행 문자·직접 등록·고객 신고 어느 경로든 실제 확인 대기 기록이 있으면 대기입니다.
      const { data: pendingBal } = await supabaseAdmin
        .from("deposit_records")
        .select("id")
        .eq("user_id", (row as { user_id?: string }).user_id ?? "")
        .eq("estimate_id", (row as { estimate_id?: string }).estimate_id ?? "")
        .eq("payment_kind", "balance")
        .eq("status", "pending_review")
        .gt("amount", 0)
        .limit(1);
      balanceClaimPending = (pendingBal ?? []).length > 0;
    }

    const { data: interimPending } = await supabaseAdmin.from("deposit_records").select("id").eq("user_id", row.user_id).eq("estimate_id", row.estimate_id).eq("payment_kind", "interim").eq("status", "pending_review").gt("amount", 0).limit(1);
    interimClaimPending = Boolean(interimPending?.length);
    const interimPaid = Number(money.interim_paid ?? 0);
    const plannedInterim = Number(money.planned_interim ?? 0);
    const interimDue = Math.min(Math.max(0, plannedInterim - interimPaid), Math.max(0, money.total - money.deposit_paid - money.balance_paid - interimPaid));
    const canClaimInterim = !data.ownerView && !signedIn && Boolean(money.storage_origin_completed_at) && money.deposit_paid > 0 && interimDue > 0 && row.contract_status !== "cancelled" && row.reservation_payment_choice !== "onsite_card" && !["completed", "canceled", "refunded"].includes(money.payment_status);
    let canClaimBalance = false;
    if (!data.ownerView && !signedIn) {
      const r = row as { user_id?: string; estimate_id?: string; id?: string; total?: number | null; deposit_paid?: number | null; balance_paid?: number | null; payment_status?: string | null; contract_status?: string | null };
      const { data: latest } = await supabaseAdmin
        .from("estimate_terms")
        .select("id")
        .eq("user_id", r.user_id ?? "")
        .eq("estimate_id", r.estimate_id ?? "")
        .is("deleted_at", null)
        .order("sheet_version", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      const due = Math.max(0, Number(r.total ?? 0) - Number(r.deposit_paid ?? 0) - Number(r.balance_paid ?? 0) - interimPaid);
      canClaimBalance =
        (latest as { id?: string } | null)?.id === r.id &&
        String(r.contract_status ?? "active") !== "cancelled" &&
        !["completed", "canceled", "refunded"].includes(String(r.payment_status ?? "")) &&
        Number(r.deposit_paid ?? 0) > 0 &&
        due > 0 && interimDue <= 0;
    }

    // 고객 이름은 계약에 저장된 최신 이름이 정답입니다.
    // 보낼 때 저장한 견적서 원본(스냅샷)의 이름도 최신 이름으로 맞춰 보여 줍니다.
    let snapshot = (row as { sheet_snapshot?: string | null }).sheet_snapshot ?? null;
    const latestName = String(row.customer_name ?? "").trim();
    const latestDate = String(row.move_date ?? "").slice(0, 10);
    if (snapshot) {
      try {
        const snap = JSON.parse(snapshot) as { draft?: Record<string, unknown> };
        if (snap?.draft && typeof snap.draft === "object") {
          if (latestName) snap.draft["customerName"] = latestName;
          // 이사일이 바뀌면 견적서 원본(스냅샷)도 새 날짜로 맞춰 보여 줍니다.
          if (latestDate) snap.draft["moveDate"] = latestDate;
          snap.draft["deposit"] = calcDeposit(money.total);
          // 이동 거리·예상 이동시간은 최신 저장본 값을 씁니다 (업체·작업자 화면과 같은 값).
          const { latestSavedRoute } = await import("./route-latest.server");
          const route = await latestSavedRoute(String((row as { user_id?: string }).user_id ?? ""), String((row as { estimate_id?: string }).estimate_id ?? ""));
          if (route) Object.assign(snap.draft, route);
          snapshot = JSON.stringify(snap);
        }
      } catch {
        /* 스냅샷이 깨졌으면 원본을 그대로 씁니다 */
      }
    }

    // 공유 품목 이름·그림 — 항상 행별로 정리하고, 선택한 품목만 공개합니다.
    // 카탈로그 보완은 토큰으로 확인한 견적 소유 업체(user_id)의 일반 품목·선택 ID만 읽습니다.
    if (snapshot) {
      try {
        const repair = await import("./shared-item-repair");
        const { builtinItemOf } = await import("./shared-item-builtin");
        const snap = JSON.parse(snapshot);
        const ownerId = String((row as { user_id?: string }).user_id ?? "");
        const ids = repair.idsNeedingCatalog(snap, builtinItemOf);
        const rows = await repair.loadOwnerCatalogRows(async (owner, part) => {
          const { data: found, error: lookupError } = await supabaseAdmin
            .from("item_icons")
            .select("id, item_id, display_name, requested_name, original_name, name, status, active, image_path, storage_path")
            .eq("user_id", owner)
            .eq("customer_only", false)
            .in("item_id", part)
            .order("updated_at", { ascending: false });
          if (lookupError) throw new Error(lookupError.message);
          return (found ?? []) as import("./shared-item-repair").CatalogRow[];
        }, ownerId, ids);
        snapshot = JSON.stringify(repair.compactSharedSnapshot(snap, rows, builtinItemOf));
      } catch (e) {
        console.error("[getTermsLink] item repair", e instanceof Error ? e.message : e);
      }
    }

    return {
      ok: true,
      reservationPaymentChoice: row.reservation_payment_choice,
      cardRequestedAt: row.card_requested_at,
      cardConfirmedAt: row.card_confirmed_at,
      estimateId: row.estimate_id,
      customerName: row.customer_name,
      moveDate: row.move_date,
      total: row.total,
      // 문의하기는 고객 번호가 아니라 지금 업체 연락처로 연결합니다
      // 업체 연락처가 없을 때만 관리자 공통번호를 씁니다
      // 견적서 소유 업체의 설정 연락처만 씁니다. 관리자 번호로 대체하지 않습니다.
      contactPhone: profile?.phone?.trim() || "",
      companyName: profile?.company_name?.trim() || null,
      ownerName: profile?.owner_name?.trim() || null,
      stampUrl,
      termsName: row.terms_name,
      termsVersion: row.terms_version,
      termsEffectiveAt: row.terms_effective_at,
      sheetNo: row.sheet_no,
      sheetVersion: row.sheet_version,
      sentAt: row.sent_at,
      acceptedAt: acc?.accepted_at ?? null,
      acceptMethod: acc?.accept_method ?? null,
      sheetSnapshot: snapshot,
      depositPaid: Number((row as { deposit_paid?: number | null }).deposit_paid ?? 0) || 0,
      depositPaidAt: (row as { deposit_paid_at?: string | null }).deposit_paid_at ?? null,
      balancePaid: Number((row as { balance_paid?: number | null }).balance_paid ?? 0) || 0,
      paymentStatus: String((row as { payment_status?: string | null }).payment_status ?? "unpaid"),
      interimPaid, plannedInterim, storageOriginCompletedAt: money.storage_origin_completed_at ?? null, interimClaimPending, canClaimInterim,
      depositClaimPending,
      balanceClaimPending,
      canClaimBalance,
    };
  });

/** 고객용 — 약관 동의와 예약 요청을 기록합니다 */
export const acceptTerms = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        token: z.string().min(8).max(80),
        termsSnapshot: z.string().min(10).max(200_000),
        /** 동의한 그 순간의 견적서 (나중에 견적서를 고쳐도 이건 그대로 남습니다) */
        estimateSnapshot: z.string().max(200_000).optional(),
        reservationPaymentChoice: z.enum(["bank_transfer", "onsite_card"]).default("bank_transfer"),
        acceptMethod: z.string().max(60).default("web_checkbox"),
      })
      .parse(d),
  )
  .handler(
    async ({
      data,
    }): Promise<{ ok: boolean; acceptedAt?: string; error?: string; full?: boolean; staffBlocked?: boolean }> => {
      const guard = await import("./customer-link-guard.server");
      if (await guard.signedInAccountId()) return { ok: false, staffBlocked: true, error: guard.STAFF_BLOCK_MESSAGE };
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: row, error } = await supabaseAdmin
        .from("estimate_terms")
        .select("id, deleted_at")
        .eq("access_token", data.token)
        .maybeSingle();
      if (error || !row) {
        return { ok: false, error: "링크가 만료되었거나 잘못된 주소입니다." };
      }
      if ((row as { deleted_at?: string | null }).deleted_at) {
        return { ok: false, error: "삭제된 견적서입니다. 업체에 문의해 주세요." };
      }

      // 고객이 어떤 기기로 눌렀는지 남깁니다 (접속 정보). 없으면 빈 값으로 둡니다.
      let userAgent = "";
      try {
        const { getRequest } = await import("@tanstack/react-start/server");
        userAgent = (getRequest()?.headers.get("user-agent") ?? "").slice(0, 300);
      } catch {
        /* 헤더를 못 읽어도 동의 기록은 남깁니다 */
      }

      // 하루 확정 예약 2건 상한은 데이터베이스 함수에서 원자적으로 확인합니다.
      // (같은 업체·같은 이사 날짜를 잠근 뒤 세고, 2건이면 저장하지 않습니다)
      const { data: res, error: rpcErr } = await supabaseAdmin.rpc("request_reservation_payment", {
        _choice: data.reservationPaymentChoice,
        _terms_id: (row as { id: string }).id,
        _terms_snapshot: data.termsSnapshot,
        _estimate_snapshot: data.estimateSnapshot ?? null,
        _accept_method: data.acceptMethod,
        _token_hint: data.token.slice(-6),
        _user_agent: userAgent || null,
      } as never);
      if (rpcErr) {
        console.error("[acceptTerms]", rpcErr.message);
        return { ok: false, error: "동의 기록을 저장하지 못했습니다." };
      }
      const out = (res ?? {}) as {
        ok?: boolean;
        reason?: string;
        duplicate?: boolean;
        accepted_at?: string;
        move_date?: string;
      };
      if (!out.ok) {
        if (out.reason === "full") {
          return {
            ok: false,
            full: true,
            error:
              "해당 날짜는 예약이 마감되었습니다(하루 2건). 업체에 문의해 다른 날짜로 변경해 주세요.",
          };
        }
        return { ok: false, error: (res as { error?: string })?.error ?? "링크가 만료되었거나 잘못된 주소입니다." };
      }

      const acceptedAt = out.accepted_at ?? new Date().toISOString();
      const rowId = (row as { id: string }).id;
      await supabaseAdmin.from("estimate_terms").update({ viewed_at: acceptedAt }).eq("id", rowId);

      // 이미 확정된 건을 다시 누른 경우에는 알림·예약을 다시 만들지 않습니다.
      if (out.duplicate) return { ok: true, acceptedAt };

      // 예약 요청 저장이 성공한 뒤에만 사장님에게 알림 문자를 보냅니다.
      // 문자가 실패해도 고객 동의·예약 요청 기록은 그대로 둡니다.
      if (data.reservationPaymentChoice !== "onsite_card") await notifyManager(data.token);

      return { ok: true, acceptedAt };
    },
  );

/**
 * 사장님 예약확정 알림 문자를 요청합니다.
 *
 * 문자 보내는 열쇠(알리고 키·중계 비밀값)는 발송 서버에만 있고,
 * 이 함수는 「이 보안 링크의 예약이 확정됐다」만 알려 줍니다.
 * 같은 견적·같은 차수는 발송 서버가 한 번만 보냅니다.
 */
async function notifyManager(token: string): Promise<void> {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!url || !key) {
    console.error("[notifyManager] 발송 서버 설정이 없어 사장님 알림을 보내지 못했습니다.");
    return;
  }
  // 서버 확인값을 함께 보냅니다 — 열쇠가 바뀌어도 발송 서버가 우리 서버를 알아봅니다
  const serverSecret = (process.env["JIMPICK_PROXY_SECRET"] ?? "").trim();
  try {
    const r = await fetch(`${url.replace(/\/$/, "")}/functions/v1/send-estimate-sms`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: key,
        Authorization: `Bearer ${key}`,
        ...(serverSecret ? { "x-jimpick-server": serverSecret } : {}),
      },
      body: JSON.stringify({ mode: "manager_notify", token }),
    });
    if (!r.ok) {
      const body = await r.text().catch(() => "");
      console.error("[notifyManager] 실패", r.status, body.slice(0, 300));
    }
  } catch (e) {
    console.error("[notifyManager] 연결 오류", e instanceof Error ? e.message : e);
  }
}

export interface ManagerNoticeRow {
  estimateId: string;
  status: string;
  toMasked: string;
  msgId: string | null;
  sentAt: string | null;
  failedAt: string | null;
  errorMessage: string | null;
}

/** 관리자·업체용 — 사장님 예약확정 알림 발송 기록 */
export const getManagerNotices = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ ok: boolean; rows: ManagerNoticeRow[] }> => {
    const { data, error } = await context.supabase
      .from("estimate_deliveries")
      .select(
        "estimate_id, status, to_masked, provider_message_id, sent_at, failed_at, error_message",
      )
      .eq("user_id", context.userId)
      .eq("delivery_method", "manager_notification")
      .order("requested_at", { ascending: false })
      .limit(300);
    if (error || !data) {
      if (error) console.error("[getManagerNotices]", error.message);
      return { ok: false, rows: [] };
    }
    return {
      ok: true,
      rows: data.map((d) => ({
        estimateId: String(d.estimate_id ?? ""),
        status: String(d.status ?? ""),
        toMasked: String(d.to_masked ?? ""),
        msgId: d.provider_message_id ?? null,
        sentAt: d.sent_at ?? null,
        failedAt: d.failed_at ?? null,
        errorMessage: d.error_message ?? null,
      })),
    };
  });

/**
 * 사장님이 견적 상세에서 금액을 고치면, 이미 발송된 견적서의 총액도 함께 맞춥니다.
 *
 *  · 견적 내역 카드의 예약금·잔금 계산은 estimate_terms.total을 기준으로 하므로,
 *    이 값을 함께 고치지 않으면 잔금이 옛 금액으로 남습니다.
 *  · 값이 같으면 아무것도 바꾸지 않습니다(불필요한 저장을 막음).
 *  · 삭제된(deleted_at) 기록과 타 업체(user_id) 기록은 절대 건드리지 않습니다.
 */
/** 총액이 화면 값과 다른 견적서 기록의 id만 골라 냅니다 (값이 같은 기록은 건드리지 않음) */
export function staleTermTotalIds(
  rows: { id: string; total: number | null }[],
  total: number,
): string[] {
  return rows.filter((r) => Number(r.total ?? 0) !== total).map((r) => r.id);
}

/**
 * 사장님이 최종 총액을 직접 조정할 때: 작성본(총액·totalOverride·견적서 원본 항목)과
 * 최신 고객 견적서를 한 번에 저장합니다. 품목 단가는 다시 계산하지 않고 「할인·조정」 차액만 더합니다.
 * expectedTotal 이 서버 최신 금액과 다르면 저장하지 않습니다(경쟁 수정 보호).
 */
export const updateEstimateTotal = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        estimateId: z.string().min(1).max(80),
        total: z.number().int().min(1).max(1_000_000_000),
        expectedTotal: z.number().int().min(0).max(1_000_000_000),
        revision: z.number().int().positive(),
      })
      .parse(d),
  )
  .handler(
    async ({ data, context }): Promise<{ ok: boolean; changed: boolean; stale?: boolean; payload?: string; error?: string }> => {
      const { data: res, error } = await context.supabase.rpc("adjust_estimate_total", {
        p_estimate_id: data.estimateId, p_total: data.total, p_expected_total: data.expectedTotal, p_revision: data.revision,
      });
      if (error) {
        console.error("[updateEstimateTotal]", error.code);
        return { ok: false, changed: false, error: "견적 금액을 저장하지 못했습니다. 다시 열어 확인해 주세요." };
      }
      const r = res as { ok?: boolean; changed?: boolean; stale?: boolean; error?: string; payload?: unknown };
      if (!r?.ok) return { ok: false, changed: false, stale: !!r?.stale, error: r?.error ?? "견적 금액을 저장하지 못했습니다." };
      return { ok: true, changed: !!r.changed, payload: JSON.stringify(r.payload) };
    },
  );

export interface TermsStatusRow {
  termsId?: string;
  reservationPaymentChoice?: string | null;
  cardRequestedAt?: string | null;
  cardConfirmedAt?: string | null;
  estimateId: string;
  /** 보낸 견적서 차수 */
  sheetVersion: number;
  /** 보낸 약관 버전 */
  termsVersion: string;
  sentAt: string | null;
  viewedAt: string | null;
  acceptedAt: string | null;
  acceptMethod: string | null;
  /** 고객이 실제로 동의한 견적서 차수 (동의 전에는 null) */
  acceptedSheetVersion: number | null;
  /** 고객이 실제로 동의한 약관 버전 (동의 전에는 null) */
  acceptedTermsVersion: string | null;
  /** 예약 요청 상태 (동의 전에는 null, 고객 요청은 requested) */
  reservationStatus: string | null;
  /** 고객이 링크를 처음 연 일시 */
  firstViewedAt: string | null;
  /** 고객이 가장 최근에 연 일시 */
  lastViewedAt: string | null;
  /** 고객이 링크를 연 횟수 */
  viewCount: number;
  /** 고객이 약관 전문을 본 일시 */
  termsViewedAt: string | null;
  /** 견적 총액 */
  total: number;
  /** 입금 확인된 예약금 */
  depositPaid: number;
  /** 입금 확인된 잔금 */
  balancePaid: number;
  interimPaid?: number;
  plannedInterim?: number;
  storageOriginCompletedAt?: string | null;
  balancePaidAt: string | null;
  /** 결제 진행 상태 */
  paymentStatus: string;
  paymentNote: string | null;
  paymentConfirmedAt: string | null;
  /** 결제 수단 (사장님이 적은 값) */
  paymentMethod: string | null;
  /** 결제완료로 확인한 시각 */
  paidAt: string | null;
  /** 달력에서 정리 대상으로 체크했는지 */
  calendarSelected: boolean;
  /** 완료 보관함으로 옮겼는지 */
  calendarArchived: boolean;
  calendarArchivedAt: string | null;
  /** 계약 일정에서 취소된 계약 (견적·고객 자료는 그대로 남습니다) */
  contractCancelled?: boolean;
  /** 고객이 「입금했습니다」를 누른 확인 대기 기록의 id (없으면 null) */
  depositClaimId: string | null;
  /** 고객이 알린 예약금 금액 (사장님 확인 전에는 금액에 넣지 않습니다) */
  depositClaimAmount: number;
  /** 고객이 「입금했습니다」를 누른 일시 */
  depositClaimedAt: string | null;
  paymentReceipts?: import("./payment-review").PaymentEvidence[];
}

/** 고객 열람 기록 — 어떤 행동을 남길지 */
export type CustomerViewEvent = "sheet" | "terms";

/**
 * 고객용 — 보안 링크를 열었을 때 열람 기록을 남깁니다.
 *
 * 남기는 값은 견적서·차수·열람 일시·열람 횟수·약관 열람 일시뿐입니다.
 * 접속 IP나 기기 상세정보는 저장하지 않습니다.
 */
export const logCustomerView = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        token: z.string().min(8).max(80),
        event: z.enum(["sheet", "terms"]).default("sheet"),
      })
      .parse(d),
  )
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    const { getRequest } = await import("@tanstack/react-start/server");
    const agent = getRequest().headers.get("user-agent") ?? "";
    // Link-preview crawlers should never count as customers opening a quote.
    if (/bot|crawler|spider|preview|facebookexternalhit|kakaotalk|slack|twitterbot|telegram|discord|whatsapp|google-inspection/i.test(agent)) {
      return { ok: false };
    }
    // 업체·관리자 로그인 기기의 열람은 고객 열람으로 세지 않습니다.
    const guard = await import("./customer-link-guard.server");
    if (await guard.signedInAccountId()) return { ok: false };
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin
      .from("estimate_terms")
      .select("id, view_count, first_viewed_at, deleted_at")
      .eq("access_token", data.token)
      .is("deleted_at", null)
      .maybeSingle();
    if (!row) return { ok: false };
    const now = new Date().toISOString();
    const r = row as { id: string; view_count?: number | null; first_viewed_at?: string | null };
    const patch: Record<string, unknown> =
      data.event === "terms"
        ? { terms_viewed_at: now }
        : {
            view_count: Number(r.view_count ?? 0) + 1,
            last_viewed_at: now,
            viewed_at: now,
            first_viewed_at: r.first_viewed_at ?? now,
          };
    const { error } = await supabaseAdmin
      .from("estimate_terms")
      .update(patch as never)
      .eq("id", r.id);
    if (error) {
      console.error("[logCustomerView]", error.message);
      return { ok: false };
    }
    return { ok: true };
  });

/**
 * 관리자·업체용 — 내 견적들의 약관 발송·동의 상태.
 *
 * 읽기만 합니다. 업체가 고객 대신 동의를 만들 수는 없습니다
 * (terms_acceptances 에는 업체용 쓰기 정책 자체가 없습니다).
 */
export const getTermsStatuses = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ estimateId: z.string().max(80).optional() }).parse(d ?? {}),
  )
  .handler(async ({ data, context }): Promise<{ ok: boolean; rows: TermsStatusRow[] }> => {
    let q = context.supabase
      .from("estimate_terms")
      .select(
        "id, estimate_id, sheet_version, terms_version, sent_at, viewed_at, first_viewed_at, last_viewed_at, view_count, terms_viewed_at, total, deposit_paid, balance_paid, balance_paid_at, payment_status, reservation_payment_choice, card_requested_at, card_confirmed_at, payment_note, payment_confirmed_at, payment_method, paid_at, calendar_selected, calendar_archived, calendar_archived_at, contract_status",
      )
      .eq("user_id", context.userId)
      .is("deleted_at", null);
    if (data?.estimateId) q = q.eq("estimate_id", data.estimateId);
    const { data: versions, error } = await q.order("sheet_version", { ascending: false }).order("created_at", { ascending: false }).limit(2000);
    const rows = versions ? latestTermsByEstimate(versions.map((r) => ({ ...r, estimateId: r.estimate_id, sheetVersion: r.sheet_version }))) : null;
    if (error || !rows) {
      if (error) console.error("[getTermsStatuses]", error.message);
      return { ok: false, rows: [] };
    }
    // 동의 기록은 「내 견적서 id」로 맞춥니다.
    // (동의는 고객이 남기므로 기록에 업체 id가 비어 있을 수 있어, 업체 id로 거르면 확정 건이 빠집니다)
    const ids = rows.map((r) => String((r as Record<string, unknown>)["id"]));
    const { data: accs } = ids.length
      ? await context.supabase
          .from("terms_acceptances")
          .select(
            "estimate_terms_id, accepted_at, accept_method, sheet_version, terms_version, reservation_status",
          )
          .in("estimate_terms_id", ids)
      : { data: [] as never[] };
    const byId = new Map((accs ?? []).map((a) => [a.estimate_terms_id, a]));

    // 고객이 「입금했습니다」를 누른 확인 대기 기록 (금액은 여기서 반영하지 않습니다)
    const estimateIds = Array.from(
      new Set(rows.map((r) => String((r as Record<string, unknown>)["estimate_id"] ?? ""))),
    ).filter(Boolean);
    const { data: claims, error: receiptError } = estimateIds.length
      ? await context.supabase
          .from("deposit_records")
          .select("id, estimate_id, amount, created_at, source, status, depositor_name, payment_kind, deposited_at, confirmed_at, confirmed_by, payment_method")
          .eq("user_id", context.userId)
          .in("estimate_id", estimateIds)
      : { data: [] as never[], error: null };
    if (receiptError) {
      console.error("[getTermsStatuses] receipt read failed", receiptError.message);
      throw new Error("입금기록을 불러오지 못했습니다. 잠시 후 다시 확인해 주세요.");
    }
    const payments = await loadEstimatePayments(context.supabase, context.userId, estimateIds);
    const claimByEstimate = new Map(
      (claims ?? []).filter((c) => c.payment_kind === "deposit" && c.source === "customer_claim" && c.status === "pending_review").map((c) => [String((c as Record<string, unknown>)["estimate_id"]), c]),
    );

    return {
      ok: true,
      rows: rows.map((raw) => {
        const r = { ...raw, ...payments.get(raw.estimate_id) } as Record<string, unknown>;
        const a = byId.get(String(r["id"]));
        const claim = claimByEstimate.get(String(r["estimate_id"] ?? "")) as
          | { id: string; amount: number | null; created_at: string }
          | undefined;
        return {
          termsId: String(r["id"]),
          reservationPaymentChoice: r["reservation_payment_choice"] as string | null,
          cardRequestedAt: r["card_requested_at"] as string | null,
          cardConfirmedAt: r["card_confirmed_at"] as string | null,
          estimateId: String(r["estimate_id"] ?? ""),
          sheetVersion: Number(r["sheet_version"] ?? 1),
          termsVersion: String(r["terms_version"] ?? ""),
          sentAt: (r["sent_at"] as string | null) ?? null,
          viewedAt: (r["viewed_at"] as string | null) ?? null,
          acceptedAt: a?.accepted_at ?? null,
          acceptMethod: a?.accept_method ?? null,
          acceptedSheetVersion: a?.sheet_version ?? null,
          acceptedTermsVersion: a?.terms_version ?? null,
          reservationStatus: a?.reservation_status ?? null,
          firstViewedAt: (r["first_viewed_at"] as string | null) ?? null,
          lastViewedAt: (r["last_viewed_at"] as string | null) ?? null,
          viewCount: Number(r["view_count"] ?? 0) || 0,
          termsViewedAt: (r["terms_viewed_at"] as string | null) ?? null,
          total: Number(r["total"] ?? 0) || 0,
          depositPaid: Number(r["deposit_paid"] ?? 0) || 0,
          balancePaid: Number(r["balance_paid"] ?? 0) || 0,
          interimPaid: Number(r["interim_paid"] ?? 0), plannedInterim: Number(r["planned_interim"] ?? 0), storageOriginCompletedAt: (r["storage_origin_completed_at"] as string | null) ?? null,
          balancePaidAt: (r["balance_paid_at"] as string | null) ?? null,
          paymentStatus: String(r["payment_status"] ?? "unpaid"),
          paymentNote: (r["payment_note"] as string | null) ?? null,
          paymentConfirmedAt: (r["payment_confirmed_at"] as string | null) ?? null,
          paymentMethod: (r["payment_method"] as string | null) ?? null,
          paidAt: (r["paid_at"] as string | null) ?? null,
          calendarSelected: Boolean(r["calendar_selected"]),
          calendarArchived: Boolean(r["calendar_archived"]),
          calendarArchivedAt: (r["calendar_archived_at"] as string | null) ?? null,
          contractCancelled: String(r["contract_status"] ?? "active") === "cancelled",
          depositClaimId: claim?.id ?? null,
          depositClaimAmount: Number(claim?.amount ?? 0) || 0,
          depositClaimedAt: claim?.created_at ?? null,
          paymentReceipts: (claims ?? []).filter((c) => c.estimate_id === r["estimate_id"]).map((c) => ({ id: c.id, amount: Number(c.amount ?? 0), status: c.status, source: c.source, depositorName: c.depositor_name ?? "", paymentKind: c.payment_kind, paymentMethod: c.payment_method, depositedAt: c.deposited_at, confirmedAt: c.confirmed_at, confirmedBy: c.confirmed_by })),
        };
      }),
    };
  });

/**
 * 날짜별(YYYY-MM-DD) 확정 계약 건수 — 달력 표시에 씁니다.
 *
 *  · 로그인한 업체(user_id)의 계약만 셉니다 (RLS + user_id 필터 → 다른 업체와 섞이지 않음).
 *  · 확정 계약 = 견적내역이 「예약 확정」·「결제 완료」로 표시하는 견적
 *    (calendarReservationShown). 고객이 링크에서 동의한 건(confirmed_by='customer')과
 *    사장님이 직접 계약완료한 건(confirmed_by='company_admin') 모두 포함하며,
 *    예약금이 확인된 견적은 고객 동의 기록이 없어도 달력에 올립니다.
 *  · 같은 날짜에 몇 건이든 모두 셉니다(하루 건수 제한 없음).
 */
export interface ReservationRow {
  /** 견적번호 (앱의 견적 id) */
  estimateId: string;
  termsId: string;
  customerName: string;
  moveDate: string;
  total: number;
  sheetNo: string | null;
  acceptedAt: string | null;
  /** 확정 방식 — 'customer'(고객 확정) | 'company_admin'(업체 확정) */
  confirmedBy: string;
  /** 아래는 계약 당시 견적서에서 읽은 표시용 값 (없으면 null) */
  moveTime: string | null;
  fromArea: string | null;
  toArea: string | null;
  moveType: string | null;
  truck: string | null;
  staffName: string | null;
  /** 평수 (견적서에 저장된 값, 없으면 null) */
  sizeTab: string | null;
  /** 결제 진행 상태 */
  paymentStatus: string;
  depositPaid: number;
  balancePaid: number;
  interimPaid?: number;
  plannedInterim?: number;
  storageOriginCompletedAt?: string | null;
  /** 달력에서 정리 대상으로 체크했는지 */
  calendarSelected: boolean;
}

/** 주소에서 시·구 정도만 남깁니다 (상세주소는 달력에 노출하지 않습니다) */
function areaOf(addr: unknown): string | null {
  const s = typeof addr === "string" ? addr.trim() : "";
  if (!s) return null;
  const parts = s.split(/\s+/).filter(Boolean);
  return parts.slice(0, 2).join(" ") || null;
}

export const getReservationCounts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(
    async ({
      context,
    }): Promise<{
      ok: boolean;
      counts: Record<string, number>;
      reservations: Record<string, ReservationRow[]>;
    }> => {
      const { data: terms, error } = await context.supabase
        .from("estimate_terms")
        .select(
          "id, estimate_id, move_date, customer_name, total, sheet_no, sheet_version, payment_status, reservation_payment_choice, card_requested_at, card_confirmed_at, deposit_paid, balance_paid, calendar_selected, deposit_paid_at, payment_confirmed_at",
        )
        .eq("user_id", context.userId)
        .is("deleted_at", null)
        // 완료 보관함으로 옮긴 일정은 달력에서 감춥니다 (데이터는 그대로 남습니다)
        .eq("calendar_archived", false)
        .neq("contract_status", "cancelled")
        .limit(2000);
      if (error || !terms) {
        if (error) console.error("[getReservationCounts]", error.message);
        return { ok: false, counts: {}, reservations: {} };
      }
      const payments = await loadEstimatePayments(context.supabase, context.userId, terms.map(t => t.estimate_id));
      const currentTerms = terms.map(t => ({ ...t, ...payments.get(t.estimate_id) }));
      const { calendarReservationShown } = await import("./calendar-visibility");
      const latestVersions = new Map<string, number>();
      for (const t of terms) latestVersions.set(t.estimate_id, Math.max(latestVersions.get(t.estimate_id) ?? 0, t.sheet_version));
      // 동의 기록은 「내 견적서 id」로 맞춥니다. 동의는 고객이 남기기 때문에 기록에 업체 id가
      // 비어 있을 수 있고, 업체 id로 거르면 실제 확정 계약이 달력에서 빠집니다.
      const termIds = (terms as { id: string }[]).map((r) => String(r.id));
      const { data: accs } = termIds.length
        ? await context.supabase
            .from("terms_acceptances")
            .select("estimate_terms_id, accepted_at, reservation_status, confirmed_by")
            .in("estimate_terms_id", termIds)
        : { data: [] as never[] };

      // 확정(기록 O · 취소 X)된 약관 id → 확정 일시 + 확정 방식
      const confirmed = new Map<string, { at: string | null; by: string }>();
      for (const a of (accs ?? []) as {
        estimate_terms_id?: string;
        accepted_at?: string | null;
        reservation_status?: string | null;
        confirmed_by?: string | null;
      }[]) {
        if (!a.accepted_at) continue;
        if (String(a.reservation_status ?? "confirmed") === "canceled") continue;
        confirmed.set(String(a.estimate_terms_id ?? ""), {
          at: a.accepted_at ?? null,
          by: String(a.confirmed_by ?? "customer"),
        });
      }

      // 같은 견적번호(estimate_id)는 여러 차수(버전)로 저장될 수 있습니다.
      // 계약은 견적 1건이므로 견적번호 기준으로 최신 차수 하나만 셉니다.
      // (서로 다른 견적번호는 같은 날짜라도 모두 각각 셉니다)
      const byEstimate = new Map<string, ReservationRow & { version: number }>();
      for (const row of currentTerms as {
        id: string;
        estimate_id: string;
        move_date: string | null;
        customer_name: string | null;
        total: number | null;
        sheet_no: string | null;
        sheet_version: number | null;
        reservation_payment_choice?: string | null;
        card_confirmed_at?: string | null;
        card_requested_at?: string | null;
        payment_status: string | null;
        deposit_paid: number | null;
        balance_paid: number | null;
        calendar_selected: boolean | null;
        deposit_paid_at: string | null;
        payment_confirmed_at: string | null;
      }[]) {
        if (!row.move_date) continue;
        if (Number(row.sheet_version) !== latestVersions.get(row.estimate_id)) continue;
        if (!calendarReservationShown(row)) continue;
        const conf = confirmed.get(String(row.id));
        const key = String(row.estimate_id);
        const version = Number(row.sheet_version ?? 0);
        const prev = byEstimate.get(key);
        if (prev && prev.version >= version) continue;
        byEstimate.set(key, {
          version,
          estimateId: key,
          termsId: String(row.id),
          customerName: row.customer_name ?? "",
          moveDate: String(row.move_date).slice(0, 10),
          total: Number(row.total ?? 0),
          sheetNo: row.sheet_no ?? null,
          acceptedAt: conf?.at ?? null,
          confirmedBy: conf?.by ?? "company_admin",
          moveTime: null,
          fromArea: null,
          toArea: null,
          moveType: null,
          truck: null,
          staffName: null,
          sizeTab: null,
          paymentStatus: String(row.payment_status ?? "unpaid"),
          depositPaid: Number(row.deposit_paid ?? 0),
          balancePaid: Number(row.balance_paid ?? 0),
          calendarSelected: Boolean(row.calendar_selected),
        });
      }

      // 확정된 계약에 대해서만 견적서 원본에서 표시용 정보를 읽습니다.
      const confirmedIds = [...byEstimate.values()].map((r) => r.termsId);
      if (confirmedIds.length) {
        const { data: snaps } = await context.supabase
          .from("estimate_terms")
          .select("id, sheet_snapshot")
          .eq("user_id", context.userId)
          .in("id", confirmedIds);
        const snapById = new Map<string, string | null>();
        for (const s of (snaps ?? []) as { id: string; sheet_snapshot: string | null }[]) {
          snapById.set(String(s.id), s.sheet_snapshot ?? null);
        }
        for (const r of byEstimate.values()) {
          const raw = snapById.get(r.termsId);
          if (!raw) continue;
          try {
            const snap = JSON.parse(raw) as { draft?: Record<string, unknown> };
            const d = snap?.draft;
            if (!d || typeof d !== "object") continue;
            r.moveTime = typeof d["moveTime"] === "string" ? (d["moveTime"] as string) : null;
            r.fromArea = areaOf(d["fromAddr"] ?? d["fromAddress"]);
            r.toArea = areaOf(d["toAddr"] ?? d["toAddress"]);
            r.moveType = typeof d["moveType"] === "string" ? (d["moveType"] as string) : null;
            const truck = d["truck"] ?? d["truckName"] ?? d["vehicle"];
            r.truck = typeof truck === "string" ? truck : null;
            const staff = d["staffName"] ?? d["manager"];
            r.staffName = typeof staff === "string" ? staff : null;
            r.sizeTab = typeof d["sizeTab"] === "string" ? (d["sizeTab"] as string) : null;
          } catch {
            /* 스냅샷이 깨졌으면 표시용 정보만 비웁니다 */
          }
        }
      }

      const counts: Record<string, number> = {};
      const reservations: Record<string, ReservationRow[]> = {};
      for (const r of byEstimate.values()) {
        counts[r.moveDate] = (counts[r.moveDate] ?? 0) + 1;
        const { version: _v, ...row } = r;
        (reservations[r.moveDate] ??= []).push(row);
      }
      return { ok: true, counts, reservations };
    },
  );

/** 첫 화면 계약 일정 — 견적내역의 「예약 확정」·「결제 완료」 견적을 업체별로 반환합니다. */
export const getHomeContractSchedule = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ ok: boolean; reservations: Record<string, ReservationRow[]> }> => {
    const { data: terms, error } = await context.supabase
      .from("estimate_terms")
      .select("id, estimate_id, move_date, customer_name, total, sheet_no, sheet_version, payment_status, reservation_payment_choice, card_requested_at, card_confirmed_at, deposit_paid, balance_paid, calendar_selected, sheet_snapshot, deposit_paid_at, payment_confirmed_at")
      .eq("user_id", context.userId)
      .is("deleted_at", null)
      // 취소된 계약은 계약 일정에서 제외합니다 (자료는 삭제하지 않습니다)
      .neq("contract_status", "cancelled")
      .limit(2000);
    if (error || !terms) {
      if (error) console.error("[getHomeContractSchedule]", error.message);
      return { ok: false, reservations: {} };
    }

    const payments = await loadEstimatePayments(context.supabase, context.userId, terms.map(t => t.estimate_id));
    const currentTerms = terms.map(t => ({ ...t, ...payments.get(t.estimate_id) }));
    const { calendarReservationShown } = await import("./calendar-visibility");
    const latestVersions = new Map<string, number>();
    for (const t of terms) latestVersions.set(t.estimate_id, Math.max(latestVersions.get(t.estimate_id) ?? 0, t.sheet_version));

    const termIds = (terms as { id: string }[]).map((row) => String(row.id));
    const { data: acceptances } = termIds.length
      ? await context.supabase
          .from("terms_acceptances")
          .select("estimate_terms_id, accepted_at, reservation_status, confirmed_by")
          .in("estimate_terms_id", termIds)
      : { data: [] as never[] };
    const acceptanceByTerms = new Map<string, { at: string | null; by: string; canceled: boolean }>();
    for (const acceptance of (acceptances ?? []) as {
      estimate_terms_id?: string;
      accepted_at?: string | null;
      reservation_status?: string | null;
      confirmed_by?: string | null;
    }[]) {
      acceptanceByTerms.set(String(acceptance.estimate_terms_id ?? ""), {
        at: acceptance.accepted_at ?? null,
        by: String(acceptance.confirmed_by ?? "customer"),
        canceled: String(acceptance.reservation_status ?? "confirmed") === "canceled",
      });
    }

    const byEstimate = new Map<string, ReservationRow & { version: number }>();
    for (const raw of currentTerms as Record<string, unknown>[]) {
      const estimateId = String(raw["estimate_id"] ?? "");
      const moveDate = String(raw["move_date"] ?? "").slice(0, 10);
      if (!estimateId || !/^\d{4}-\d{2}-\d{2}$/.test(moveDate)) continue;
      if (Number(raw["sheet_version"] ?? 0) !== latestVersions.get(estimateId)) continue;
      if (!calendarReservationShown({ reservation_payment_choice: raw["reservation_payment_choice"] as string | null, card_requested_at: raw["card_requested_at"] as string | null, card_confirmed_at: raw["card_confirmed_at"] as string | null, payment_status: String(raw["payment_status"] ?? "unpaid"), deposit_paid: Number(raw["deposit_paid"] ?? 0), balance_paid: Number(raw["balance_paid"] ?? 0) })) continue;
      const acceptance = acceptanceByTerms.get(String(raw["id"]));
      const version = Number(raw["sheet_version"] ?? 0);
      const previous = byEstimate.get(estimateId);
      if (previous && previous.version >= version) continue;
      let moveTime: string | null = null;
      let fromArea: string | null = null;
      let toArea: string | null = null;
      let moveType: string | null = null;
      try {
        const snapshot = raw["sheet_snapshot"] ? JSON.parse(String(raw["sheet_snapshot"])) : null;
        const draft = snapshot?.draft as Record<string, unknown> | undefined;
        if (draft) {
          moveTime = typeof draft["moveTime"] === "string" ? draft["moveTime"] : null;
          fromArea = areaOf(draft["fromAddr"] ?? draft["fromAddress"]);
          toArea = areaOf(draft["toAddr"] ?? draft["toAddress"]);
          const mt = typeof draft["moveType"] === "string" && draft["moveType"] ? draft["moveType"] : null;
          moveType = mt === "보관이사" || draft["storageEnabled"] === true ? "보관이사" : mt;
        }
      } catch {
        /* 스냅샷 표시값만 비웁니다. */
      }
      byEstimate.set(estimateId, {
        version,
        estimateId,
        termsId: String(raw["id"]),
        customerName: String(raw["customer_name"] ?? ""),
        moveDate,
        total: Number(raw["total"] ?? 0),
        sheetNo: (raw["sheet_no"] as string | null) ?? null,
        acceptedAt: acceptance?.at ?? null,
        confirmedBy: acceptance?.by ?? "deposit",
        moveTime,
        fromArea,
        toArea,
        moveType,
        truck: null,
        staffName: null,
        sizeTab: null,
        paymentStatus: String(raw["payment_status"] ?? "unpaid"),
        depositPaid: Number(raw["deposit_paid"] ?? 0),
        balancePaid: Number(raw["balance_paid"] ?? 0),
        calendarSelected: Boolean(raw["calendar_selected"]),
      });
    }

    const reservations: Record<string, ReservationRow[]> = {};
    for (const booking of byEstimate.values()) {
      const { version: _version, ...row } = booking;
      (reservations[row.moveDate] ??= []).push(row);
    }
    return { ok: true, reservations };
  });

/**
 * 업체(사장님) 직접 계약완료 — 고객 웹 동의가 없어도 계약을 확정합니다.
 *
 * 로그인한 업체 본인의 견적만 처리하며(서버에서 auth.uid() 기준으로 확인),
 * 같은 견적을 여러 번 눌러도 계약은 한 건만 만들어집니다.
 */
export const ownerConfirmContract = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        estimateId: z.string().min(1).max(120),
        moveDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        customerName: z.string().max(60).default(""),
        total: z.number().int().min(0).max(1_000_000_000).default(0),
        sheetNo: z.string().max(60).nullable().optional(),
        sheetVersion: z.number().int().min(1).max(9999).default(1),
        estimateSnapshot: z.string().max(400_000).optional(),
        contactPhone: z.string().max(40).nullable().optional(),
      })
      .parse(d),
  )
  .handler(
    async ({
      context,
      data,
    }): Promise<{
      ok: boolean;
      duplicate?: boolean;
      termsId?: string;
      moveDate?: string;
      error?: string;
    }> => {
      const { data: res, error } = await context.supabase.rpc("owner_confirm_contract", {
        _estimate_id: data.estimateId,
        _move_date: data.moveDate,
        _customer_name: data.customerName,
        _total: data.total,
        _sheet_no: data.sheetNo ?? null,
        _sheet_version: data.sheetVersion,
        _estimate_snapshot: data.estimateSnapshot ?? null,
        _contact_phone: data.contactPhone == null ? null : formatTel(data.contactPhone),
      } as never);
      if (error) {
        console.error("[ownerConfirmContract]", error.message);
        return { ok: false, error: "계약완료를 저장하지 못했습니다. 다시 시도해 주세요." };
      }
      const out = (res ?? {}) as {
        ok?: boolean;
        reason?: string;
        duplicate?: boolean;
        terms_id?: string;
        move_date?: string;
      };
      if (!out.ok) {
        const msg =
          out.reason === "no_move_date"
            ? "이사 날짜를 먼저 선택해 주세요."
            : out.reason === "no_auth"
              ? "로그인이 필요합니다."
              : "계약완료를 저장하지 못했습니다.";
        return { ok: false, error: msg };
      }
      return {
        ok: true,
        duplicate: !!out.duplicate,
        termsId: out.terms_id,
        moveDate: out.move_date,
      };
    },
  );

/**
 * 확정 예약 취소 — 업체 본인 예약만.
 * 같은 견적번호를 여러 차수(수정본)로 보낸 경우 모든 차수의 동의 기록을 함께 취소해야
 * 달력에서 즉시 빠집니다. (한 차수만 취소하면 이전 차수가 남아 계속 마감으로 보였습니다)
 */
export const cancelReservation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ termsId: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }): Promise<{ ok: boolean; error?: string }> => {
    // 동의 기록은 직접 수정할 수 없으므로(보안 규칙) 서버 전용 취소 기능으로 처리합니다.
    // 같은 견적의 모든 차수를 함께 취소해 달력에서 다시 살아나지 않게 합니다.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: res, error } = await supabaseAdmin.rpc("cancel_reservation_all_for", {
      _terms_id: data.termsId,
      _user_id: context.userId,
    });
    if (error) {
      console.error("[cancelReservation]", error.message);
      return { ok: false, error: "예약을 취소하지 못했습니다. 잠시 후 다시 시도해 주세요." };
    }
    const out = (res ?? {}) as { ok?: boolean; canceled?: number };
    if (!out.ok || Number(out.canceled ?? 0) < 1) {
      return {
        ok: false,
        error: "예약을 취소하지 못했습니다. 화면을 새로 고친 뒤 다시 시도해 주세요.",
      };
    }
    return { ok: true };
  });

/**
 * 계약 일정에서 계약 취소 — 견적서·고객·품목·결제·문자기록은 지우지 않고,
 * 계약 상태만 cancelled 로 바꾸고 아직 안 나간 전날 문자를 취소합니다.
 * 권한: 본인 업체(user_id = company_id) 계약 또는 최고관리자만 (DB 함수에서 확인).
 */
export const cancelContract = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ termsId: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }): Promise<{ ok: boolean; error?: string; reminders?: number }> => {
    const { data: res, error } = await context.supabase.rpc("cancel_contract" as never, { _terms_id: data.termsId } as never);
    if (error) {
      console.error("[cancelContract]", error.message);
      return { ok: false, error: "계약을 취소하지 못했습니다. 잠시 후 다시 시도해 주세요." };
    }
    const out = (res ?? {}) as { ok?: boolean; reason?: string; reminders?: number };
    if (!out.ok) {
      return {
        ok: false,
        error: out.reason === "forbidden" ? "이 계약을 취소할 권한이 없습니다." : out.reason === "not_found" ? "계약을 찾지 못했습니다." : "계약을 취소하지 못했습니다.",
      };
    }
    return { ok: true, reminders: Number(out.reminders ?? 0) };
  });

/**
 * 계약(확정 예약)의 견적서 원본을 서버에서 불러옵니다.
 *
 * 이 기기(localStorage)에 견적이 없어도 달력에서 계약 견적서를 열 수 있게,
 * 발송 때 저장해 둔 sheet_snapshot(견적서 원본 JSON)과 estimate_terms 의 실제
 * 고객 이름을 그대로 돌려줍니다. 본인(user_id) 계약만 조회합니다(RLS).
 * 반환하는 estimate 는 견적서 화면(EstimateSheet)이 그대로 그리는 draft 객체입니다.
 */
export const getReservationSheet = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ termsId: z.string().uuid() }).parse(d))
  .handler(
    async ({
      context,
      data,
    }): Promise<{ ok: boolean; estimateJson?: string; customerName?: string; error?: string }> => {
      const { data: row, error } = await context.supabase
        .from("estimate_terms")
        .select("estimate_id, customer_name, move_date, total, sheet_no, sheet_snapshot")
        .eq("id", data.termsId)
        .eq("user_id", context.userId)
        .is("deleted_at", null)
        .maybeSingle();
      if (error) {
        console.error("[getReservationSheet]", error.message);
        return { ok: false, error: "견적서를 불러오지 못했습니다." };
      }
      if (!row) return { ok: false, error: "견적서를 찾을 수 없습니다." };

      const r = row as {
        estimate_id: string;
        customer_name: string | null;
        move_date: string | null;
        total: number | null;
        sheet_no: string | null;
        sheet_snapshot: string | null;
      };
      // 계약(estimate_terms)에 저장된 이름이 정답입니다. 스냅샷보다 우선합니다.
      const customerName = (r.customer_name ?? "").trim();

      // 발송 때 저장한 견적서 원본이 있으면 그대로 씁니다.
      let draft: Record<string, unknown> | null = null;
      if (r.sheet_snapshot) {
        try {
          const snap = JSON.parse(r.sheet_snapshot) as { draft?: Record<string, unknown> };
          if (snap?.draft && typeof snap.draft === "object") draft = { ...snap.draft };
        } catch {
          /* 스냅샷이 깨졌으면 아래 최소 정보로 대체합니다 */
        }
      }
      if (!draft) {
        // 스냅샷이 없으면 최소한의 정보라도 채워 견적서 화면이 뜨게 합니다.
        draft = {
          id: r.estimate_id,
          sheetNo: r.sheet_no ?? "",
          moveDate: r.move_date ?? "",
          total: Number(r.total ?? 0),
        };
      }
      // 견적번호·고객 이름·이사일은 계약 기준으로 항상 올바르게 맞춰 줍니다.
      draft["id"] = r.estimate_id;
      draft["customerName"] = customerName;
      if (r.sheet_no) draft["sheetNo"] = r.sheet_no;
      const latestDate = String(r.move_date ?? "").slice(0, 10);
      if (latestDate) draft["moveDate"] = latestDate;

      // 견적서 원본(draft)은 JSON 문자열로 돌려주고 화면에서 파싱합니다(직렬화 안전).
      return { ok: true, estimateJson: JSON.stringify(draft), customerName };
    },
  );

/**
 * 고객 이름을 나중에 알게 되었을 때, 그 견적번호에 연결된 계약·입금·안내문자 기록의
 * 고객 이름을 최신 이름으로 함께 맞춰 줍니다.
 *
 * - 본인(user_id) 견적만 바꿉니다.
 * - 이름 외의 값(연락처·주소·이사 날짜·금액·계약 상태)은 건드리지 않습니다.
 * - 빈 이름으로는 덮어쓰지 않습니다.
 */
export const renameReservationCustomer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({ estimateId: z.string().min(1), customerName: z.string().trim().min(1).max(60) })
      .parse(d),
  )
  .handler(
    async ({ context, data }): Promise<{ ok: boolean; updated: number; error?: string }> => {
      const name = data.customerName.trim();
      // 내 계약인지 먼저 확인합니다(다른 업체 계약은 절대 바꾸지 않습니다).
      const { data: mine, error: findErr } = await context.supabase
        .from("estimate_terms")
        .select("id")
        .eq("user_id", context.userId)
        .eq("estimate_id", data.estimateId);
      if (findErr) {
        console.error("[renameReservationCustomer] find", findErr.message);
        return { ok: false, updated: 0, error: "고객 이름을 저장하지 못했습니다." };
      }
      if (!mine?.length) return { ok: true, updated: 0 };

      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: rows, error } = await supabaseAdmin
        .from("estimate_terms")
        .update({ customer_name: name, updated_at: new Date().toISOString() })
        .eq("user_id", context.userId)
        .eq("estimate_id", data.estimateId)
        .select("id");
      if (error) {
        console.error("[renameReservationCustomer] update", error.message);
        return { ok: false, updated: 0, error: "고객 이름을 저장하지 못했습니다." };
      }
      // 입금 기록·이사 전날 안내문자에 표시되는 이름도 같이 맞춥니다(실패해도 계약 이름은 유지).
      await supabaseAdmin
        .from("deposit_records")
        .update({ customer_name: name, updated_at: new Date().toISOString() })
        .eq("user_id", context.userId)
        .eq("estimate_id", data.estimateId);
      await supabaseAdmin
        .from("move_reminders")
        .update({ customer_name: name, updated_at: new Date().toISOString() })
        .eq("user_id", context.userId)
        .eq("estimate_id", data.estimateId)
        .is("sent_at", null);
      // 작성 중 임시저장본(새로고침 복구용)의 이름도 맞춰, 되살릴 때 옛 이름으로 돌아가지 않게 합니다.
      const { data: drafts } = await supabaseAdmin
        .from("estimate_drafts")
        .select("id, payload, revision")
        .eq("user_id", context.userId)
        .eq("estimate_id", data.estimateId);
      for (const d of (drafts ?? []) as {
        id: string;
        payload: Record<string, unknown> | null;
        revision: number | null;
      }[]) {
        if (!d.payload || typeof d.payload !== "object") continue;
        if (String(d.payload["customerName"] ?? "").trim() === name) continue;
        await supabaseAdmin
          .from("estimate_drafts")
          .update({
            payload: { ...d.payload, customerName: name },
            revision: Number(d.revision ?? 0) + 1,
            updated_at: new Date().toISOString(),
          })
          .eq("id", d.id);
      }
      return { ok: true, updated: rows?.length ?? 0 };
    },
  );

/**
 * 그 견적번호의 계약에 저장된 "최신" 고객 이름을 읽습니다.
 * 값을 확인하지 못하면 이름을 돌려주지 않습니다(임의로 덮어쓰지 않기 위해).
 */
export const getReservationCustomerName = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ estimateId: z.string().min(1) }).parse(d))
  .handler(async ({ context, data }): Promise<{ ok: boolean; customerName?: string }> => {
    const { data: rows, error } = await context.supabase
      .from("estimate_terms")
      .select("customer_name, sheet_version, updated_at")
      .eq("user_id", context.userId)
      .eq("estimate_id", data.estimateId)
      .order("sheet_version", { ascending: false })
      .order("updated_at", { ascending: false })
      .limit(1);
    if (error || !rows?.length) return { ok: false };
    const name = String((rows[0] as { customer_name: string | null }).customer_name ?? "").trim();
    if (!name) return { ok: false };
    return { ok: true, customerName: name };
  });

/**
 * 이사 날짜를 바꿨을 때, 그 견적번호에 연결된 계약(고객 견적서)의 이사일도 함께 맞춰 줍니다.
 * 계약 달력과 고객용 견적서가 모두 이 값을 읽으므로 한 번만 바꾸면 두 화면에 같이 반영됩니다.
 *
 * - 본인(user_id) 견적만 바꿉니다.
 * - 삭제·취소된 계약은 건드리지 않습니다.
 * - 날짜 외의 값(고객 이름·금액·계약 상태)은 바꾸지 않습니다.
 * - 아직 보내지 않은 이사 전날 안내문자는 새 날짜에 맞춰 다시 예약합니다.
 */
export const updateReservationMoveDate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        estimateId: z.string().min(1),
        moveDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      })
      .parse(d),
  )
  .handler(
    async ({ context, data }): Promise<{ ok: boolean; updated: number; error?: string }> => {
      // 내 계약인지 먼저 확인합니다(다른 업체 계약은 절대 바꾸지 않습니다).
      const { data: mine, error: findErr } = await context.supabase
        .from("estimate_terms")
        .select("id, move_date, sheet_version")
        .eq("user_id", context.userId)
        .eq("estimate_id", data.estimateId)
        .is("deleted_at", null)
        .is("cancelled_at", null);
      if (findErr) {
        console.error("[updateReservationMoveDate] find", findErr.message);
        return { ok: false, updated: 0, error: "이사 날짜를 저장하지 못했습니다." };
      }
      if (!mine?.length) return { ok: true, updated: 0 };

      const rows = mine as { id: string; move_date: string | null; sheet_version: number | null }[];
      // 이미 같은 날짜면 아무 것도 하지 않습니다.
      const targets = rows.filter((r) => String(r.move_date ?? "").slice(0, 10) !== data.moveDate);
      if (!targets.length) return { ok: true, updated: 0 };

      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: updatedRows, error } = await supabaseAdmin
        .from("estimate_terms")
        .update({ move_date: data.moveDate, updated_at: new Date().toISOString() })
        .in(
          "id",
          targets.map((r) => r.id),
        )
        .select("id");
      if (error) {
        console.error("[updateReservationMoveDate] update", error.message);
        return { ok: false, updated: 0, error: "이사 날짜를 저장하지 못했습니다." };
      }

      // 작성 중 임시저장본(새로고침 복구용)의 날짜도 맞춰, 되살릴 때 옛 날짜로 돌아가지 않게 합니다.
      const { data: drafts } = await supabaseAdmin
        .from("estimate_drafts")
        .select("id, payload, revision")
        .eq("user_id", context.userId)
        .eq("estimate_id", data.estimateId);
      for (const d of (drafts ?? []) as {
        id: string;
        payload: Record<string, unknown> | null;
        revision: number | null;
      }[]) {
        if (!d.payload || typeof d.payload !== "object") continue;
        if (String(d.payload["moveDate"] ?? "").trim() === data.moveDate) continue;
        await supabaseAdmin
          .from("estimate_drafts")
          .update({
            payload: { ...d.payload, moveDate: data.moveDate },
            revision: Number(d.revision ?? 0) + 1,
            updated_at: new Date().toISOString(),
          })
          .eq("id", d.id);
      }

      // 아직 발송 전인 이사 전날 안내문자를 새 날짜로 다시 예약합니다(실패해도 날짜 변경은 유지).
      const latest = [...rows].sort((a, b) => Number(b.sheet_version ?? 0) - Number(a.sheet_version ?? 0))[0];
      if (latest) {
        try {
          const { syncMoveReminder } = await import("./reminder.server");
          await syncMoveReminder(latest.id);
        } catch (e) {
          console.error("[updateReservationMoveDate] reminder", e);
        }
      }

      return { ok: true, updated: updatedRows?.length ?? 0 };
    },
  );
