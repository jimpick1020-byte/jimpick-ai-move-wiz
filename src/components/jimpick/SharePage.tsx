import { InterimClaimPanel } from "./InterimClaimPanel";
import { storagePaymentPlan } from "@/lib/storage-payment";
import { routeDistanceText } from "@/lib/route-fields";
import { Button } from "@/components/ui/button";
import { CardReservationChoice } from "./CardReservation";
import { TmapAddress } from "./TmapAddress";
import { BalanceClaimPanel } from "./BalanceClaimPanel";
import { storageSettlement } from "@/lib/jimpick";
import { customerPaymentDue, sheetPlannedDeposit } from "@/lib/customer-payment";
import { CharacterImg } from "./CharacterGuide";
import { useEffect, useMemo, useRef, useState } from "react";
import { shareBubbleText } from "@/lib/share-bubble";
import { protectAppUpdate } from "@/lib/update-safety";
import { formatTel } from "@/lib/format-input";
import { useLoaderData, useParams, useSearch } from "@tanstack/react-router";
import {
  Phone,
  Calendar,
  MapPin,
  Truck,
  Package,
  ShieldCheck,
  Check,
  FileText,

  ChevronRight,
  ChevronDown,
  CheckCircle2,
  Headphones,
  Landmark,
  User,
  Handshake,
  FileSignature,
  PackageOpen,
  CircleDollarSign,
  Lock,
} from "lucide-react";
import {
  ITEM_CATALOG,
  itemNameById,
  calcEstimate,
  usesStorage,
  loadEstimateFromStorage,
  won,
  roundUpOptionPrice,

  workConditionSummary,
  LADDER_SEPARATE_TEXT,
  type Estimate,
} from "@/lib/jimpick";
import { isPlaceholderName, UNKNOWN_ITEM_NAME } from "@/lib/shared-item-repair";
import { ItemArt } from "@/lib/jimpick-art";
import { OptionArt } from "./OptionArt";
import {
  TERMS_EFFECTIVE_AT,
  TERMS_FULL,
  TERMS_NAME,
  TERMS_NOTICE,
  TERMS_SOURCE,
  TERMS_SUMMARY,
  TERMS_VERSION,
  termsSnapshot,
} from "@/lib/terms";
import { Card } from "./ui";
import {
  acceptTerms,
  getTermsLink,
  logCustomerView,
  type TermsLinkInfo,
} from "@/lib/terms.functions";

import { EstimateSheet, DisposalX, type SheetRoom } from "./EstimateSheet";
import { useForceLightPage } from "./InAppBrowserNotice";
import { printSheet } from "@/lib/sheet-export";
import { PrintSheetPortal } from "./PrintSheet";
import { printFileName } from "@/lib/print-sheet-model";

import { saveSheetAsPng } from "@/lib/sheet-image";
import { BankAccountActions } from "./BankAccountActions";

/** 이 기기에 남기는 동의 기록 (새로고침해도 상태가 유지됩니다) */
interface LocalAcceptance {
  estimateId: string;
  termsName: string;
  termsVersion: string;
  termsEffectiveAt: string;
  termsSnapshot: string;
  sheetVersion: number;
  accepted: boolean;
  acceptedAt: number;
  method: string;
  token: string;
}

const ACCEPT_KEY = "jimpick.terms.acceptances";

function writeAcceptance(rec: LocalAcceptance) {
  try {
    const all = JSON.parse(localStorage.getItem(ACCEPT_KEY) || "{}") as Record<
      string,
      LocalAcceptance
    >;
    all[rec.estimateId] = rec;
    localStorage.setItem(ACCEPT_KEY, JSON.stringify(all));
  } catch {
    /* 저장할 수 없는 브라우저는 그냥 넘어갑니다 */
  }
}

function ymd(date?: string | null): string {
  const [y, m, d] = String(date || "").split("-");
  if (!y || !m || !d) return "";
  return `${y}. ${m}. ${d}`;
}

/** 약관 요약 5개 항목에 맞는 파란색 선 아이콘 */
const SUMMARY_ICONS = [Handshake, FileSignature, PackageOpen, CircleDollarSign, Lock];

function Row({ children }: { children: React.ReactNode }) {
  return <div className="flex items-center gap-2.5 py-3.5">{children}</div>;
}

/** 고객 견적서의 읽기 전용 품목 카드 — 사장님 화면과 같은 그림·이름·규격·수량을 보여줍니다. */
function CustomerItemGrid({ items }: { items: { id: string; room: string; name: string; qty: number; disposal?: boolean }[] }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {items.map((it, i) => {
        const sizeMatch = /[({]\s*([^(){}]+?)\s*[)}]/.exec(it.name || "");
        const sizeLabel = sizeMatch?.[1];
        return (
          <div key={`${it.room}-${it.id}-${i}`} className="flex flex-col items-center rounded-2xl border-2 border-[#E5E7EB] bg-white px-1.5 pb-1.5 pt-1">
            <span className="relative flex aspect-square w-full items-center justify-center p-1.5">
              <ItemArt id={it.id} name={it.name} size={96} />
              {it.disposal && <DisposalX />}
            </span>
            <span className="line-clamp-2 min-h-8 w-full break-all text-center text-[13px] font-black leading-4 text-[#25282D]" title={it.name}>{it.name}</span>
            <span className="mt-0.5 text-center text-[12px] font-bold text-[#6B7280]">
              {sizeLabel ? `${sizeLabel} · ${it.qty}개` : `${it.qty}개`}
            </span>
            <span className="text-center text-[11px] text-[#9CA3AF]">{it.room}</span>
          </div>
        );
      })}
    </div>
  );
}

export function SharePage() {
  const { id } = useParams({ from: "/share/$id" });
  const search = useSearch({ from: "/share/$id" });
  return <SharePageContent key={`${id}|${search.t ?? ""}|${search.staff ?? ""}|${search.view ?? ""}`} />;
}

function SharePageContent() {
  const { id } = useParams({ from: "/share/$id" });
  const preview = useLoaderData({ from: "/share/$id" });
  const search = useSearch({ from: "/share/$id" }) as { staff?: string; t?: string; rm?: string; card?: string; view?: string };
  const staffMode = String(search?.staff ?? "") === "1";
  // 완료 보관함에서 사장님·관리자가 여는 보기 전용 화면 (동의·입금 신고·열람 집계 없음)
  const ownerView = String(search?.view ?? "") === "owner";
  // 고객용 견적서는 항상 밝게 — 기기 다크모드에서 확인란·버튼이 어두워지는 것을 막습니다 (직원 보기에는 적용하지 않음)
  useForceLightPage(!staffMode);
  const token = String(search?.t ?? "").slice(0, 80);

  const reminderToken = String(search?.rm ?? "").slice(0, 80);
  const isReminder = search.card === "reminder" || Boolean(reminderToken);
  const isDeposit = search.card === "deposit";
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [link, setLink] = useState<TermsLinkInfo | null>(null);
  const validLink = preview.valid && link?.ok === true && link.estimateId === id;

  // 이사 전날 안내 문자의 링크로 들어온 경우, 고객이 확인했다는 기록을 남깁니다
  useEffect(() => {
    if (!validLink || reminderToken.length < 16) return;
    void import("@/lib/reminder.functions")
      .then(({ markReminderViewed }) => markReminderViewed({ data: { token: reminderToken } }))
      .catch(() => undefined);
  }, [validLink, reminderToken]);

  const [loading, setLoading] = useState(true);
  // 고객은 링크를 열면 바로 견적서를 봅니다 (한 번 더 누르지 않습니다)
  const [openSheet, setOpenSheet] = useState(true);
  const [openFull, setOpenFull] = useState(false);
  const [openSummary, setOpenSummary] = useState<number | null>(null);
  const [paymentChoice, setPaymentChoice] = useState<"bank_transfer" | "onsite_card">("bank_transfer");
  const reservationLock = useRef(false);
  const [checked, setChecked] = useState(false);
  const [accepted, setAccepted] = useState<LocalAcceptance | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const updatingBlocked = useRef(false);
  updatingBlocked.current = saving || checked;
  useEffect(() => protectAppUpdate(() => updatingBlocked.current), []);
  /** 고객이 직접 저장할 때 쓰는 견적서 영역 */
  const sheetRef = useRef<HTMLDivElement>(null);
  /** A4 인쇄 · PDF 전용 양식 (화면 밖) */
  const printRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState<"" | "pdf" | "png">("");
  const [exportError, setExportError] = useState<string | null>(null);
  /** 「입금했습니다」 알림 상태 — 이 기기에도 기억해 두어 새로고침해도 유지됩니다 */
  const claimLock = useRef(false);
  const [claimSent, setClaimSent] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  /** 토큰이 바뀐 뒤 도착한 이전 링크 응답이 새 견적 상태를 덮어쓰지 않게 합니다 */
  const tokenRef = useRef(token);
  tokenRef.current = token;
  const setLinkFor = (reqToken: string) => (info: TermsLinkInfo | null) => {
    if (tokenRef.current === reqToken) setLink(info);
  };
  // 금액·단계·차수가 바뀌면 고객이 다시 확인해야 합니다.
  const balanceKey = link?.ok ? `${link.total ?? 0}|${link.depositPaid ?? 0}|${link.balancePaid ?? 0}|${link.interimPaid ?? 0}|${link.plannedInterim ?? 0}|${link.paymentStatus ?? ""}|${link.sheetVersion ?? ""}` : "";
  useEffect(() => {
    try {
      setClaimSent(localStorage.getItem(`jimpick.deposit.claim.${token}`) === "1");
    } catch {
      /* 저장할 수 없는 브라우저는 그냥 넘어갑니다 */
    }
  }, [token]);

  /** 고객이 잔금을 보냈다고 알립니다 — 저장 성공 응답 뒤에만 대기로 바뀌고 금액 반영은 업체 확인 후 */
  const sendBalanceClaim = async (amount: number): Promise<{ ok: boolean; error?: string }> => {
    const reqToken = token;
    const { claimCustomerDeposit } = await import("@/lib/deposit.functions");
    const r = await claimCustomerDeposit({ data: { token: reqToken, kind: "balance", confirmed: true, seenAmount: amount } });
    if (tokenRef.current !== reqToken) return { ok: false, error: "다른 견적서가 열렸습니다. 다시 확인해 주세요." };
    if (r.ok) setLink((current) => (current?.ok ? { ...current, balanceClaimPending: true, canClaimBalance: false } : current));
    void getTermsLink({ data: { token: reqToken } }).then(setLinkFor(reqToken)).catch(() => {});
    return r.ok ? { ok: true } : { ok: false, error: r.error };
  };

  /** 고객이 예약금을 보냈다고 알립니다 (금액 반영은 사장님 확인 후) */
  const sendDepositClaim = async (amount: number, kind: "deposit" | "balance") => {
    if (claimLock.current || claiming || (link?.ok ? link.depositClaimPending === true : claimSent)) return;
    claimLock.current = true;
    setClaiming(true);
    setClaimError(null);
    try {
      const { claimCustomerDeposit } = await import("@/lib/deposit.functions");
      const r = await claimCustomerDeposit({ data: { token } });
      if (r.ok) {
        setClaimSent(true);
        setLink((current) => current?.ok ? { ...current, depositClaimPending: true } : current);
        try {
          localStorage.setItem(`jimpick.deposit.claim.${token}`, "1");
        } catch {
          /* 저장할 수 없는 브라우저는 그냥 넘어갑니다 */
        }
        void getTermsLink({ data: { token } }).then(setLinkFor(token)).catch(() => {});
      } else {
        setClaimError(r.error ?? "알리지 못했습니다. 다시 시도해 주세요.");
      }
    } catch (e) {
      setClaimError(e instanceof Error ? e.message : "알리지 못했습니다. 다시 시도해 주세요.");
    } finally {
      claimLock.current = false;
      setClaiming(false);
    }
  };


  /** PDF 저장 — 브라우저 인쇄에서 「PDF로 저장」을 고르면 파일로 남습니다 */
  const savePdf = async () => {
    const el = printRef.current;
    if (!el || exporting) return;
    setExporting("pdf");
    setExportError(null);
    try {
      await printSheet(el, { title: printFileName(companyName, sentSheet?.draft.customerName ?? "", sentSheet?.draft.moveDate) });
    } catch (e) {
      setExportError(e instanceof Error ? e.message : "PDF 저장에 실패했습니다.");
    } finally {
      setExporting("");
    }
  };

  /**
   * 이미지 저장 — 견적서 전체를 세로로 긴 PNG 한 장으로 내려받습니다.
   *
   * 기기에 따라 그림으로 옮기지 못하는 경우가 있어,
   * 오래 걸리면 「만드는 중」에 머물지 않고 PDF 저장을 안내합니다.
   */
  const savePng = async () => {
    const el = sheetRef.current;
    if (!el || exporting) return;
    setExporting("png");
    setExportError(null);
    // 무슨 일이 있어도 버튼이 멈춘 채로 남지 않게 하는 안전장치
    const guard = window.setTimeout(() => {
      setExporting("");
      setExportError(
        "이 기기에서는 견적서를 그림으로 저장하지 못했습니다. 「PDF 저장」을 이용해 주세요.",
      );
    }, 20000);
    try {
      const name = `${companyName || "이사"}_이사견적서_${sheetNo || id}`;
      const r = await saveSheetAsPng(el, name);
      window.clearTimeout(guard);
      if (!r.ok) {
        setExportError(`${r.error ?? "이미지 저장에 실패했습니다."} 「PDF 저장」을 이용해 주세요.`);
      }
      setExporting("");
    } catch (e) {
      window.clearTimeout(guard);
      setExportError(
        `${e instanceof Error ? e.message : "이미지 저장에 실패했습니다."} 「PDF 저장」을 이용해 주세요.`,
      );
      setExporting("");
    }
  };

  /**
   * 고객 열람 기록 — 약관을 펼쳐 본 시각만 남깁니다.
   * 같은 화면에서 여러 번 눌러도 한 번만 보냅니다.
   */
  const termsLogged = useRef(false);
  const logTermsOpen = () => {
    if (termsLogged.current || staffMode || ownerView) return;
    termsLogged.current = true;
    void logCustomerView({ data: { token, event: "terms" } }).catch(() => {});
  };

  useEffect(() => {
    setEstimate(loadEstimateFromStorage(id));
    // 동의 완료 상태는 서버(Supabase)에 저장된 실제 기록만 믿습니다.
    // 브라우저에 남은 임시값으로 「예약 확정」을 만들지 않습니다.
    termsLogged.current = false;
    // 보안 토큰으로 이 견적 한 건만 조회합니다 (다른 견적번호로는 열리지 않습니다)
    const reqToken = token;
    void getTermsLink({ data: { token, ownerView } })
      .then((info) => {
        if (tokenRef.current !== reqToken) return;
        setLink(info);
        // 고객이 실제로 링크를 연 것만 기록합니다 (직원용 화면은 세지 않습니다)
        if (preview.valid && info.ok && info.estimateId === id && !staffMode && !ownerView) {
          void logCustomerView({ data: { token, event: "sheet" } }).catch(() => {});
        }
        if (info.ok && info.acceptedAt) {
          setAccepted({
            estimateId: id,
            termsName: info.termsName ?? TERMS_NAME,
            termsVersion: info.termsVersion ?? TERMS_VERSION,
            termsEffectiveAt: info.termsEffectiveAt ?? TERMS_EFFECTIVE_AT,
            termsSnapshot: "",
            sheetVersion: info.sheetVersion ?? 1,
            accepted: true,
            acceptedAt: new Date(info.acceptedAt).getTime(),
            method: info.acceptMethod ?? "웹 링크 · 확인란 선택",
            token,
          });
        }
      })
      .catch(() => { if (tokenRef.current === reqToken) setSaveError("최신 정보를 불러오지 못했습니다. 다시 시도해 주세요."); })
      .finally(() => { if (tokenRef.current === reqToken) setLoading(false); });
  }, [id, token, staffMode, ownerView, preview.valid]);

  // 업체가 입금을 확인하면 새로고침 없이도 다음 단계(잔금 입금)가 보이도록 저장된 기록을 다시 읽습니다.
  useEffect(() => {
    if (!token || staffMode || ownerView) return;
    let alive = true;
    let inFlight = false;
    const refresh = () => {
      if (document.visibilityState !== "visible" || inFlight) return;
      inFlight = true;
      const reqToken = token;
      void getTermsLink({ data: { token } })
        .then((info) => { if (alive && tokenRef.current === reqToken) setLink(info); })
        .catch(() => {})
        .finally(() => { inFlight = false; });
    };
    const timer = window.setInterval(refresh, 10000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      alive = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [token, staffMode, ownerView]);

  const localCalc = useMemo(() => (validLink && estimate ? calcEstimate(estimate) : null), [estimate, validLink]);

  /**
   * 사장님이 문자를 보낼 때 함께 담아 둔 견적서 원본.
   * 이게 있으면 사장님 화면과 똑같은 견적서를 그대로 보여 줍니다.
   */
  const sentSheet = useMemo(() => {
    const raw = preview.valid && link?.ok && link.estimateId === id ? link.sheetSnapshot : null;
    if (!raw) return null;
    try {
      const v = JSON.parse(raw) as {
        draft?: Estimate;
        rooms?: SheetRoom[];
        parts?: { label: string; amount: number }[];
        total?: number;
      };
      if (!v?.draft || !Array.isArray(v.rooms)) return null;
      // 품목 그림은 각 카드에 고정된 주소로만 그립니다(다른 견적과 공용인 등록 목록을 쓰지 않음)
      return {
        draft: v.draft,
        rooms: v.rooms,
        parts: Array.isArray(v.parts) ? v.parts : [],
        total: typeof v.total === "number" ? v.total : 0,
      };
    } catch {
      return null;
    }
  }, [id, link, preview.valid]);

  // 실제 데이터: 서버(토큰 조회) 우선, 없으면 이 기기에 저장된 견적
  const customerName = validLink ? link.customerName ?? "" : "";
  const moveDate = ymd(validLink ? link.moveDate : null);
  // 위쪽 요약 금액과 아래 견적서 금액이 서로 다르면 안 됩니다.
  // 금액 수정 후에는 계약에 저장된 최신 총액을 우선합니다.
  const total =
    validLink && typeof link.total === "number" && link.total > 0
      ? link.total
      : validLink && sentSheet && sentSheet.total > 0
        ? sentSheet.total
        : 0;
  const contactPhone = formatTel(validLink ? link.contactPhone ?? "" : "");
  const companyName = (validLink ? link.companyName ?? "" : "").trim();
  /** 견적서 번호 — 서버(토큰) 값을 먼저 씁니다 */
  const sheetNo = ((link?.ok ? link.sheetNo : "") || estimate?.sheetNo || "").trim();
  const hasData = Boolean(validLink && customerName && moveDate && total > 0);
  /** 실제로 입금 확인된 예약금 — 사장님이 확인한 금액만 들어옵니다 */
  const paidDeposit = Math.max(0, (validLink ? (link.depositPaid ?? 0) : 0) || 0);
  const storageMove = Boolean(sentSheet?.draft && usesStorage(sentSheet.draft));

  const depositClaimSlot = (() => {
    if (!hasData || (link?.reservationPaymentChoice ?? paymentChoice) === "onsite_card") return null;
    const due = customerPaymentDue(total, paidDeposit, link?.balancePaid ?? 0, link?.paymentStatus ?? "unpaid", sheetPlannedDeposit(total, validLink ? link.sheetSnapshot : null), link?.interimPaid ?? 0);
    const interimPlan = storagePaymentPlan({ total, plannedDeposit: sheetPlannedDeposit(total, link?.sheetSnapshot), plannedInterim: link?.plannedInterim ?? 0, depositPaid: paidDeposit, interimPaid: link?.interimPaid ?? 0, balancePaid: link?.balancePaid ?? 0 });
    const label = due.kind === "balance" ? "잔금" : "예약금";
    const errorBox = claimError && (
      <div className="mt-2 rounded-[12px] bg-[#FBEAEA] p-2.5 text-[15px] font-bold text-[#D95C5C]">{claimError}</div>
    );
    const confirmedDeposit = paidDeposit > 0 && (
      <div className="rounded-[14px] border border-[#BFE7CE] bg-[#F1FBF4] px-4 py-3.5">
        <div className="text-center text-[16px] font-black text-[#3E9B78]">예약금 입금이 확인되었습니다</div>
      </div>
    );
    const confirmedInterim = storageMove && (link?.interimPaid ?? 0) > 0 && (
      <div className="rounded-[14px] border border-[#BFE7CE] bg-[#F1FBF4] px-4 py-3.5" data-interim-confirmed>
        <div className="text-center text-[16px] font-black text-[#3E9B78]">중도금 입금이 확인되었습니다</div>
      </div>
    );
    const confirmedBalance = (link?.balancePaid ?? 0) > 0 && (
      <div className="rounded-[14px] border border-[#BFE7CE] bg-[#F1FBF4] px-4 py-3.5" data-balance-confirmed>
        <div className="text-center text-[16px] font-black text-[#3E9B78]">잔금 입금이 확인되었습니다.</div>
      </div>
    );
    const confirmedPayments = <>{confirmedDeposit}{confirmedInterim}</>;
    if (storageMove && (link?.plannedInterim ?? 0) > 0 && paidDeposit > 0 && interimPlan.interimDue > 0) {
      return <div className="space-y-2">{confirmedPayments}<div className="flex justify-between gap-3 py-2 text-base font-bold"><span>중도금</span><span>{won(interimPlan.interimDue)}</span></div><p className="text-sm text-muted-foreground">출발지 작업 완료 후 · 보관 입고</p>{!ownerView && !staffMode && link?.canClaimInterim !== true && link?.interimClaimPending !== true && <p className="text-sm text-muted-foreground">출발지 작업이 끝나면 중도금 입금 버튼이 열립니다.</p>}{!ownerView && !staffMode && <InterimClaimPanel token={token} due={interimPlan.interimDue} pending={link?.interimClaimPending === true} canClaim={link?.canClaimInterim === true} onSaved={() => { setLink(current => current?.ok ? { ...current, interimClaimPending: true } : current); void getTermsLink({ data: { token } }).then(setLinkFor(token)).catch(() => {}); }} />}</div>;
    }
    if (due.amount <= 0) {
      return (
        <div className="space-y-2">
          {confirmedPayments}
          {confirmedBalance}
          <div className="rounded-[14px] border border-[#BFE7CE] bg-[#F1FBF4] px-4 py-3.5">
            <div className="text-center text-[16px] font-black text-[#3E9B78]">
              {storageMove && link?.paymentStatus !== "completed" ? "입금 확인 완료 · 업체 최종 결제 확인 대기" : paidDeposit > 0 ? "결제가 완료되었습니다" : "예약금 입금이 확인되었습니다"}
            </div>
          </div>
        </div>
      );
    }
    if (due.kind === "balance") {
      const canClaim = !ownerView && !staffMode && link?.ok === true && link.canClaimBalance === true;
      const settle = sentSheet?.draft ? storageSettlement(sentSheet.draft) : null;
      const settlePending = Boolean(settle?.deferred && !settle.ready);
      const balanceState = link?.ok && link.balanceClaimPending === true && !ownerView && !staffMode ? "pending" : canClaim && !settlePending ? "form" : "hidden";
      const paidSoFar = paidDeposit + (link?.interimPaid ?? 0) + (link?.balancePaid ?? 0);
      return <div className="space-y-2">
        {confirmedPayments}
        {settle?.deferred && sentSheet?.draft && (settlePending
          ? <div className="rounded-[14px] border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 text-center text-[15px] font-bold text-[#B45309]" data-storage-settlement="pending">최종 정산 준비 중 · 보관 종료일이 확정되면 보관료와 남은 잔금을 안내해 드립니다.</div>
          : <div className="space-y-1 rounded-[14px] border border-border bg-muted px-4 py-3 text-[15px]" data-storage-settlement="ready">
              <div className="space-y-0.5"><div>보관 기간</div><div className="flex flex-wrap gap-x-1 font-bold"><span className="whitespace-nowrap">{ymd(sentSheet.draft.storageStart)}</span><span className="whitespace-nowrap">~ {ymd(sentSheet.draft.storageEnd)}</span></div><div className="whitespace-nowrap font-bold">총 {settle.days}일</div></div>
              <div className="flex justify-between gap-3"><span>보관료</span><span className="font-bold">{won(settle.fee ?? 0)}</span></div>
              <div className="flex justify-between gap-3"><span>최종 정산금액</span><span className="font-bold">{won(total)}</span></div>
              <div className="flex justify-between gap-3"><span>이미 받은 금액</span><span className="font-bold">{won(paidSoFar)}</span></div>
              <div className="flex justify-between gap-3"><span>남은 잔금</span><span className="font-bold">{won(Math.max(0, total - paidSoFar))}</span></div>
            </div>)}
        {storageMove && (ownerView || staffMode) && <><p className="text-sm font-bold">{(link?.interimPaid ?? 0) > 0 ? `중도금 입금 확인 완료 · ${won(link?.interimPaid ?? 0)}` : "중도금: 금액 미정"}</p><p className="text-sm text-muted-foreground">중도금 · 출발지 작업 완료 후 / 잔금 · 도착지 작업 완료 후</p></>}
        <div className="flex items-center justify-between py-2 text-base font-bold text-foreground"><span>잔금</span><span>{won(due.amount)}</span></div>
        {paidDeposit > 0 && <BalanceClaimPanel state={balanceState} amount={due.amount} storage={storageMove} resetKey={`${token}|${balanceKey}|${due.amount}`} onSubmit={sendBalanceClaim} />}
      </div>;
    }
    const pending = link?.ok ? link.depositClaimPending === true : claimSent;
    if (pending) {
      return (
        <div className="space-y-2">
          {confirmedPayments}
          <div className="rounded-[14px] border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3.5">
            <div className="text-center text-[15.5px] font-bold leading-snug text-[#B45309]">
              {label} {won(due.amount)} 입금 확인 대기
            </div>
            {errorBox}
          </div>
        </div>
      );
    }
    return (
      <div className="space-y-2">
        {confirmedPayments}
        <div className="rounded-[14px] border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3.5">
          <Button variant="customerDeposit"
            type="button"
            onClick={() => void sendDepositClaim(due.amount, due.kind)}
            disabled={claiming}
            className="h-auto w-full rounded-[14px] py-3.5 text-[17px] font-black"
          >
            {claiming ? "알리는 중…" : storageMove ? "예약금 입금했습니다" : "입금했습니다"}
          </Button>
          <div className="mt-1.5 text-center text-[14px] font-semibold text-[#8A6D1B]">
            업체가 예약금 입금을 확인한 후 예약이 확정됩니다.
          </div>
          {errorBox}
        </div>
      </div>
    );
  })();

  const selectedItems = (estimate?.rooms ?? []).flatMap((room) =>
    Object.entries(room.items)
      .filter(([, qty]) => qty > 0)
      .map(([itemId, qty]) => {
        const catalog = ITEM_CATALOG.find((i) => i.id === itemId);
        return { id: itemId, room: room.name, name: [estimate?.itemNames?.[itemId], estimate?.customItems?.find((c) => c.id === itemId)?.name, catalog?.name, itemNameById(itemId)].find((n) => !isPlaceholderName(n, itemId)) || UNKNOWN_ITEM_NAME, qty, disposal: !!room.disposal?.[itemId] };
      }),
  );
  const enabledOptions = (estimate?.options ?? []).filter((o) => o.enabled);

  const confirmReservation = async () => {
    if (!checked || saving || reservationLock.current || !hasData) return;
    reservationLock.current = true;
    setSaving(true);
    setSaveError(null);
    const snapshot = termsSnapshot();
    // 동의한 그 순간의 견적서를 글로 남깁니다.
    // 사장님이 나중에 견적서를 고쳐도 이 내용은 바뀌지 않습니다.
    const estimateSnapshot = JSON.stringify(
      {
        견적번호: sheetNo ?? null,
        차수: link?.sheetVersion ?? estimate?.sheetVersion ?? 1,
        고객명: link?.customerName ?? estimate?.customerName ?? "",
        이사일: link?.moveDate ?? estimate?.moveDate ?? "",
        출발지: estimate?.fromAddress ?? "",
        도착지: estimate?.toAddress ?? "",
        차량: estimate ? { "1톤": estimate.truck1t, "5톤": estimate.truck5t } : null,
        품목: selectedItems,
        옵션: enabledOptions.map((o) => ({ 이름: o.name, 금액: roundUpOptionPrice(o.price), 별도: o.separate })),
        총견적금액: link?.total ?? localCalc?.total ?? estimate?.total ?? 0,
        확인시각: new Date().toISOString(),
      },
      null,
      1,
    );
    if (estimateSnapshot.length > 190_000) {
      setSaveError("견적 자료가 너무 큽니다. 업체에 문의해 주세요.");
      reservationLock.current = false; setSaving(false); return;
    }
    const rec: LocalAcceptance = {
      estimateId: estimate?.id ?? id,
      termsName: TERMS_NAME,
      termsVersion: TERMS_VERSION,
      termsEffectiveAt: TERMS_EFFECTIVE_AT,
      termsSnapshot: snapshot,
      sheetVersion: link?.sheetVersion ?? estimate?.sheetVersion ?? 1,
      accepted: true,
      acceptedAt: Date.now(),
      method: "웹 링크 · 확인란 선택",
      token,
    };
    try {
      const r = await acceptTerms({
        data: {
          token,
          termsSnapshot: snapshot,
          estimateSnapshot,
          reservationPaymentChoice: paymentChoice,
          acceptMethod: "웹 링크 · 확인란 선택",
        },
      });
      if (!r.ok) {
        setSaveError(
          r.error ??
            (r.full
              ? "해당 날짜는 예약이 마감되었습니다(하루 2건)."
              : "동의 기록을 저장하지 못했습니다. 다시 시도해 주세요."),
        );
        reservationLock.current = false;
        setSaving(false);
        return;
      }

      if (r.acceptedAt) rec.acceptedAt = new Date(r.acceptedAt).getTime();
    } catch {
      setSaveError("네트워크 문제로 동의 기록을 저장하지 못했습니다. 다시 시도해 주세요.");
      reservationLock.current = false;
      setSaving(false);
      return;
    }
    const refreshed = await getTermsLink({ data: { token } }).catch(() => null);
    if (refreshed?.ok) setLink(refreshed);
    else setLink(current => current?.ok ? { ...current, reservationPaymentChoice: paymentChoice, cardRequestedAt: paymentChoice === "onsite_card" ? new Date().toISOString() : null } : current);
    reservationLock.current = false;
    writeAcceptance(rec);
    setAccepted(rec);
    setSaving(false);
  };

  const shell = (children: React.ReactNode) => (
    <div className="min-h-[100dvh] w-full overflow-x-hidden bg-white">
      <div className="mx-auto w-full max-w-[430px] px-4 pb-12">{children}</div>
    </div>
  );

  if (loading) {
    return shell(
      <div className="py-24 text-center text-[16px] font-semibold text-[#6B7280]">
        불러오는 중...
      </div>,
    );
  }

  /* ───────── 직원용(금액 미공개) ───────── */
  if (staffMode) {
    return shell(
      <div className="space-y-4 pt-5">
        <h1 className="text-center text-[26px] font-black text-[#25282D]">작업 지시서</h1>
        {!estimate ? (
          <Card>
            <div className="text-[16px] font-semibold text-[#6B7280]">
              정보를 불러올 수 없습니다.
            </div>
          </Card>
        ) : (
          <>
            <Card className="space-y-2 text-[16px]">
              <div className="text-[17px] font-black">이사 정보</div>
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-[#25282D]" />
                <span>{estimate.customerName}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#25282D]" />
                <span>
                  {ymd(estimate.moveDate)} {estimate.moveTime}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-[#25282D]" />
                <span>{estimate.moveType}</span>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 text-[#25282D]" />
                <div className="min-w-0 flex-1">
                  <TmapAddress label="출발지" address={estimate.fromAddress} x={estimate.fromX} y={estimate.fromY}>
                    출발: {estimate.fromAddress} {estimate.fromDetail}
                  </TmapAddress>
                  {estimate.toAddress?.trim() && (
                    <TmapAddress label="도착지" address={estimate.toAddress} x={estimate.toX} y={estimate.toY}>
                      도착: {estimate.toAddress} {estimate.toDetail}
                    </TmapAddress>
                  )}
                </div>
              </div>
              <div className="text-[#6B7280]">
                1톤 {estimate.truck1t}대 · 5톤 {estimate.truck5t}대 · 사다리차 {estimate.ladder}대
              </div>
              <div className="rounded-xl bg-[#F7F8F5] p-3 font-bold text-[#25282D]">
                금액 미공개
              </div>
            </Card>
            <Card className="space-y-2">
              <div className="flex items-center gap-2 text-[17px] font-black">
                <Package className="h-4 w-4 text-[#25282D]" /> 선택한 품목
              </div>
              {selectedItems.length === 0 ? (
                <div className="text-[16px] text-[#6B7280]">선택된 품목이 없습니다.</div>
              ) : (
                <CustomerItemGrid items={selectedItems} />
              )}
            </Card>
            {enabledOptions.length > 0 && (
              <Card className="space-y-2">
                <div className="text-[17px] font-black">추가 옵션</div>
                {enabledOptions.map((o) => (
                  <div key={o.id} className="flex justify-between text-[16px]">
                    <span className="flex min-w-0 items-center gap-2"><OptionArt option={o} /><span className="break-words">{o.name}</span></span>
                    <span className="font-medium">포함</span>
                  </div>
                ))}
              </Card>
            )}
          </>
        )}
      </div>,
    );
  }

  /* ───────── 링크가 맞지 않을 때 ─────────
     토큰이 없거나 만료·폐기된 링크에서는 고객 정보와 동의 화면을 아예 보여 주지 않습니다. */
  if (link && !link.ok && link.staffBlocked) {
    return shell(
      <div className="py-20 text-center">
        <div className="text-[18px] font-black text-[#25282D]">고객 전용 견적서입니다.</div>
        <div className="mt-2 text-[15px] font-medium text-[#6B7280]">{link.error}</div>
      </div>,
    );
  }
  if (!validLink || (isReminder && reminderToken.length < 16)) {
    return shell(
      <div className="py-20 text-center">
        <div className="text-[18px] font-black text-[#25282D]">
          유효하지 않거나 만료된 링크입니다.
        </div>
        <div className="mt-2 text-[15px] font-medium text-[#6B7280]">
          견적서를 보내 준 이사업체에 새 링크를 요청해 주세요.
        </div>
      </div>,
    );
  }

  /* ───────── 고객용 ───────── */
  return shell(
    <div className="pt-3">
      {/* 보안 안내 */}
      <div className="flex justify-center">
        <span className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-[14px] font-bold text-[#25282D] shadow-[0_2px_10px_rgba(17,24,39,0.10)]">
          <ShieldCheck className="h-[18px] w-[18px] text-[#3E9B78]" /> 보안이 적용된 안전한
          링크입니다
        </span>
      </div>

      {/* 제목 */}
      <h1 className="mt-4 mb-1 text-center text-[26px] font-black leading-tight text-[#25282D] sm:text-[30px]">
        {isReminder ? "내일 이사 일정 안내" : isDeposit ? "예약금 및 예약 확인" : "이사 견적서 · 표준약관"}
      </h1>

      {isReminder && (
        <div className="mt-4 space-y-2 border-y border-border py-5 text-[16px] text-foreground">
          {customerName && <p className="font-bold">{customerName} 고객님, 내일은 예약하신 이사일입니다.</p>}
          {moveDate && <p>이사일: {moveDate}</p>}
          {sentSheet?.draft.moveTime?.trim() && <p>이사 예정 시간: {sentSheet.draft.moveTime.trim()}</p>}
          {sentSheet?.draft.fromAddress?.trim() && <p>출발지: {[sentSheet.draft.fromAddress, sentSheet.draft.fromDetail].filter(Boolean).join(" ")}</p>}
          {sentSheet?.draft.toAddress?.trim() && <p>도착지: {[sentSheet.draft.toAddress, sentSheet.draft.toDetail].filter(Boolean).join(" ")}</p>}
          <p>원활한 이사를 위해 귀중품과 개인 소지품을 미리 확인해 주세요.</p>
        </div>
      )}
      {isDeposit && hasData && (
        <div className="mt-4 space-y-2 border-y border-border py-5 text-[16px] text-foreground">
          {customerName && <p className="font-bold">{customerName} 고객님, 예약금 입금 및 예약 내용을 확인해 주세요.</p>}
        </div>
      )}

      {/* 정보를 못 불러온 경우에만 안내합니다 */}
      {!hasData && (
        <div className="mt-4 rounded-[14px] bg-white px-4 py-6 text-center text-[16px] font-bold text-[#6B7280] shadow-[0_2px_12px_rgba(17,24,39,0.10)]">
          정보를 불러올 수 없습니다
        </div>
      )}

      {/* 견적서 상세 */}
      {/* 이 기기에 견적 원본이 없을 때 — 링크로 받아 온 값만으로 보여 줍니다 */}
      {/* 사장님이 보낸 견적서 원본 — 사장님 화면과 똑같이 보입니다 */}
      {openSheet && sentSheet && (
        <div className="jp-customer-sheet-frame mt-4 rounded-[14px]">
          <EstimateSheet
            ref={sheetRef}
            draft={sentSheet.draft}
            rooms={sentSheet.rooms}
            parts={sentSheet.parts}
            total={total}
            reservationPaymentChoice={link?.reservationPaymentChoice ?? paymentChoice}
            cardRequestedAt={link?.cardRequestedAt}
            cardConfirmedAt={link?.cardConfirmedAt}
            paidDeposit={paidDeposit}
            paidBalance={link?.balancePaid ?? 0}
            paidInterim={link?.interimPaid ?? 0}
            paymentStatus={link?.ok ? link.paymentStatus ?? null : null}
            depositClaimPending={link?.ok ? link.depositClaimPending === true : claimSent}
            depositClaimSlot={ownerView ? null : depositClaimSlot}
            companyName={companyName}
            companyPhone={contactPhone}
            acceptedAt={accepted ? new Date(accepted.acceptedAt).toISOString() : null}
            acceptedSheetVersion={accepted?.sheetVersion ?? null}
            acceptedTermsVersion={accepted?.termsVersion ?? null}
            forCustomer
            onTermsOpen={logTermsOpen}
          />
        </div>
      )}

      {openSheet && !sentSheet && !(estimate && localCalc) && hasData && (
        <div className="jp-customer-sheet-frame mt-4">
          <Card className="space-y-2 text-[16px]">
            <div className="text-[17px] font-black">견적서 요약</div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#6B7280]">고객</span>
              <span className="min-w-0 truncate font-bold">{customerName} 고객님</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[#6B7280]">이사일</span>
              <span className="font-bold">{moveDate}</span>
            </div>
            {estimate?.sizeTab?.trim() && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#6B7280]">출발지 평수</span>
                <span className="font-bold">{estimate.sizeTab.trim()}</span>
              </div>
            )}
            {estimate?.sizeTab?.trim() && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#6B7280]">도착지 평수</span>
                <span className="font-bold">{estimate.toSizeTab?.trim() || "미입력"}</span>
              </div>
            )}

            {sheetNo && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#6B7280]">견적번호</span>
                <span className="min-w-0 truncate font-bold">{sheetNo}</span>
              </div>
            )}
            <div className="mt-1 flex items-center justify-between gap-3 border-t border-[#E5E7EB] pt-2">
              <span className="text-[17px] font-black">총 견적금액</span>
              <span className="text-[20px] font-black text-[#25282D]">{won(total)}</span>
            </div>
            <p className="pt-1 text-[14px] leading-relaxed text-[#6B7280]">
              품목·차량·옵션이 담긴 자세한 내역은 담당자에게 문의해 주세요.
            </p>
          </Card>
        </div>
      )}

      {openSheet && !sentSheet && estimate && localCalc && (
        <div className="jp-customer-sheet-frame mt-4 space-y-4">
          <Card className="space-y-2 text-[16px]">
            <div className="text-[17px] font-black">이사 정보</div>
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-[#25282D]" />
              <span className="min-w-0 truncate">
                {estimate.customerName} · {formatTel(estimate.phone)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-[#25282D]" />
              <span>{estimate.moveType}</span>
            </div>
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#25282D]" />
              <div className="min-w-0 flex-1">
                <TmapAddress label="출발지" address={estimate.fromAddress} x={estimate.fromX} y={estimate.fromY}>
                  출발: {estimate.fromAddress} {estimate.fromDetail}
                </TmapAddress>
                {estimate.toAddress?.trim() && (
                  <TmapAddress label="도착지" address={estimate.toAddress} x={estimate.toX} y={estimate.toY}>
                    도착: {estimate.toAddress} {estimate.toDetail}
                  </TmapAddress>
                )}
              </div>
            </div>
            <div className="text-[#6B7280]">
              거리 {routeDistanceText(estimate)} ·{" "}
              {workConditionSummary(estimate)
                .split(LADDER_SEPARATE_TEXT)
                .map((part, i, arr) => (
                  <span key={i}>
                    {part}
                    {i < arr.length - 1 && (
                      <span className="font-bold text-[#E8590C]">{LADDER_SEPARATE_TEXT}</span>
                    )}
                  </span>
                ))}
            </div>
            {Number(estimate.workers) > 0 && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#6B7280]">남자 작업자</span>
                <span className="font-bold">{Math.floor(Number(estimate.workers))}명</span>
              </div>
            )}
            {Number(estimate.kitchenStaff) > 0 && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-[#6B7280]">주방 작업자</span>
                <span className="font-bold">{Math.floor(Number(estimate.kitchenStaff))}명</span>
              </div>
            )}
            {estimate.memo?.trim() && (
              <div className="whitespace-pre-wrap break-words rounded-xl bg-[#F7F8F5] p-3">
                <span className="font-semibold">고객 메모:</span> {estimate.memo}
              </div>
            )}
            {estimate.specialTerms?.trim() && (
              <div className="whitespace-pre-wrap break-words rounded-xl bg-muted p-3 text-foreground">
                <span className="font-semibold">특약사항:</span> {estimate.specialTerms}
              </div>
            )}
          </Card>

          <Card className="space-y-2">
            <div className="flex items-center gap-2 text-[17px] font-black">
              <Package className="h-4 w-4 text-[#25282D]" /> 선택한 품목
            </div>
            {selectedItems.length === 0 ? (
              <div className="text-[16px] text-[#6B7280]">선택된 품목이 없습니다.</div>
            ) : (
              <div className="max-h-80 overflow-auto">
                <CustomerItemGrid items={selectedItems} />
              </div>
            )}
          </Card>

          {enabledOptions.length > 0 && (
            <Card className="space-y-2">
              <div className="text-[17px] font-black">추가 옵션</div>
              {enabledOptions.map((o) => (
                <div key={o.id} className="flex justify-between text-[16px]">
                  <span className="flex min-w-0 items-center gap-2"><OptionArt option={o} /><span className="break-words">{o.name}</span></span>
                  <span className="font-medium">{o.separate ? "별도" : won(roundUpOptionPrice(o.price))}</span>
                </div>
              ))}
            </Card>
          )}

          <Card className="space-y-2">
            <div className="text-[17px] font-black">견적 내역</div>
            {localCalc.parts.map((p) => (
              <div key={p.label} className="flex justify-between text-[16px]">
                <span className="text-[#6B7280]">{p.label}</span>
                <span className="font-semibold">{won(p.amount)}</span>
              </div>
            ))}
            <div className="flex justify-between border-t border-[#E5E7EB] pt-2 text-[17px] font-black">
              <span>합계</span>
              <span className="text-[#25282D]">{won(total)}</span>
            </div>
          </Card>

          <Card className="space-y-2.5">
            <div className="text-[17px] font-black">계약 진행 안내</div>
            <div className="flex items-center justify-between text-[16px]">
              <span className="inline-flex items-center gap-2 text-[#6B7280]">
                <User className="h-4 w-4 text-[#25282D]" /> 담당자
              </span>
              <span className="font-bold">{estimate.staffName?.trim() || "담당자"}</span>
            </div>
            <div className="flex items-center justify-between text-[16px]">
              <span className="inline-flex items-center gap-2 text-[#6B7280]">
                <Phone className="h-4 w-4 text-[#25282D]" /> 연락처
              </span>
              {contactPhone ? (
                <a
                  href={`tel:${contactPhone.replace(/-/g, "")}`}
                  className="font-black text-[#25282D] underline"
                >
                  {contactPhone}
                </a>
              ) : (
                <span className="font-bold text-[#6B7280]">업체 연락처 미입력</span>
              )}
            </div>
            <div className="flex items-start justify-between gap-3 text-[16px]">
              <span className="inline-flex items-center gap-2 whitespace-nowrap text-[#6B7280]">
                <Landmark className="h-4 w-4 text-[#25282D]" /> 입금 계좌
              </span>
              <span className="min-w-0 text-right font-bold">
                {estimate.bankAccount?.trim() ? (
                  <>
                    <div>{estimate.bankName?.trim()}</div>
                    <BankAccountActions
                      bankName={estimate.bankName?.trim() ?? ""}
                      accountNumber={estimate.bankAccount.trim()}
                      accountHolder={estimate.bankHolder?.trim() ?? ""}
                      className="text-[16px] text-[#25282D]"
                    />
                    {estimate.bankHolder?.trim() && (
                      <div className="text-[15px] font-semibold text-[#6B7280]">
                        예금주 {estimate.bankHolder.trim()}
                      </div>
                    )}
                  </>
                ) : (
                  <span className="text-[#6B7280]">계좌번호 미입력</span>
                )}
              </span>
            </div>
          </Card>

          {/* 입금 계좌 카드 바로 아래 — 예약금 입금 알림 영역 */}
          {depositClaimSlot}
        </div>
      )}

      {/* A4 인쇄 · PDF 전용 양식 — 화면에는 보이지 않고 「PDF 저장」에서만 씁니다 */}
      {sentSheet && (
        <PrintSheetPortal
          ref={printRef}
          draft={sentSheet.draft}
          rooms={sentSheet.rooms}
          parts={sentSheet.parts}
          total={total}
          companyName={companyName}
          companyPhone={contactPhone}
          ownerName={validLink ? link.ownerName ?? "" : ""}
          stampUrl={validLink ? link.stampUrl ?? null : null}
          hideBank={(link?.reservationPaymentChoice ?? paymentChoice) === "onsite_card"}
        />
      )}

      {/* 고객이 직접 저장하기 */}
      {sentSheet && (
        <div className="mt-3">
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => void savePdf()}
              disabled={!!exporting}
              className="rounded-[14px] border-2 border-[#3578C8] bg-white py-3.5 text-[17px] font-black text-[#25282D] disabled:opacity-50"
            >
              {exporting === "pdf" ? "여는 중…" : "PDF 저장"}
            </button>
            <button
              onClick={() => void savePng()}
              disabled={!!exporting}
              className="rounded-[14px] border-2 border-[#3578C8] bg-white py-3.5 text-[17px] font-black text-[#25282D] disabled:opacity-50"
            >
              {exporting === "png" ? "만드는 중…" : "이미지 저장"}
            </button>
          </div>
          <div className="mt-1.5 text-center text-[15px] text-[#6B7280]">
            PDF 저장은 인쇄 화면에서 「PDF로 저장」을 골라 주세요.
          </div>
          {exportError && (
            <div className="mt-2 rounded-[14px] bg-[#FBEAEA] p-3 text-[15px] font-bold text-[#D95C5C]">
              {exportError}
            </div>
          )}
        </div>
      )}

      {/* 동의 · 예약 요청 */}
      {ownerView ? (
        <div className="mt-4 rounded-[14px] bg-white p-4 text-center text-[15px] font-bold text-[#6B7280]">
          관리자·업체 보기 전용 화면입니다{accepted ? ` · 고객 동의 ${new Date(accepted.acceptedAt).toLocaleString("ko-KR")}` : ""}
        </div>
      ) : accepted ? (
        <div className="mt-4 rounded-[14px] border-2 border-[#3578C8] bg-white p-4">
          <div className="inline-flex items-center gap-2 text-[19px] font-black text-[#1D4ED8]">
            <CheckCircle2 className="h-6 w-6" /> {link?.reservationPaymentChoice === "onsite_card" ? link.paymentStatus === "completed" ? "결제 완료 · 남은 금액 0원" : link.cardConfirmedAt ? "예약 확정 · 현장 카드 결제 예정" : "예약 확인 대기" : "예약 요청이 접수되었습니다"}
          </div>
          <div className="mt-1 text-[16px] text-[#25282D]">
            동의 일시: {new Date(accepted.acceptedAt).toLocaleString("ko-KR")}
          </div>
          <div className="text-[16px] text-[#6B7280]">
            적용 약관: {accepted.termsName} {accepted.termsVersion} · {accepted.method}
          </div>
        </div>
      ) : (
        <>
          <CardReservationChoice value={paymentChoice} disabled={saving} onChange={setPaymentChoice} />
          <label className="mt-4 flex items-center gap-3 py-1 text-[17px] font-bold text-[#25282D]">
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => setChecked(e.target.checked)}
              className="peer sr-only"
            />
            {/* 선택 전 흰 배경·밝은 회색 테두리, 선택 후 밝은 파랑 배경·흰 체크 */}
            <span
              aria-hidden="true"
              className={`flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-[8px] border-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#2F80ED] ${
                checked ? "border-[#2F80ED] bg-[#2F80ED]" : "border-[#CBD5E1] bg-white"
              }`}
            >
              {checked && <Check className="h-[19px] w-[19px] text-white" strokeWidth={3.2} />}
            </span>
            견적서와 약관을 확인했습니다

          </label>
          {saveError && (
            <div className="mt-3 rounded-xl bg-[#FBEAEA] p-3 text-[15px] font-semibold text-[#D95C5C]">
              {saveError}
            </div>
          )}
          <Button
            onClick={() => void confirmReservation()}
            disabled={!checked || saving || !hasData}
            className="mt-3 inline-flex h-auto min-h-14 w-full items-center justify-center gap-2.5 rounded-xl bg-[#2F80ED] py-4 text-[22px] font-black text-white shadow-[0_4px_12px_rgba(47,128,237,0.35)] disabled:bg-[#93C5FD] disabled:text-white disabled:shadow-none"

          >
            <CheckCircle2 className="h-[26px] w-[26px]" strokeWidth={2.2} />
            {saving ? "요청 중..." : "동의하고 예약 요청"}
          </Button>
        </>
      )}

      {/* 문의하기 */}
      <a
        href={contactPhone ? `tel:${contactPhone.replace(/-/g, "")}` : undefined}
        className="mt-3 inline-flex h-auto min-h-14 w-full items-center justify-center gap-2.5 rounded-xl border-2 border-[#3578C8] bg-white py-3.5 text-[20px] font-black text-[#25282D]"
      >
        <Headphones className="h-[24px] w-[24px]" strokeWidth={1.9} /> 문의하기
      </a>
      <div className="jp-hero-stage mt-4" style={{ minHeight: 0 }}><p className="jp-hero-bubble whitespace-pre-line" data-share-bubble>{shareBubbleText({ accepted: Boolean(accepted), paymentStatus: link?.ok ? link.paymentStatus ?? null : null, depositPaid: paidDeposit, interimPaid: link?.ok ? link.interimPaid ?? 0 : 0, balancePaid: link?.ok ? link.balancePaid ?? 0 : 0, storage: storageMove, depositClaimPending: link?.ok ? link.depositClaimPending === true : claimSent, interimClaimPending: link?.ok && link.interimClaimPending === true, balanceClaimPending: link?.ok && link.balanceClaimPending === true })}</p><CharacterImg pose="document" size={120} className="jp-hero-char" /></div>
    </div>,
  );
}
