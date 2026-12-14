import { CardReservationPanel } from "./CardReservation";
import { TmapAddress } from "./TmapAddress";
import { TrialPhoneVerify } from "./TrialPhoneVerify";
import { DeletedIntakeRequests } from "./DeletedIntakeRequests";
import { intakeVisitVisible } from "@/lib/intake-visit-visible";
import { activeHouseOf, houseLabel, roomHouse } from "@/lib/house-workspace";
import { PaymentSmsButton } from "./PaymentSmsButton";
import { extraLadderIncluded } from '@/lib/multi-origin';
import { OptionAddDialog } from "./OptionAddDialog";
import { OptionArt } from "./OptionArt";
import { DepositPanel } from "./DepositPanel";
import { addressWithBuilding } from "@/lib/address-label";
import { StaffSendScreen } from "./StaffSendScreen";
import { paymentReview, paymentDiffNote, PAYMENT_REVIEW_BORDER } from "@/lib/payment-review";
import { NotificationBell } from "./NotificationBell";
import { isWaitingHistoryTarget } from "@/lib/history-focus";
import { homeReservationStageOf, homeReviewStages, homeInterimEligible, latestTermsByEstimate, HOME_STAGE_LABEL, type HomeReservationStage } from "@/lib/home-reservation-stage";
import { WorkerContacts } from "./WorkerContacts";
import { workerSmsHref, type WorkerContact } from "@/lib/worker-contact";
import { RoomPickedStrip } from "./RoomPickedStrip";
import { ItemListLayer, ItemPickerCard, FullScreenItemFrame, type ItemListMode } from "./ItemListLayer";
import { ManualItemForm, type ManualItemInput } from "./ManualItemForm";
import { FavoriteItemGrid } from "./FavoriteItemGrid";
import { pickerItemLabel } from "@/lib/picker-item-label";
import { staffSheetDetails } from "@/lib/staff-sheet-display";
import { createManualItem } from "@/lib/manual-item.functions";
import { RoomMenu, RoomNameDialog, RoomDeleteDialog, useRoomDrag } from "./RoomManage";
import { addRoom, deleteRoom, materializeRooms, moveRoom, renameRoom, roomNameError } from "@/lib/room-manage";
import { CARD_DOUBLE_TAP_MS, isSameCardDoubleTap, pickedIdsInInputOrder, withRoomQuantity, withRoomQuantityStep, withRoomDisposal } from "@/lib/room-item-state";
import { storagePaymentPlan, storagePaymentPlanError } from "@/lib/storage-payment";
import { plannedDeposit } from "@/lib/deposit-rule";
import { groupByMoveMonth, defaultOpenMonths, parseMoveDate, parseMoveTime, shortMoveDate, seoulMonthKey } from "@/lib/estimate-sort";
import { publicUrl } from "@/lib/app-url";
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ChangeEvent as ReactChangeEvent,
  type PointerEvent as ReactPointerEvent,
  type TouchEvent as ReactTouchEvent,
} from "react";
import {
  Bell,
  ClipboardList,
  Users,
  BarChart3,
  Plus,
  Minus,
  Search,
  Camera,
  Image as ImageIcon,
  Check,
  Trash2,
  Edit3,
  Eye,
  EyeOff,
  Phone,
  MessageSquare,
  LogOut,
  Truck,
  ArrowUpDown,
  Video,
  X,
  ChevronDown,
  ChevronLeft,
  ShieldCheck,
  ChevronRight,
  CircleDollarSign,
  User,
  Calendar,
  CheckCircle2,
  Headphones,
  BookOpen,
} from "lucide-react";
import { CalendarDays as CalendarDaysIcon, Clock as ClockIcon, StickyNote } from "lucide-react";
import { StepHero, ResultHero, FormCard, FormRow } from "./StepHero";

import {
  useApp,
  ITEM_CATALOG,
  BROWSE_ITEMS,
  CATS5,
  cat5For,
  suggestRoomName,
  itemNameById,
  CATEGORIES,
  OPTION_PRESETS,
  calcEstimate,
  guessCategory,
  won,
  roundUpOptionPrice,

  roomSummary,
  frequentItemIds,
  formatMoveDateTime,
  storageDays,
  usesStorage,
  makeSheetNo,
  getPricing,
  savePricing,
  DEFAULT_PRICING,
  sideConditionText,
  ladderIncludedAmount,
  isLadderSeparate,
  ladderFeeText,
  LADDER_SEPARATE_TEXT,
  newEstimate,
  workConditionSummary,
  type Estimate,
  type Pricing,
  type MoveType,
  type Room,
  type WorkEnv,
  type WorkMethod,
  type Screen,
} from "@/lib/jimpick";
import {
  MobileShell,
  TopBar,
  PrimaryButton,
  BottomButtonBar,
  BottomNav,
  Counter,
  MoneyInput,
  Card,
  Field,
  TextInput,
} from "./ui";
import { MoveDateCalendar, type CalendarBooking } from "./MoveDateCalendar";
import { HomeContractCalendar } from "./HomeContractCalendar";

/** 이사 날짜 문자열을 달력 키(YYYY-MM-DD)로 맞춥니다. */
function homeDayKey(value?: string | null): string {
  const m = String(value ?? "").match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
  return m ? `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}` : "";
}
import {
  DEFAULT_SIZE_PRESETS,
  resolvePreset,
  type PresetRoom,
  type SizePresets,
} from "@/lib/size-presets";
import { getSizePresets } from "@/lib/size-presets.functions";

import { toast } from "sonner";
import { IntakeRequestButton, IntakeNotifier, useServerEstimateRestore, RequestsScreenBody, useNewRequestCount, IntakeStatusChip, findIntakeFor, useIntakeRequests, reloadIntakeRequests } from "./IntakePanel";
import { setIntakeVisit, type IntakeRow } from "@/lib/intake.functions";
import { tap } from "@/lib/feedback";
import { KakaoMap } from "./KakaoMap";
import { searchAddress, getRoute, type KakaoPlace } from "@/lib/kakao.functions";
import { intakeLinkToken } from "@/lib/intake-link-token";
import { isRouteManual, routeCoordKey, routeDistance, routeDuration, routeDistanceText, routeDurationText } from "@/lib/route-fields";
import { resendManagerNotice, estimateSmsText, type EdgeSmsResult } from "@/lib/sms.edge";
import { intakeSmsHref } from "@/lib/intake-sms";
import { hasSession, signIn } from "@/lib/auth";
import { isRememberMe, setRememberMe } from "@/integrations/supabase/auth-persistence";
import { AuthField, AuthInput, AuthPrimaryButton, AuthShell } from "./AuthUi";
import { Button } from "@/components/ui/button";
import { createStaffShare, markStaffShareShared } from "@/lib/staff-share.functions";
import { DeleteContractDialog } from "./DeleteContractDialog";
import { useDeleteContract } from "@/lib/use-delete-contract";
import { listDeletedEstimateIds } from "@/lib/estimate-delete.functions";
import { getMonthlyStats } from "@/lib/monthly-stats.functions";
import { shiftMonth, MOVE_TYPE_BADGE } from "@/lib/monthly-stats";
import {
  shareToKakao,
  loadKakaoShareSdk,
  maskName,
  areaOf,
  buildStaffKakaoLines,
  type StaffSheetSnapshot,
} from "@/lib/staff-share";

import { SmsConnectionCard } from "./SmsConnectionCard";
import { SmsNoticeCard } from "./SmsNoticeCard";
import { hasSavedNoticePhone } from "@/lib/company-sms-policy";
import { PaymentPanel } from "./PaymentPanel";
import { completedPaymentLabel, remainingPayment } from "@/lib/payment-method";
import {
  setCalendarSelected,
  archiveCalendarSelected,
  listArchivedContracts,
  autoArchiveCompleted,
  normalizePaymentStatus,
  isFullyPaid,
  PAYMENT_STATUS_CLASS,
  PAYMENT_STATUS_LABEL,
  type ArchivedContractRow,
} from "@/lib/payment.functions";
import { buildEstimateStats, customerKeyOf } from "@/lib/estimate-stats";
import {
  RESERVATION_STAGE_CLASS,
  RESERVATION_STAGE_LABEL,
  reservationStageOf,
} from "@/lib/reservation-status";
import { floorLabel, parseFloorFromDetail } from "@/lib/floor-parse";
import { ReminderPanel } from "./ReminderPanel";

import {
  TERMS_VERSION,
  TERMS_NAME,
  TERMS_EFFECTIVE_AT,
  TERMS_SOURCE,
  TERMS_SUMMARY,
  TERMS_FULL,
  TERMS_NOTICE,
} from "@/lib/terms";
import {
  publishEstimateTerms,
  getTermsStatuses,
  getReservationCounts,
  getHomeContractSchedule,
  getReservationSheet,
  renameReservationCustomer,
  updateReservationMoveDate,
  getReservationCustomerName,
  getManagerNotices,
  type TermsStatusRow,
  type ManagerNoticeRow,
} from "@/lib/terms.functions";
import { getCompanyDefaults, saveCompanyDefaults } from "@/lib/company-defaults.functions";
import { formatTel, formatBizNo, formatAccount, onFormatted, digitsOnly, formatThousands, parseThousands } from "@/lib/format-input";
import { saveEstimateDraft } from "@/lib/draft-sync.functions";
import { useVisitEstimate } from "@/lib/use-visit-estimate";
import { areaOnlyPatch } from "@/lib/visit-estimate-state";
import { nextRevision } from "@/lib/use-draft-autosave";
import {
  getFavoriteItems,
  saveFavoriteItems,
  FAVORITE_LIMIT,
  getItemNameOverrides,
  saveItemNameOverride,
  cleanRenamedItem,
  ITEM_NAME_MAX,
} from "@/lib/favorite-items.functions";
import {
  uploadCert,
  certSignedUrl,
  removeCert,
  validateCertFile,
  formatBusinessNumber,
  isValidBusinessNumber,
} from "@/lib/business-cert";

// ============ Splash ============
import charC from "@/assets/jimpick-char-c.png";
import logoAsset from "@/assets/gyeokjeokit-logo-20261027.png.asset.json";
const logoImg = logoAsset.url;
import { Art3D, ItemArt, roomImageFor, VEHICLE_IMG, CHAR_IMG, ENV_IMG } from "@/lib/jimpick-art";
import { JimpickCharacter } from "./JimpickCharacter";

import {
  icon3dFor,
  DEFAULT_ICON3D,
  ICON3D,
  Icon3D,
  registerCustomIcons,
} from "@/lib/jimpick-icon3d";
import {
  deactivateItemIcon,
  generateItemIcon,
  findItemIcon,
  cleanItemName,
  normItemName,
  updateItemIcon,
  type IconResult,
} from "@/lib/item-icon.functions";
import { itemSubgroup, sortByGroup, itemSubRank } from "@/lib/item-groups";
import { splitItemNames, matchesQuery } from "@/lib/item-search";
import { mergeItemCatalog } from "@/lib/item-catalog-merge";
import { ITEM_KINDS, kindOf, guessKind } from "@/lib/item-kinds";
import {
  effectiveCat5,
  effectiveGroup,
  groupRank,
  buildAnchoredMovePatch,
  ITEM_FAMILIES,
  type ItemLayout,
} from "@/lib/item-families";
import { useItemDrag, type DropTarget } from "@/lib/use-item-drag";
import { getItemLayout, saveItemLayout } from "@/lib/favorite-items.functions";
import { shrinkPhoto } from "@/lib/photo-shrink";

/** 공간별 품목 접기·펼치기 상태를 기억하는 자리 */
const ROOM_OPEN_KEY = "jimpick_step6_open_rooms";
import { disposalItems } from "@/lib/jimpick";
import { EstimateSheet, DisposalX, type SheetRoom } from "./EstimateSheet";
import { Switch } from "@/components/ui/switch";
import { afterWorkConditions, beforeItemSelection } from "@/lib/ai-scan-setting";
import { editedSheet, sheetRoomsOf } from "@/lib/sheet-edit";
import { serializeSharedSnapshot } from "@/lib/shared-item-repair";
import { builtinItemOf } from "@/lib/shared-item-builtin";
import { saveEditedSheet } from "@/lib/sheet-edit.functions";
import { protectAppUpdate } from "@/lib/update-safety";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { printSheet } from "@/lib/sheet-export";
import { PrintSheetPortal } from "./PrintSheet";
import { printFileName } from "@/lib/print-sheet-model";
import { STAMP_ACCEPT, removeStampFile, stampSignedUrl, uploadStamp, validateStampFile } from "@/lib/company-stamp";
import { buildEstimateMessage, isSendablePhone, smsHref, hasSmsApp } from "@/lib/sms";
import { checkSendable, type MissingField } from "@/lib/send-check";
import { useEntitlement, TRIAL_EXPIRED_MESSAGE } from "@/lib/use-entitlement";

import {
  FileText,
  Camera as CamIcon,
  MapPin,
  Sparkles,
  UserCircle,
  Hand,
  Calculator,
  Box,
  Sofa,
} from "lucide-react";
import houseImg from "@/assets/step6-house.png";

/** 품목 묶음 분류는 @/lib/item-families 의 공통 분류표를 사용합니다. */
/** 이름을 수정한 품목은 원래 이름 기준으로 규격·정렬을 정합니다 */
function itemBaseName(i: { name: string; baseName?: string }): string {
  return i.baseName || i.name;
}


export function Splash() {
  const { setScreen, loggedIn } = useApp();
  const [typedText, setTypedText] = useState("");
  const fullText = "AI로 견적을 받아보세요!";


  useEffect(() => {
    let idx = 0;
    setTypedText("");
    const interval = setInterval(() => {
      idx += 1;
      setTypedText(fullText.slice(0, idx));
      if (idx >= fullText.length) clearInterval(interval);
    }, 120);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setScreen(loggedIn ? "home" : "login"), 2500);
    return () => clearTimeout(t);
  }, [setScreen, loggedIn]);

  // 기능 목록 순서: 간편한 견적 → 목록에 없는 물건 추가 →
  // 정확한 거리·시간 → 맞춤형 견적 제공 → 고객 관리 & 기록.
  const features: {
    icon: typeof FileText;
    label: string;
    onClick?: (e: ReactMouseEvent) => void;
    ariaLabel?: string;
  }[] = [
    { icon: FileText, label: "간편한 견적 작성" },
    { icon: Box, label: "목록에 없는 물건도 바로 추가" },
    { icon: MapPin, label: "정확한 거리·시간" },
    { icon: Sparkles, label: "맞춤형 견적 제공" },
    { icon: UserCircle, label: "고객 관리 & 기록" },
  ];
  return (
    <MobileShell bg="bg-white">
      <div
        onClick={() => setScreen(loggedIn ? "home" : "login")}
        className="flex-1 flex flex-col items-center px-8 pt-8 pb-4"
      >
        <div className="text-center">
          <div className="flex items-center justify-center">
            <img src={logoImg} alt="견적잇" className="w-60 max-w-full object-contain drop-shadow-[0_4px_10px_rgba(7,81,216,0.25)]" />
          </div>
          <div className="text-lg font-bold text-[#25282D] mt-3">AI 이사 견적 앱</div>
          <div className="text-sm text-[#6B7280] mt-1">이사 견적, 더 쉽고 정확하게!</div>
        </div>
        <div className="space-y-2 w-full mt-8">
          {features.map(({ icon: Icon, label, onClick, ariaLabel }) => (
            <div
              key={label}
              onClick={onClick}
              role={onClick ? "button" : undefined}
              tabIndex={onClick ? 0 : undefined}
              aria-label={ariaLabel ?? label}
              onKeyDown={
                onClick
                  ? (e) => {
                      if (e.key === "Enter" || e.key === " ")
                        onClick?.(e as unknown as ReactMouseEvent);
                    }
                  : undefined
              }
              className={`group flex items-center gap-3 px-3 py-2 rounded-2xl transition-all duration-200 hover:bg-gradient-to-r hover:from-[#F3F7FF] hover:to-[#FDF2FA] hover:shadow-[0_10px_24px_-14px_rgba(121,40,202,0.55)] hover:-translate-y-[1px]${
                onClick ? " cursor-pointer" : ""
              }`}
            >
              <Sparkles className="w-4 h-4 text-[#3578C8] shrink-0 transition-transform duration-200 group-hover:scale-125" />
              <div className="w-9 h-9 rounded-xl bg-[#F7F8F5] flex items-center justify-center">
                <Icon className="w-5 h-5 text-[#25282D]" />
              </div>
              <span className="font-semibold text-[#25282D]">{label}</span>
            </div>
          ))}
        </div>
        <div className="mt-auto pt-4 pb-1 flex flex-col items-center gap-2">
          <div className="relative flex flex-col items-center">
            {/* 말풍선 idle 애니메이션 + 타이핑 효과.
                typedText 가 비어도 문구가 사라지지 않도록 fullText 로 대체하고,
                흰 배경 위에서 잘 보이도록 진한 남색 글자를 씁니다. */}
            <div
              className="jp-bubble-float absolute -top-10 z-10 pointer-events-none"
              role="img"
              aria-label={fullText}
            >
              <div className="relative px-4 py-2 rounded-2xl bg-white/95 shadow-[0_8px_24px_-6px_rgba(7,81,216,0.35)] border border-[#3578C8]/10">
                <span
                  className="text-sm font-extrabold text-[#0B3EA8] whitespace-nowrap"
                  aria-label={fullText}
                >
                  {typedText || fullText}
                  <span className="jp-typing-cursor" />
                </span>
                {/* 말풍선 꼬리 */}
                <div className="absolute left-1/2 -bottom-1.5 -translate-x-1/2 w-3 h-3 bg-white/95 rotate-45 border-b border-r border-[#3578C8]/10" />
              </div>
            </div>

            <img
              src={charC}
              alt="견적잇 캐릭터"
              className="w-full max-w-[220px] jp-float jp-soft-blink [image-rendering:auto]"
            />
          </div>
        </div>

        <button
          onClick={(e) => {
            e.stopPropagation();
            setScreen(loggedIn ? "home" : "login");
            setTimeout(() => tap("click"), 0);
          }}
          className="w-full mt-2 mb-1 py-5 rounded-2xl text-white text-lg font-black tracking-tight shadow-[0_14px_30px_-10px_rgba(53,120,200,0.5)] transition-transform active:translate-y-[2px]"
          style={{ background: "linear-gradient(90deg,#3578C8 0%,#2C63A8 100%)" }}
        >
          견적 시작하기
        </button>
      </div>
    </MobileShell>
  );
}

// ============ Login ============
export function Login() {
  const { login, savedId, setScreen } = useApp();
  const [id, setId] = useState(savedId || "");
  const [pw, setPw] = useState("");
  /** 아이디 저장 — 다음 접속 때 아이디 칸만 미리 채웁니다 (세션과 무관) */
  const [remember, setRemember] = useState(!!savedId);
  /**
   * 로그인 상태 유지 — 마지막 선택을 복원합니다.
   */
  const [keepLoggedIn, setKeepLoggedIn] = useState(true);
  useEffect(() => { setKeepLoggedIn(isRememberMe()); }, []);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [showSignup, setShowSignup] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const emailError =
    id.length === 0
      ? ""
      : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(id.trim())
        ? ""
        : "이메일 주소를 정확히 입력해 주세요.";

  /**
   * 실제 계정으로 로그인합니다.
   *
   * 예전에는 아이디만 맞으면 들어왔지만, 그러면 계정 세션이 없어서
   * 문자발송 같은 서버 기능이 「로그인이 필요합니다」로 막힙니다.
   */
  const submit = async () => {
    if (busy) return;
    setErr("");
    setShowSignup(false);
    if (!id.trim()) {
      setErr("아이디(이메일)를 입력해 주세요.");
      return;
    }
    if (emailError) {
      setErr(emailError);
      return;
    }
    if (!pw) {
      setErr("비밀번호를 입력해 주세요.");
      return;
    }
    setBusy(true);
    try {
      // 로그인 직전에 세션 저장 위치를 정합니다(유지 ON=브라우저 종료 후에도 유지).
      setRememberMe(keepLoggedIn);
      const r = await signIn(id, pw);
      if (!r.ok) {
        setErr(r.error ?? "로그인하지 못했습니다.");
        setShowSignup(!!r.needSignup);
        return;
      }
      login(id, remember);
    } finally {
      setBusy(false);
    }
  };
  return (
    <AuthShell>
      <header className="flex min-h-[190px] flex-col items-center justify-center bg-auth-primary px-4 text-auth-primary-foreground">
        <img src={logoImg} alt="견적잇 모바일 견적서" className="h-auto w-full max-w-[320px] object-contain" />
        <div className="mt-1 text-sm font-medium opacity-90">AI 이사 견적</div>
      </header>
      <form
        className="flex flex-1 flex-col gap-5 px-4 py-7 sm:px-8"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
        noValidate
      >
        <div>
          <h1 className="text-2xl font-bold text-auth-text">견적잇 로그인</h1>
          <p className="mt-1 text-sm text-auth-muted">사장님 계정으로 로그인하세요.</p>
        </div>
        <AuthField id="login-email" label="아이디(이메일)" error={emailError}>
          <AuthInput
            id="login-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="username"
            placeholder="name@example.com"
            value={id}
            onChange={(e) => setId(e.target.value)}
            aria-invalid={!!emailError}
            aria-describedby={emailError ? "login-email-error" : undefined}
          />
        </AuthField>
        <AuthField id="login-password" label="비밀번호">
          <div className="relative">
            <AuthInput
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="비밀번호"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              aria-invalid={false}
              aria-describedby={undefined}
              className="pr-13"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? "비밀번호 숨기기" : "비밀번호 보기"}
              className="absolute right-1 top-1/2 size-11 -translate-y-1/2 text-auth-muted focus-visible:ring-2 focus-visible:ring-auth-primary"
            >
              {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
            </Button>
          </div>
        </AuthField>
        <div className="grid grid-cols-1 gap-1 min-[360px]:grid-cols-2">
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium text-auth-text">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="size-6 accent-auth-primary"
            />
            아이디 저장
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium text-auth-text">
            <input
              type="checkbox"
              checked={keepLoggedIn}
              onChange={(e) => setKeepLoggedIn(e.target.checked)}
              className="size-6 accent-auth-primary"
            />
            로그인 상태 유지
          </label>
        </div>
        <p className="-mt-3 text-sm text-auth-muted">
          공용 컴퓨터에서는 로그인 상태 유지를 해제해 주세요.
        </p>
        {err && (
          <div
            role="alert"
            aria-live="assertive"
            className="rounded-md bg-auth-soft p-3 text-sm font-semibold text-auth-error"
          >
            {err}
          </div>
        )}
        {showSignup && (
          <div className="rounded-md bg-auth-soft p-3 text-sm text-auth-muted">
            처음이시면 아래 「업체 회원가입」으로 계정을 먼저 만들어 주세요. 계정이 있어야 견적서
            문자발송이 됩니다.
          </div>
        )}
        <AuthPrimaryButton type="submit" busy={busy}>
          {busy ? "로그인 중…" : "로그인"}
        </AuthPrimaryButton>
        <Button
          type="button"
          variant="outline"
          onClick={() => setScreen("signup")}
          className="h-12 w-full rounded-[14px] border-auth-primary bg-background text-base font-bold text-auth-primary hover:bg-auth-soft"
        >
          업체 회원가입
        </Button>
        <p className="-mt-3 text-center text-sm text-auth-muted">
          가입 후 10일 동안 모든 기능을 무료로 체험할 수 있습니다.
        </p>
        <Button
          type="button"
          variant="ghost"
          onClick={() => setScreen("forgot")}
          className="h-12 w-full text-base font-bold text-auth-primary underline underline-offset-4"
        >
          아이디 · 비밀번호 찾기
        </Button>
      </form>
    </AuthShell>
  );
}

// ============ Home ============
export function HomeScreen() {
  useServerEstimateRestore();
  const { openVisit } = useVisitEstimate();
  const { setScreen, resetDraft, estimates, loadEstimate, loadEstimateToStep1, openEstimate, openEstimateToStep1, draft } = useApp();
  const newRequests = useNewRequestCount();
  /** null = 아직 불러오는 중, "" = 상호명 없음/실패, 그 외 = 상호명 */
  const [companyName, setCompanyName] = useState<string | null>(null);
  /** 「새 견적 작성」을 눌렀을 때 작성 중 견적을 지울지 물어보는 창 */
  const [askNewEstimate, setAskNewEstimate] = useState(false);
  const [homeSelectedDate, setHomeSelectedDate] = useState<string | null>(null);
  const [contractBookings, setContractBookings] = useState<Record<string, import("@/lib/terms.functions").ReservationRow[]>>({});
  const homeIntakeRows = useIntakeRequests();
  const visitBookings = useMemo(() => homeIntakeRows.filter(intakeVisitVisible), [homeIntakeRows]);

  /**
   * 작성 중이던 견적 요약 (없으면 null).
   * 전화가 와서 나갔다가 새로고침·뒤로가기로 처음 화면에 돌아와도
   * 적어 둔 내용이 그대로 남아 있는지 여기서 확인해 보여 줍니다.
   */
  const wipItemCount = (draft.rooms ?? []).reduce(
    (sum, r) => sum + Object.values(r.items ?? {}).reduce((a, b) => a + Number(b || 0), 0),
    0,
  );
  const hasWip =
    draft.status !== "완료" &&
    Boolean(
      (draft.customerName ?? "").trim() ||
        (draft.phone ?? "").trim() ||
        (draft.moveDate ?? "").trim() ||
        (draft.fromAddress ?? "").trim() ||
        (draft.toAddress ?? "").trim() ||
        wipItemCount > 0,
    );
  const wipSummary = hasWip
    ? [
        (draft.customerName ?? "").trim() ? `${draft.customerName.trim()} 고객님` : "고객 이름 미입력",
        (draft.moveDate ?? "").trim() || "이사 날짜 미입력",
        wipItemCount > 0 ? `품목 ${wipItemCount}개` : "품목 미입력",
      ].join(" · ")
    : null;

  useEffect(() => {
    let cancelled = false;
    getCompanyDefaults()
      .then((res) => {
        if (cancelled) return;
        const name = res.ok ? (res.data?.companyName ?? "").trim() : "";
        setCompanyName(name);
      })
      .catch(() => {
        if (!cancelled) setCompanyName("");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const loadContractSchedule = useCallback(() => {
    getHomeContractSchedule()
      .then((result) => {
        if (result.ok) setContractBookings(result.reservations);
      })
      .catch(() => setContractBookings({}));
  }, []);
  useEffect(() => {
    loadContractSchedule();
    window.addEventListener("jimpick:payment-updated", loadContractSchedule);
    return () => window.removeEventListener("jimpick:payment-updated", loadContractSchedule);
  }, [loadContractSchedule]);

  const openContractBooking = useCallback((booking: import("@/lib/terms.functions").ReservationRow, toStep1 = false) => {
    if (estimates.some((estimate) => estimate.id === booking.estimateId)) {
      if (toStep1) loadEstimateToStep1(booking.estimateId);
      else loadEstimate(booking.estimateId);
      return;
    }
    getReservationSheet({ data: { termsId: booking.termsId } })
      .then((result) => {
        if (!result.ok || !result.estimateJson) {
          toast.error(result.error || "견적서를 불러오지 못했습니다.");
          return;
        }
        try {
          const parsed = JSON.parse(result.estimateJson) as Estimate;
          if (toStep1) openEstimateToStep1(parsed);
          else openEstimate(parsed);
        } catch {
          toast.error("견적서를 불러오지 못했습니다.");
        }
      })
      .catch(() => toast.error("견적서를 불러오지 못했습니다."));
  }, [estimates, loadEstimate, loadEstimateToStep1, openEstimate, openEstimateToStep1]);

  const greetingName =
    companyName === null ? "…" : companyName ? `${companyName} 사장님 👋` : "사장님 👋";

  // 아래 숫자는 모두 저장된 견적에서 바로 계산합니다 (예시 숫자를 쓰지 않습니다)

  // 견적 현황 — 견적 내역·완료 보관함과 같은 공통 집계 함수(buildEstimateStats)를 씁니다.
  // 예약금 완료·일부결제만 「진행 중」, 결제완료만 「완료」입니다. 미결제는 진행 중에 세지 않습니다.
  const [termsRows, setTermsRows] = useState<TermsStatusRow[]>([]);
  const [archivedRows, setArchivedRows] = useState<ArchivedContractRow[]>([]);
  /** 서버(실제 결제 기록)를 다 읽기 전에는 숫자를 보여 주지 않습니다 */
  const [statsReady, setStatsReady] = useState(false);
  const [openStage, setOpenStage] = useState<HomeReservationStage | null>(null);
  const [openStageMonths, setOpenStageMonths] = useState<Set<string>>(new Set());
  /** 견적 상세에서 뒤로 오면 보던 상태 목록을 다시 엽니다 */
  const [returnStage, setReturnStage] = useState<HomeReservationStage | null>(null);
  useEffect(() => {
    try {
      const v = sessionStorage.getItem("jp_return_stage");
      if (v) { sessionStorage.removeItem("jp_return_stage"); setReturnStage((v === "reservation_request" ? "estimate_notice" : v) as HomeReservationStage); }
    } catch { /* 저장소를 못 쓰면 그냥 홈을 보여 줍니다 */ }
  }, []);
  useEffect(() => {
    let alive = true;
    let generation = 0;
    const load = () => {
      const request = ++generation;
      void Promise.all([
        // 이사 완료 + 전액 결제완료 건은 먼저 완료 보관함으로 자동 이동합니다
        autoArchiveCompleted().catch(() => null),
      ]).then(() => Promise.all([
        getTermsStatuses({ data: {} })
          .then((r) => {
            if (alive && request === generation && r.ok) {
              setTermsRows(r.rows);
            }
          })
          .catch(() => {}),
        listArchivedContracts()
          .then((rows) => {
            if (alive) setArchivedRows(rows);
          })
          .catch(() => {}),
      ])).then(() => {
        if (alive) setStatsReady(true);
      });
    };
    load();
    window.addEventListener("jimpick:payment-updated", load);
    // 화면으로 돌아올 때마다 서버에서 자동 정리된 견적을 다시 확인해 카드를 바로 숨깁니다.
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      load();
    };
    document.addEventListener("visibilitychange", onVisible);
    const paymentRefresh = window.setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 15000);
    return () => {
      alive = false;
      window.clearInterval(paymentRefresh);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("jimpick:payment-updated", load);
    };
  }, []);
  const stats = buildEstimateStats({ estimates, termsRows, archived: archivedRows });
  const pct = statsReady ? stats.pct : 0;
  const stageCounts = {
    estimate_notice: 0,
    card_waiting: 0,
    deposit_waiting: 0,
    reservation_confirmed: 0,
    balance_waiting: 0,
    interim_waiting: 0,
    payment_completed: stats.completed,
  };
  type StageItem = { key: string; estimateId: string; termsId?: string; name: string; amount: number; amountLabel: string; moveDate?: string; moveTime?: string | null; createdAt?: number };
  const stageLists: Record<keyof typeof stageCounts, StageItem[]> = {
    estimate_notice: [],
    card_waiting: [],
    deposit_waiting: [],
    reservation_confirmed: [],
    balance_waiting: [],
    interim_waiting: [],
    payment_completed: [],
  };
  const homeTerms = latestTermsByEstimate(termsRows);
  const homeBookingByEstimate = new Map(Object.values(contractBookings).flat().map(booking => [booking.estimateId, booking]));
  let storageInScope = false;
  let interimInScope = 0;
  const seenStageEstimates = new Set<string>();
  for (const estimate of estimates) {
    if (seenStageEstimates.has(estimate.id) || stats.excludedIds.has(estimate.id)) continue;
    seenStageEstimates.add(estimate.id);
    const row = homeTerms.find((item) => item.estimateId === estimate.id);
    const interimEligible = homeInterimEligible(homeBookingByEstimate.get(estimate.id), row ?? {}, homeSelectedDate);
    const reviewStages = homeReviewStages(row ?? {}).filter(stage => stage !== "interim_waiting" || interimEligible);
    if (!stats.currentIds.has(estimate.id) && !reviewStages.length) continue;
    if (interimEligible) {
      storageInScope = true;
      if (reviewStages.includes("interim_waiting")) interimInScope += 1;
    }
    const stage = homeReservationStageOf({
      reservationPaymentChoice: row?.reservationPaymentChoice, cardRequestedAt: row?.cardRequestedAt, cardConfirmedAt: row?.cardConfirmedAt,
      paymentStatus: row?.paymentStatus,
      depositPaid: row?.depositPaid,
      balancePaid: row?.balancePaid,
      acceptedAt: row?.acceptedAt,
      reservationStatus: row?.reservationStatus,
      depositClaimPending: Boolean(row?.depositClaimId),
      paymentReceipts: row?.paymentReceipts,
    });
    const queues = (reviewStages.length ? reviewStages : stage === "payment_completed" ? [] : [stage]).filter(queue => queue !== "interim_waiting" || interimEligible);
    for (const queue of queues) {
      stageCounts[queue] += 1;
      const depositPaid = Number(row?.depositPaid ?? 0);
      const showDeposit = stage === "reservation_confirmed" && depositPaid > 0;
      const pendingAmount = row?.paymentReceipts?.filter(r => reviewStages.includes(queue) && r.status === "pending_review" && (queue === "balance_waiting" ? r.paymentKind === "balance" : queue === "interim_waiting" ? r.paymentKind === "interim" : r.paymentKind !== "balance" && r.paymentKind !== "interim"));
      stageLists[queue].push({
        key: estimate.id,
        estimateId: estimate.id,
        name: estimate.customerName || "이름 없음",
        amount: reviewStages.includes(queue) ? paymentReview(pendingAmount ?? [], "unpaid", 0, 0, 0)?.amount ?? 0 : showDeposit ? depositPaid : estimate.total || 0,
        amountLabel: reviewStages.includes(queue) ? queue === "balance_waiting" ? "잔금 입금" : queue === "interim_waiting" ? "중도금 입금" : "예약금 입금" : showDeposit ? "예약금" : "견적금액",
        moveDate: estimate.moveDate,
        moveTime: estimate.moveTime,
        createdAt: estimate.createdAt,
      });
    }
  }
  // 결제 완료 목록: 완료 보관함 + 현재 목록의 완료 건 (같은 견적은 한 번만)
  {
    const seen = new Set<string>();
    for (const a of archivedRows) {
      if (seen.has(a.estimateId)) continue;
      seen.add(a.estimateId);
      const live = estimates.find((e) => e.id === a.estimateId);
      stageLists.payment_completed.push({
        key: a.termsId,
        estimateId: a.estimateId,
        termsId: a.termsId,
        name: live?.customerName || a.customerName || "이름 없음",
        amount: live?.total || a.total || 0,
        amountLabel: "견적금액",
        moveDate: live?.moveDate || a.moveDate,
        moveTime: live?.moveTime ?? a.moveTime ?? null,
        createdAt: 0,
      });
    }
    for (const e of estimates) {
      if (!stats.completedIds.has(e.id) || seen.has(e.id)) continue;
      seen.add(e.id);
      stageLists.payment_completed.push({
        key: e.id,
        estimateId: e.id,
        name: e.customerName || "이름 없음",
        amount: e.total || 0,
        amountLabel: "견적금액",
        moveDate: e.moveDate,
        moveTime: e.moveTime,
        createdAt: e.createdAt,
      });
    }
  }
  /** 상태 패널을 열 때 가장 가까운 달 하나만 펼칩니다 (한국시간 기준) */
  const nearestStageMonth = (items: StageItem[]) => {
    const dated = groupByMoveMonth(items).filter((g) => g.key !== "undated");
    if (dated.length === 0) return new Set<string>();
    const cur = seoulMonthKey();
    const nearest = dated.find((g) => g.key >= cur) ?? dated[dated.length - 1];
    return new Set([nearest.key]);
  };
  const { blocked, remainingText, entitlement } = useEntitlement();

  useEffect(() => {
    if (!returnStage || !statsReady) return;
    setOpenStage(returnStage);
    setOpenStageMonths(nearestStageMonth(stageLists[returnStage]));
    setReturnStage(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [returnStage, statsReady]);
  return (
    <MobileShell>
      <div className="px-5 py-4 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <JimpickCharacter state="idle" size={54} className="shrink-0" />
          <div className="min-w-0">
            <div className="text-[16px] text-[#6B7280]">안녕하세요!</div>
            <div className="truncate text-xl font-bold">{greetingName}</div>
          </div>
        </div>
        <NotificationBell onOpenTarget={(target) => {
          if (target.kind === "intake") {
            if (target.intakeId) sessionStorage.setItem("jp_intake_open_target", target.intakeId);
            setScreen("requests"); return;
          }
          if (target.estimateId) {
            try { sessionStorage.setItem("jp_waiting_history_target", target.estimateId); } catch { /* 저장소 제한 */ }
          }
          setScreen("history");
        }} />
      </div>

      <div className="px-5 space-y-4 flex-1 pb-4">
        {entitlement?.isSuperAdmin && (
          <div className="inline-flex items-center rounded-full bg-[#E7F3EE] px-3 py-1 text-xs font-bold text-[#3E9B78]">
            견적잇 서비스 관리자
          </div>
        )}
        {!entitlement?.isSuperAdmin && blocked && entitlement?.needsPhoneVerification && (
          <TrialPhoneVerify onSubscribe={() => setScreen("subscription")} />
        )}
        {!entitlement?.isSuperAdmin && blocked && !entitlement?.needsPhoneVerification && (
          <div className="rounded-2xl border border-[#FCA5A5] bg-[#FBEAEA] p-4">
            <div className="text-sm font-bold text-[#D95C5C] break-keep">
              {TRIAL_EXPIRED_MESSAGE}
            </div>
            <div className="mt-1 text-xs text-[#7F1D1D] break-keep">
              저장된 고객·견적 기록은 그대로 볼 수 있습니다. 새 견적 작성과 문자 발송은 구독 후
              사용할 수 있습니다.
            </div>
            <button
              onClick={() => setScreen("subscription")}
              className="mt-3 w-full rounded-xl bg-[#3578C8] py-2.5 text-sm font-bold text-white"
            >
              구독하고 계속 사용하기
            </button>
          </div>
        )}
        {!blocked && entitlement?.state === "trial" && remainingText && (
          <div className="rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-2.5 text-xs font-semibold text-[#25282D] break-keep">
            10일 무료체험
            <div className="mt-0.5 font-medium text-[#1D4ED8]">
              무료체험 {entitlement.trialDaysLeft}일 남음
            </div>
          </div>
        )}
        {!blocked && entitlement?.state === "trial" && entitlement.canSendSms === false && (
          <div className="rounded-2xl border border-[#FCA5A5] bg-[#FBEAEA] p-4">
            <div className="text-sm font-bold text-[#D95C5C] break-keep">
              {entitlement.smsMessage}
            </div>
            <button
              onClick={() => setScreen("subscription")}
              className="mt-3 w-full rounded-xl bg-[#3578C8] py-2.5 text-sm font-bold text-white"
            >
              구독하기
            </button>
          </div>
        )}
        {entitlement?.state === "active" && (
          <div className="rounded-2xl border border-[#BFE3D3] bg-[#E7F3EE] px-4 py-2.5 text-xs font-semibold text-[#3E9B78]">
            구독 이용 중
            {entitlement.periodEnd
              ? ` · 다음 결제 예정일 ${new Date(entitlement.periodEnd).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" })}`
              : ""}
          </div>
        )}
        {wipSummary && (
          <div className="rounded-2xl border border-[#BFDBFE] bg-white p-4 shadow-[0_6px_20px_rgba(15,23,42,0.06)]">
            <div className="text-[15px] font-bold text-[#25282D] break-keep">
              작성 중이던 견적이 있습니다
            </div>
            <div className="mt-1 text-[13px] font-semibold text-[#6B7280] break-keep">
              {wipSummary}
            </div>
            <button
              onClick={() => setScreen("step1")}
              className="mt-3 w-full rounded-xl bg-[#3578C8] py-3 text-sm font-bold text-white"
            >
              이어서 작성하기
            </button>
          </div>
        )}
        <div
          onClick={() => {
            if (blocked) {
              toast.error(entitlement?.message ?? TRIAL_EXPIRED_MESSAGE);
              setScreen("subscription");
              return;
            }
            // 작성 중인 내용이 있으면 물어보고, 확인 전에는 절대 지우지 않습니다
            if (wipSummary) {
              setAskNewEstimate(true);
              return;
            }
            resetDraft();
            setScreen("step1");
          }}
          className="rounded-2xl p-5 text-white cursor-pointer active:scale-[0.98] shadow-[0_6px_20px_rgba(15,23,42,0.10)]"
          style={{ background: "linear-gradient(135deg, #3578C8 0%, #3578C8 100%)" }}
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xl font-bold">새 견적 작성</div>
              <div className="text-sm opacity-90 mt-1">새로운 이사 견적을 시작합니다.</div>
            </div>
            <div className="text-5xl">📋</div>
          </div>
        </div>
        {askNewEstimate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center px-6">
            <div className="absolute inset-0 bg-[#25282D]/45" onClick={() => setAskNewEstimate(false)} />
            <div className="relative w-full max-w-[330px] rounded-3xl bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.3)]">
              <div className="text-center text-[16px] font-black text-[#25282D] break-keep">
                작성 중이던 견적이 있습니다
              </div>
              <p className="mt-1.5 text-center text-[13px] font-bold text-[#6B7280] break-keep">
                {wipSummary}
              </p>
              <div className="mt-4 space-y-2">
                <button
                  onClick={() => {
                    setAskNewEstimate(false);
                    setScreen("step1");
                  }}
                  className="w-full min-h-[52px] rounded-2xl bg-[#3578C8] text-[15px] font-black text-white"
                >
                  이어서 작성하기
                </button>
                <button
                  onClick={() => {
                    setAskNewEstimate(false);
                    resetDraft();
                    setScreen("step1");
                  }}
                  className="w-full rounded-2xl border border-[#E5E7EB] bg-white py-3.5 text-[14px] font-black text-[#6B7280]"
                >
                  새로 시작하기
                </button>
              </div>
            </div>
          </div>
        )}

        <div data-home-intake-request>
          <IntakeRequestButton label="고객 사전정보 요청" wide />
        </div>
        <IntakeNotifier />
        <div className="grid grid-cols-2 gap-3" data-home-menu>
          {[
            { label: "견적 내역", icon: <ClipboardList className="w-8 h-8 text-[#25282D]" />, s: "history" as const },
            { label: "고객 관리", icon: <User className="w-8 h-8 text-[#25282D]" />, s: "customers" as const },
            { label: "고객 요청", icon: <span className="relative inline-flex"><User className="w-8 h-8 text-[#25282D]" />{newRequests > 0 && <Bell data-request-bell className="absolute -right-2 -top-1 w-4 h-4 text-[#25282D]" />}</span>, s: "requests" as const },
            { label: "통계 확인", icon: <BarChart3 className="w-8 h-8 text-[#25282D]" />, s: "stats" as const },
          ].map(({ label, icon, s }) => (
            <Card key={label} onClick={() => setScreen(s)} className="relative flex h-[96px] flex-col items-center justify-center gap-2">
              {icon}
              <span className="text-[15px] font-bold text-center">{label}</span>
              {s === "requests" && newRequests > 0 && (
                <span data-request-badge className="absolute right-2 top-2 min-w-[24px] rounded-full bg-[#FF8A00] px-1.5 py-0.5 text-center text-[13px] font-black text-white">{newRequests}</span>
              )}
            </Card>
          ))}
        </div>
        {/* 견적 현황 — 저장된 견적을 그대로 셉니다 */}
        <Card className="rounded-[14px]">
          <div className="mb-3 flex items-center gap-2">
            <ClipboardList className="h-[20px] w-[20px] text-[#25282D]" strokeWidth={1.8} />
            <div className="text-[17px] font-bold">견적 현황</div>
          </div>
          <div className="grid grid-cols-2 gap-2 text-center">
            {(["estimate_notice", "deposit_waiting", "reservation_confirmed", "payment_completed", "interim_waiting", "balance_waiting"] as const).filter(stage => stage !== "interim_waiting" || storageInScope).map((stage) => (
              <Button
                type="button"
                key={stage}
                variant="ghost"
                onClick={() => {
                  setOpenStage(stage);
                  setOpenStageMonths(nearestStageMonth(stageLists[stage]));
                }}
                className={`h-auto min-w-0 flex-col rounded-[14px] bg-muted py-3 active:scale-[0.98] ${(stage === "balance_waiting" && !storageInScope) ? "col-span-2" : ""}`}
              >
                <div className="text-2xl font-black text-foreground">
                  {statsReady ? (stage === "interim_waiting" ? interimInScope : stageCounts[stage]) : "…"}
                </div>
                <div className="mt-0.5 text-[14px] text-muted-foreground">{HOME_STAGE_LABEL[stage]}</div>
              </Button>
            ))}
          </div>
          {statsReady && stageCounts.card_waiting > 0 && <Button variant="link" className="mt-2 h-auto min-h-11 w-full whitespace-normal" onClick={() => { setOpenStage("card_waiting"); setOpenStageMonths(nearestStageMonth(stageLists.card_waiting)); }}>카드 예약 확인 대기 {stageCounts.card_waiting}건</Button>}
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#F1F5FA]">
            <div
              className="h-full rounded-full"
              style={{ width: `${pct}%`, background: "linear-gradient(135deg, #3578C8, #3578C8)" }}
            />
          </div>
          <div className="mt-1 text-right text-[15px] text-[#6B7280]">완료율 {pct}%</div>
        </Card>
        <DeletedIntakeRequests />
        {openStage && (
          <div className="fixed inset-0 z-50 flex items-end justify-center">
            <div className="absolute inset-0 bg-[#25282D]/45" onClick={() => setOpenStage(null)} />
            <div role="dialog" aria-modal="true" className="relative flex max-h-[75vh] w-full max-w-[480px] flex-col rounded-t-3xl bg-white p-5 pb-6 shadow-[0_-8px_30px_rgba(15,23,42,0.2)]">
              <div className="mb-3 flex items-center justify-between">
                <div className="text-[17px] font-black text-[#25282D]">
                  {HOME_STAGE_LABEL[openStage]} · {stageLists[openStage].length}건
                </div>
                <button type="button" onClick={() => setOpenStage(null)} className="text-[14px] font-bold text-[#6B7280]">닫기</button>
              </div>
              {/* 이사 날짜의 월별로 묶어 가까운 달부터 표시합니다 */}
              {(() => {
                const groups = groupByMoveMonth(stageLists[openStage]);
                return (
                  <div className="flex-1 space-y-3 overflow-y-auto">
                    {stageLists[openStage].length === 0 ? (
                      <p className="py-6 text-center text-[14px] font-semibold text-[#8A94A6]">해당 상태의 견적이 없습니다.</p>
                    ) : (
                      groups.map((g) => {
                        const open = openStageMonths.has(g.key);
                        return (
                          <div key={g.key}>
                            <button
                              type="button"
                              onClick={() =>
                                setOpenStageMonths((prev) => {
                                  const next = new Set(prev);
                                  if (next.has(g.key)) next.delete(g.key);
                                  else next.add(g.key);
                                  return next;
                                })
                              }
                              aria-expanded={open}
                              className="sticky top-0 z-10 -mx-1 flex w-full items-center bg-white px-1 py-1.5 text-left text-[15px] font-black text-[#25282D]"
                            >
                              {g.title}
                              <span className="ml-1.5 text-[13px] font-bold text-[#6B7280]">{g.items.length}건</span>
                              <ChevronDown className={`ml-auto h-4 w-4 shrink-0 text-[#6B7280] transition-transform ${open ? "" : "-rotate-90"}`} />
                            </button>
                            {open && (
                              <div className="mt-1 space-y-2">
                                {g.items.map((item) => (
                                  <div key={item.key} className="flex items-center gap-3 rounded-2xl bg-[#F7F8FA] p-3">
                                    <div className="min-w-0 flex-1">
                                      <div className="truncate text-[15px] font-black text-[#25282D]">{item.name} 고객님</div>
                                      <div className="mt-0.5 text-[13px] font-semibold text-[#6B7280]">
                                        {g.key !== "undated" && (
                                          <>
                                            {shortMoveDate(item.moveDate)}
                                            <span className="mx-1.5 text-[#E5E7EB]">|</span>
                                          </>
                                        )}
                                        이사시간 {String(item.moveTime ?? "").trim() || "시간 미정"}
                                        <span className="mx-1.5 text-[#E5E7EB]">|</span>
                                        <span className="tabular-nums">
                                          {item.amountLabel} {item.amount.toLocaleString()}원
                                        </span>
                                      </div>
                                    </div>
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      onClick={() => {
                                        if (openStage === "card_waiting" || openStage === "deposit_waiting" || (openStage === "balance_waiting" || openStage === "interim_waiting")) {
                                          try {
                                            sessionStorage.setItem("jp_waiting_history_target", item.estimateId);
                                            sessionStorage.setItem("jp_return_stage", openStage);
                                          } catch { /* 저장소 제한 */ }
                                          setOpenStage(null);
                                          setScreen("history");
                                          return;
                                        }
                                        try { sessionStorage.setItem("jp_return_stage", openStage); } catch { /* 무시 */ }
                                        setOpenStage(null);
                                        if (estimates.some((e) => e.id === item.estimateId)) loadEstimateToStep1(item.estimateId);
                                        else if (item.termsId)
                                          openContractBooking({ estimateId: item.estimateId, termsId: item.termsId } as import("@/lib/terms.functions").ReservationRow, true);
                                        else toast.error("견적서를 불러오지 못했습니다.");
                                      }}
                                      className="h-auto min-h-11 shrink-0 rounded-xl bg-auth-soft px-3 py-2 text-[13px] font-black text-auth-primary"
                                    >
                                      {openStage === "card_waiting" || openStage === "deposit_waiting" || (openStage === "balance_waiting" || openStage === "interim_waiting") ? HOME_STAGE_LABEL[openStage] : "견적 보기"}
                                    </Button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        )}


        <HomeContractCalendar onSelectDate={setHomeSelectedDate} onOpenVisit={v => void openVisit(v)} visits={visitBookings} bookings={contractBookings} companyName={companyName ?? ""} onOpenBooking={openContractBooking} onCancelled={() => { loadContractSchedule(); window.dispatchEvent(new Event("jimpick:payment-updated")); }} />
      </div>
      <BottomNav />
    </MobileShell>
  );
}

/**
 * 고객 이름을 입력·수정했을 때, 그 견적번호로 저장된 계약·입금·안내문자 기록의
 * 고객 이름도 서버에서 같이 맞춰 줍니다. 계약이 없으면 아무 일도 하지 않습니다.
 */
function syncContractName(estimateId: string, name: string) {
  const clean = (name ?? "").trim();
  if (!estimateId || !clean) return;
  void renameReservationCustomer({ data: { estimateId, customerName: clean } }).catch(() => {
    /* 저장에 실패하면 화면 값은 그대로 두고 다음 저장 때 다시 시도합니다 */
  });
}

/**
 * 이사 날짜를 수정했을 때, 그 견적번호로 저장된 계약(고객 견적서)의 이사일도
 * 서버에서 같이 맞춰 줍니다. 계약 달력도 같은 값을 읽으므로 함께 반영됩니다.
 * 계약이 없으면 아무 일도 하지 않습니다.
 */
function syncContractMoveDate(estimateId: string, moveDate: string) {
  const clean = (moveDate ?? "").trim();
  if (!estimateId || !/^\d{4}-\d{2}-\d{2}$/.test(clean)) return;
  void updateReservationMoveDate({ data: { estimateId, moveDate: clean } })
    .then((r) => {
      // 날짜가 실제로 바뀌었으면 첫 화면 달력·예약 현황이 다시 읽도록 알립니다.
      if (r?.ok && r.updated > 0) window.dispatchEvent(new Event("jimpick:payment-updated"));
    })
    .catch(() => {
      /* 저장에 실패하면 화면 값은 그대로 두고 다음 저장 때 다시 시도합니다 */
    });
}

// ============ Step 1: Customer ============
export function Step1() {
  const {
    draft,
    updateDraft,
    setScreen,
    loadEstimate,
    openEstimate,
    estimates,
    deleteEstimate,
    applyCustomerName,
    customerFlow,
  } = useApp();
  const [err, setErr] = useState("");
  /** 날짜별 확정 예약 건수 — 실제 예약 데이터(estimate_terms)에서 집계해 달력에 표시 */
  const [bookingCounts, setBookingCounts] = useState<Record<string, number>>({});
  const [bookings, setBookings] = useState<Record<string, CalendarBooking[]>>({});
  const loadBookings = useCallback(() => {
    if (customerFlow) return;
    getReservationCounts()
      .then((r) => {
        if (!r?.ok) return;
        setBookingCounts(r.counts);
        setBookings(
          Object.fromEntries(
            Object.entries(r.reservations ?? {}).map(([d, list]) => [
              d,
              list.map((b) => ({
                estimateId: b.estimateId,
                termsId: b.termsId,
                customerName: b.customerName,
                total: b.total,
                sheetNo: b.sheetNo,
                confirmedBy: b.confirmedBy,
                moveTime: b.moveTime,
                fromArea: b.fromArea,
                toArea: b.toArea,
                moveType: b.moveType,
                truck: b.truck,
                staffName: b.staffName,
                sizeTab: b.sizeTab,
                paymentStatus: b.paymentStatus,
                calendarSelected: b.calendarSelected,
              })),
            ]),
          ),
        );
      })
      .catch(() => {
        /* 못 읽으면 표시만 비웁니다(가짜 숫자를 만들지 않습니다) */
      });
  }, [customerFlow]);
  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  /**
   * 달력에서 계약을 삭제하면 견적 내역·직원 링크·예약 문자까지 함께 삭제 상태가 됩니다.
   * (서버의 soft_delete_estimate 한 곳에서 처리 → 한쪽만 지워지는 일이 없습니다)
   */
  const contractDelete = useDeleteContract({
    source: "calendar",
    onDeleted: (estimateId, _intakeIds, info) => {
      deleteEstimate(estimateId);
      loadBookings();
      if (info?.absent) toast.success("목록에서 정리했습니다", { description: "서버에는 이미 없는 항목이라 이 기기에 남은 기록만 지웠습니다." });
      else toast.success("계약을 삭제했습니다", {
        description: "달력 일정과 견적 내역에서 함께 삭제되었습니다.",
      });
    },
  });

  /** 다른 휴대전화에서 삭제한 견적은 이 기기 목록에서도 감춥니다 */
  useEffect(() => {
    if (customerFlow) return;
    let alive = true;
    listDeletedEstimateIds()
      .then((r) => {
        if (!alive || !r?.ok) return;
        for (const id of r.ids) deleteEstimate(id);
      })
      .catch(() => {
        /* 못 읽으면 이 기기 목록은 그대로 둡니다 */
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const moveTypes: MoveType[] = ["포장이사", "반포장이사", "일반이사", "보관이사", "사무실이사"];
  const next = () => {
    if (!draft.customerName.trim()) return setErr("고객명을 입력해 주세요.");
    if (!draft.phone.trim()) return setErr("연락처를 입력해 주세요.");
    setScreen("step2");
  };
  // 첫 단계: 오른쪽으로 밀어도 작성 중인 견적을 닫지 않습니다.
  const swipe = useSwipeNav(undefined, next);
  return (
    <MobileShell className="jp-estimate-flow jp-tone-1 jp-redesign">
      <StepHero step={1} total={customerFlow ? 4 : 6} title="고객 정보" pose="clipboard"
        bubble="이사 견적을 위해 고객 정보를 입력해 주세요!" onBack={() => setScreen("home")} />
      <div className="px-4 pt-1 space-y-4 flex-1 overflow-auto pb-32" {...swipe}>
        {!customerFlow && draft.intakeRequestId && (
          <div className="rounded-2xl bg-[#EFF6FF] p-3 text-sm text-[#1E3A8A] space-y-0.5">
            <div className="font-black">고객 사전정보로 채운 견적 초안입니다. 모든 칸을 고칠 수 있습니다.</div>
            <div>출발지 층수: {draft.intakeFromFloor ?? "방문 확인 예정"} · 도착지 층수: {draft.intakeToFloor ?? "방문 확인 예정"}</div>
            {draft.intakeFromSize && <div>고객이 고른 출발지 평수(참고): {draft.intakeFromSize}</div>}
            {draft.intakeToSize && <div>고객이 고른 도착지 평수(참고): {draft.intakeToSize}</div>}
            <div>엘리베이터·사다리차: 방문 후 결정 · 폐기물 처리비: 방문 후 확인</div>
            {draft.intakeNote && <div className="whitespace-pre-line text-[#374151]">{draft.intakeNote}</div>}
          </div>
        )}
        <FormCard>
        <FormRow icon={<User className="h-5 w-5" />} label="고객명">
          <TextInput
            aria-label="고객명"
            placeholder="홍길동"
            value={draft.customerName}
            onChange={(e) => updateDraft({ customerName: e.target.value })}
            onBlur={(e) => { if (!customerFlow) syncContractName(draft.id, e.target.value); }}
          />
        </FormRow>
        <FormRow icon={<Phone className="h-5 w-5" />} label="연락처">
          <TextInput
            aria-label="연락처"
            placeholder="010-0000-0000"
            value={formatTel(draft.phone)}
            onChange={(e) => onFormatted(e, formatTel, (v) => updateDraft({ phone: v }))}
            inputMode="numeric"
          />
        </FormRow>
        <FormRow icon={<Truck className="h-5 w-5" />} label="이사 종류" stack>
          <div className="grid grid-cols-2 gap-2">
            {moveTypes.map((t) => {
              // 보관이사는 다른 이사 종류와 '함께' 선택되는 보관 서비스 토글입니다.
              const isStorage = t === "보관이사";
              const selected = isStorage ? usesStorage(draft) : draft.moveType === t;
              return (
                <Card
                  key={t}
                  selected={selected}
                  onClick={() => {
                    if (isStorage) {
                      // 켜고 끄기 — moveType 자체가 보관이사면 끌 때 기본 종류로 되돌립니다.
                      if (usesStorage(draft)) {
                        updateDraft(
                          draft.moveType === "보관이사"
                            ? { storageEnabled: false, moveType: "일반이사" }
                            : { storageEnabled: false },
                        );
                      } else {
                        updateDraft({ storageEnabled: true });
                      }
                    } else {
                      // 기본 이사 종류 선택 — 기존에 보관이사였으면 보관 서비스는 유지합니다.
                      updateDraft({
                        moveType: t,
                        storageEnabled: draft.storageEnabled || draft.moveType === "보관이사",
                      });
                    }
                  }}
                  className={`text-center py-3 ${customerFlow && selected ? "jp-pick-orange" : ""}`}
                >
                  <div className="text-[17px] font-black text-[#25282D]">{t}</div>
                </Card>
              );
            })}
          </div>
        </FormRow>
        </FormCard>
        <FormCard>
        <FormRow icon={<CalendarDaysIcon className="h-5 w-5" />} label="이사 날짜" stack>
          <MoveDateCalendar
            value={draft.moveDate}
            onSelect={(date) =>
              updateDraft({
                moveDate: date,
                storageStart:
                  !draft.storageStart || draft.storageStart === draft.moveDate
                    ? date
                    : draft.storageStart,
              })
            }
          />
        </FormRow>
        <FormRow icon={<ClockIcon className="h-5 w-5" />} label="시작 시간">
          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="오전 오후"
              value={draft.moveTime.split(" ")[0]}
              onChange={(e) =>
                updateDraft({
                  moveTime: `${e.target.value} ${draft.moveTime.split(" ")[1] || "09:00"}`,
                })
              }
              className="px-3 py-3 rounded-xl border border-[#D6E4F5] bg-white text-[18px] font-bold text-[#25282D]"
            >
              <option>오전</option>
              <option>오후</option>
            </select>
            <select
              aria-label="시작 시각"
              value={draft.moveTime.split(" ")[1] || "09:00"}
              onChange={(e) =>
                updateDraft({
                  moveTime: `${draft.moveTime.split(" ")[0] || "오전"} ${e.target.value}`,
                })
              }
              className="px-3 py-3 rounded-xl border border-[#D6E4F5] bg-white text-[18px] font-bold text-[#25282D]"
            >
              {Array.from({ length: 12 }, (_, i) => `${String(i + 1).padStart(2, "0")}:00`).map(
                (h) => (
                  <option key={h}>{h}</option>
                ),
              )}
            </select>
          </div>
        </FormRow>
        <FormRow icon={<StickyNote className="h-5 w-5" />} label="고객 메모" stack>
          <textarea
            aria-label="고객 메모"
            value={draft.memo}
            onChange={(e) => updateDraft({ memo: e.target.value })}
            placeholder="예) 엘리베이터 예약 필요, 반려동물 있음, 오전 도착 희망 등"
            rows={3}
            className="w-full px-4 py-3 rounded-xl border border-[#D6E4F5] bg-white text-[18px] font-semibold text-[#25282D] placeholder:text-[#7C899D] focus:outline-none focus:border-[#1565E0] resize-none"
          />
        </FormRow>
        </FormCard>
        {err && <div className="text-sm text-[#D95C5C]">{err}</div>}
      </div>
      <BottomButtonBar>
        <PrimaryButton className="jp-next-btn" onClick={next}><span className="inline-flex items-center gap-2">다음 <ChevronRight className="h-6 w-6" /></span></PrimaryButton>
      </BottomButtonBar>
      <DeleteContractDialog
        open={contractDelete.open}
        busy={contractDelete.busy}
        error={contractDelete.error}
        disabled={contractDelete.forbidden}
        onCancel={contractDelete.cancel}
        onConfirm={contractDelete.confirm}
      />
    </MobileShell>
  );
}

// ============ Step 2: Address (카카오맵) ============
function AddressSearch({
  label,
  value,
  detail,
  onSelect,
  onDetail,
}: {
  label: string;
  value: string;
  detail: string;
  onSelect: (a: string, coord: { x: number; y: number; jibun?: string; zip?: string }) => void;
  onDetail: (d: string) => void;
}) {
  // null = 선택한 주소 표시, 문자열 = 새 주소 검색 중
  const [q, setQ] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<KakaoPlace[]>([]);

  const run = async (query?: string, silent = false) => {
    const term = (query ?? q ?? value).trim();
    if (!term) return;
    setLoading(true);
    setOpen(true);
    try {
      const res = await searchAddress({ data: { query: term, intakeToken: intakeLinkToken() } });
      if (res.error && !silent) toast.error(res.error);
      setResults(res.places);
      if (!res.error && res.places.length === 0 && !silent) toast.info("검색 결과가 없습니다");
    } catch {
      if (!silent) toast.error("주소 검색에 실패했습니다");
    } finally {
      setLoading(false);
    }
  };

  // 입력하면 자동으로 검색 결과를 띄우고, 클릭하면 바로 등록됩니다.
  useEffect(() => {
    const term = (q ?? "").trim();
    if (term.length < 2) return;
    const t = setTimeout(() => run(term, true), 400);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <Card className="space-y-3">
      <div className="text-[18px] font-black text-[#3E9B78]">{label}</div>
      <div className="flex gap-2">
        <TextInput
          aria-label={`${label} 주소 검색`}
          placeholder="도로명·지번·건물명 검색"
          value={q ?? value}
          onFocus={(e) => {
            if (q === null && value) e.currentTarget.select();
          }}
          onChange={(e) => {
            setQ(e.target.value);
            // 검색어를 고치는 동안 예전에 선택한 주소/좌표가 유효한 값으로 남지 않게 합니다.
            onSelect(e.target.value, { x: 0, y: 0 });
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") run();
          }}
        />
        <button
          onClick={() => run()}
          className="px-4 rounded-xl text-white font-semibold"
          style={{ background: "linear-gradient(135deg, #3578C8, #3578C8)" }}
        >
          <Search className="w-5 h-5" />
        </button>
      </div>
      {open && (
        <div className="border border-[#E5E7EB] rounded-xl max-h-52 overflow-auto bg-white">
          {loading && <div className="px-4 py-3 text-sm text-[#6B7280]">검색 중...</div>}
          {!loading &&
            results.map((a, i) => (
              <button
                key={`${a.name}-${i}`}
                onClick={() => {
                  onSelect(addressWithBuilding(a.roadAddress || a.address, a.buildingName), { x: a.x, y: a.y, jibun: a.jibunAddress || a.address, zip: a.zipCode });
                   setOpen(false);
                   setQ(null);
                  tap();
                }}
                className="w-full text-left px-4 py-3 hover:bg-[#F7F8F5] text-sm border-b last:border-b-0 border-[#E5E7EB]"
              >
                <div className="text-[17px] font-black text-[#25282D]">{a.name}</div>
                <div className="mt-0.5 text-[15px] font-semibold text-[#6B7280]">
                  {a.roadAddress || a.address}
                </div>
              </button>
            ))}
        </div>
      )}
      {(q ?? "").trim().length > 0 && (
        <button
          onClick={() => {
            onSelect((q ?? "").trim(), { x: 0, y: 0 });
            setOpen(false);
            setQ(null);
            tap();
          }}
          className="w-full text-sm font-semibold rounded-xl py-2.5 border border-[#3578C8] text-[#25282D] bg-white"
        >
          검색이 안 되면: 입력한 주소 그대로 사용
        </button>
      )}
      <TextInput
        placeholder="상세주소 (예: 101동 1203호)"
        value={detail}
        onChange={(e) => onDetail(e.target.value)}
      />
    </Card>
  );
}

export function Step2() {
  const { draft, updateDraft, setScreen, customerFlow } = useApp();
  const [path, setPath] = useState<{ x: number; y: number }[] | null>(null);
  const [routing, setRouting] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const from = draft.fromX && draft.fromY ? { x: draft.fromX, y: draft.fromY } : null;
  const to = draft.toX && draft.toY ? { x: draft.toX, y: draft.toY } : null;
  const hasFrom = Boolean(draft.fromAddress?.trim());
  const hasDestination = Boolean(draft.toAddress?.trim());

  // 직접 입력해 좌표가 없는 주소: 기본주소(괄호 속 건물명·상세주소 제외)로 위치만 찾아 채웁니다.
  // 입력한 주소 글자와 상세주소는 바꾸지 않습니다.
  const geoTried = useRef<Record<string, boolean>>({});
  useEffect(() => {
    const sides: ("from" | "to")[] = ["from", "to"];
    for (const side of sides) {
      const addr = (side === "from" ? draft.fromAddress : draft.toAddress)?.trim() ?? "";
      const has = side === "from" ? !!from : !!to;
      if (!addr || has) continue;
      const base = addr.replace(/\s*\(.*?\)\s*/g, " ").trim();
      if (!base || geoTried.current[`${side}:${base}`]) continue;
      geoTried.current[`${side}:${base}`] = true;
      searchAddress({ data: { query: base.slice(0, 100), intakeToken: intakeLinkToken() } })
        .then((res) => {
          const p = res.places?.find((x) => Number.isFinite(x.x) && Number.isFinite(x.y) && x.x && x.y);
          if (!p) return;
          const cur = (side === "from" ? draft.fromAddress : draft.toAddress)?.trim();
          if (cur !== addr) return;
          updateDraft(side === "from" ? { fromX: p.x, fromY: p.y } : { toX: p.x, toY: p.y });
        })
        .catch(() => {
          delete geoTried.current[`${side}:${base}`];
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.fromAddress, draft.toAddress, !!from, !!to]);
  useEffect(() => {
    // 도착지를 입력하지 않은 경우 지도와 거리를 표시하지 않습니다.
    if (!hasDestination) {
      setPath(null);
      setRouting(false);
      setRouteError(null);
      return;
    }
    if (!hasFrom || !from || !to) {
      // 주소는 넣었는데 좌표가 없는 경우 — 「입력한 주소 그대로 사용」으로 넣으면 이렇게 됩니다.
      // 그동안 아무 안내 없이 거리·시간이 비어 있어서 이유를 알 수 없었습니다.
      if (hasFrom && hasDestination) {
        const which = !from && !to ? "출발지와 도착지" : !from ? "출발지" : "도착지";
        setRouteError(
          `${which} 주소를 검색 결과 목록에서 선택해 주세요. 직접 입력한 주소는 위치를 알 수 없어 거리·시간을 계산하지 못합니다.`,
        );
      } else setRouteError(null);
      setPath(null);
      setRouting(false);
      return;
    }
    let cancelled = false;
    // 직접 입력한 거리·시간은 같은 주소인 동안 자동 계산 결과로 덮어쓰지 않습니다 (지도 경로만 그립니다).
    const manual = isRouteManual(draft);
    setRouting(true);
    setRouteError(null);
    setPath(null);
    (async () => {
      try {
        const res = await getRoute({ data: { originX: from.x, originY: from.y, destX: to.x, destY: to.y, intakeToken: intakeLinkToken() } });
        if (cancelled) return;
        if (!res.ok || !res.distanceKm) {
          // 실패 시 직선거리를 정상 거리처럼 표시하지 않습니다.
          if (!manual) updateDraft({ distanceKm: 0, durationMin: 0 });
          setRouteError(res.error ?? "도로 경로를 계산할 수 없습니다. 주소를 다시 확인해 주세요.");
          return;
        }
        setPath(res.path.length > 1 ? res.path : null);
        if (!manual) updateDraft({ distanceKm: res.distanceKm, durationMin: res.durationMin });
      } catch {
        if (!cancelled) {
          if (!manual) updateDraft({ distanceKm: 0, durationMin: 0 });
          setRouteError("도로 경로를 계산할 수 없습니다. 주소를 다시 확인해 주세요.");
        }
      } finally {
        if (!cancelled) setRouting(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [from?.x, from?.y, to?.x, to?.y, hasFrom, hasDestination, tick]);

  /**
   * 상세주소에서 찾은 층수를 해당 장소의 층수 칸에만 넣습니다.
   * 사장님이 직접 고친 층수는 덮어쓰지 않고, 층·호 정보가 없으면 그대로 둡니다.
   */
  const autoFloor = (side: "from" | "to", detail: string) => {
    const edited = side === "from" ? draft.fromFloorEdited : draft.toFloorEdited;
    if (edited) return {};
    const n = parseFloorFromDetail(detail);
    if (n === null) return {};
    return side === "from" ? { fromFloor: n } : { toFloor: n };
  };

  const swipe = useSwipeNav(
    () => setScreen("step1"),
    () => (hasFrom ? setScreen("step3") : toast.error("출발지 주소를 입력해 주세요.")),
  );
  return (
    <MobileShell className="jp-estimate-flow jp-tone-2 jp-redesign">
      <StepHero step={2} total={customerFlow ? 4 : 6} title="주소 입력" pose="mappin"
        bubble="출발지와 도착지 주소를 입력해 주세요!" onBack={() => setScreen("step1")} />
      <div className="px-4 pt-1 space-y-4 flex-1 overflow-auto pb-32" {...swipe}>
        <AddressSearch
          label="출발지"
          value={draft.fromAddress}
          detail={draft.fromDetail}
          onSelect={(a, c) => {
            setPath(null);
            updateDraft({
              fromAddress: a,
              fromJibun: c.jibun, fromZip: c.zip,
              distanceKm: 0,
              durationMin: 0,
              fromX: c.x || null,
              fromY: c.y || null,
            });
          }}
          onDetail={(d) => updateDraft({ fromDetail: d, ...autoFloor("from", d) })}
        />
        <AddressSearch
          label="도착지"
          value={draft.toAddress}
          detail={draft.toDetail}
          onSelect={(a, c) => {
            setPath(null);
            updateDraft({
              toAddress: a,
              toJibun: c.jibun, toZip: c.zip,
              distanceKm: 0,
              durationMin: 0,
              toX: c.x || null,
              toY: c.y || null,
            });
          }}
          onDetail={(d) => updateDraft({ toDetail: d, ...autoFloor("to", d) })}
        />
        {!hasDestination && !from && (
          <p className="text-center text-sm font-semibold text-muted-foreground">도착지를 입력하면 경로가 표시됩니다</p>
        )}
        {(from || to) && (
          <Card className="pb-5">
            <div className="font-bold mb-2">경로 안내</div>
            <div data-no-swipe><KakaoMap from={from} to={to} path={path} height={280} /></div>
            {routeError && !routing ? (
              <div className="mt-3 rounded-xl bg-[#FFF1F1] border border-[#FFD4D4] p-3 text-center space-y-2">
                <div className="text-xs font-semibold text-[#D95C5C] leading-relaxed">
                  {routeError}
                </div>
                <button
                  onClick={() => {
                    tap("click");
                    setTick((t) => t + 1);
                  }}
                  className="px-4 min-h-12 rounded-xl bg-[#3578C8] text-white text-sm font-bold transition-transform active:scale-[0.97]"
                >
                  다시 계산
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 mt-3 pb-1 text-center">
                <div>
                  <div className="text-xs text-[#6B7280]">실거리 (도로 기준)</div>
                  <div className="text-lg font-bold leading-7">
                    {routing
                      ? "계산 중..."
                      : from && to && routeDistance(draft) != null
                        ? `${routeDistance(draft)} km`
                        : "-"}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#6B7280]">예상 이동시간</div>
                  <div className="text-lg font-bold leading-7">
                    {routing
                      ? "계산 중..."
                      : from && to && routeDuration(draft) != null
                        ? `${routeDuration(draft)} 분`
                        : "-"}
                  </div>
                </div>
              </div>
            )}
          </Card>
        )}
      </div>

      <BottomButtonBar>
        <PrimaryButton className="jp-next-btn" onClick={() => setScreen("step3")} disabled={!hasFrom}>
          다음: 작업 조건
        </PrimaryButton>
      </BottomButtonBar>
    </MobileShell>
  );
}

/**
 * 손가락으로 좌우로 밀면 이전/다음 단계로 넘어갑니다.
 *  · 오른쪽으로 밀기 → 이전(onPrev), 왼쪽으로 밀기 → 다음(onNext)
 *  · 가로로 70px 이상 + 세로 움직임보다 가로가 확실히 클 때만 반응(세로 스크롤·버튼 탭과 충돌 방지)
 */
const SWIPE_IGNORE = 'textarea,input[type="range"],select,[contenteditable="true"],[role="slider"],.jp-room-quantity-button,[data-no-swipe],[data-swipe-ignore]';

/** 시작 지점이 가로로 스크롤되는 목록 안이면 단계 넘기기 대신 목록이 움직이게 둡니다. */
function insideHorizontalScroller(el: Element | null, stop: Element) {
  for (let cur = el; cur && cur !== stop; cur = cur.parentElement) {
    if (cur.scrollWidth > cur.clientWidth + 2) {
      const ox = getComputedStyle(cur).overflowX;
      if (ox === "auto" || ox === "scroll") return true;
    }
  }
  return false;
}

export function swipeDirection(dx: number, dy: number, ms: number, holdMs = 0): "next" | "prev" | null {
  // 0.3초 이상 멈춰 있다가 움직이면 꾹 눌러 옮기기로 보고 단계를 넘기지 않습니다.
  if (ms > 800 || holdMs > 300) return null;
  if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.8) return null;
  return dx < 0 ? "next" : "prev";
}

function useSwipeNav(onPrev?: () => void, onNext?: () => void) {
  const start = useRef<{ x: number; y: number; t: number; moved?: number } | null>(null);
  const begin = (target: EventTarget, stop: Element, x: number, y: number) => {
    const el = target instanceof Element ? target : null;
    const editing = el instanceof HTMLInputElement && el === document.activeElement; // 입력 중인 칸의 글자 선택은 그대로 둡니다
    if (editing || el?.closest(SWIPE_IGNORE) || insideHorizontalScroller(el, stop)) { start.current = null; return; }
    start.current = { x, y, t: Date.now() };
  };
  const finish = (x: number, y: number) => {
    const s = start.current;
    start.current = null;
    if (!s) return;
    const dir = swipeDirection(x - s.x, y - s.y, Date.now() - s.t, (s.moved ?? Date.now()) - s.t);
    if (dir === "next") onNext?.();
    else if (dir === "prev") onPrev?.();
  };
  return {
    onTouchStart: (e: ReactTouchEvent) => {
      if (e.touches.length !== 1) { start.current = null; return; }
      begin(e.target, e.currentTarget, e.touches[0].clientX, e.touches[0].clientY);
      if (!start.current) return;
      // 가로로 확실히 밀 때만 브라우저 자체 뒤로가기 제스처를 막아 견적이 닫히지 않게 합니다.
      const host = e.currentTarget;
      const guard = (event: Event) => {
        const ev = event as TouchEvent;
        const s = start.current;
        const t = ev.touches[0];
        if (!s || !t || ev.touches.length !== 1) return;
        if ((s.moved ?? Date.now()) - s.t > 300) return; // 꾹 눌러 옮기는 중에는 관여하지 않습니다
        const dx = Math.abs(t.clientX - s.x);
        if (dx > 10 && dx > Math.abs(t.clientY - s.y) * 1.2 && ev.cancelable) ev.preventDefault();
      };
      const done = () => {
        host.removeEventListener("touchmove", guard);
        host.removeEventListener("touchend", done);
        host.removeEventListener("touchcancel", done);
      };
      host.addEventListener("touchmove", guard, { passive: false });
      host.addEventListener("touchend", done);
      host.addEventListener("touchcancel", done);
    },
    onTouchMove: (e: ReactTouchEvent) => {
      const s = start.current;
      const t = e.touches[0];
      if (e.touches.length !== 1) { start.current = null; return; }
      if (s && t && s.moved === undefined && Math.hypot(t.clientX - s.x, t.clientY - s.y) > 8) s.moved = Date.now();
    },
    onTouchEnd: (e: ReactTouchEvent) => {
      const t = e.changedTouches[0];
      if (t) finish(t.clientX, t.clientY);
    },
    onTouchCancel: () => { start.current = null; },
    // 컴퓨터 마우스 끌기(터치는 위 처리만 사용)
    onPointerDown: (e: ReactPointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      begin(e.target, e.currentTarget, e.clientX, e.clientY);
    },
    onPointerUp: (e: ReactPointerEvent) => { if (e.pointerType === "mouse") finish(e.clientX, e.clientY); },
  };
}

// ============ Step 3: Work condition ============
/**
 * 층수 입력 — 직접 입력 + 「−/+」 버튼(길게 누르면 연속으로 오르내림).
 * 1~100 정수만 저장합니다.
 */
export function FloorStepper({
  value,
  onChange,
  label,
  min = 1,
  max = 100,
}: {
  value: number;
  onChange: (n: number) => void;
  label: string;
  min?: number;
  max?: number;
}) {
  const timers = useRef<{ t?: ReturnType<typeof setTimeout>; i?: ReturnType<typeof setInterval> }>(
    {},
  );
  const valueRef = useRef(value);
  valueRef.current = value;
  const clear = () => {
    if (timers.current.t) clearTimeout(timers.current.t);
    if (timers.current.i) clearInterval(timers.current.i);
    timers.current = {};
  };
  useEffect(() => clear, []);
  const step = (dir: 1 | -1) => {
    const next =
      dir === 1 ? Math.min(max, valueRef.current + 1) : Math.max(min, valueRef.current - 1);
    if (next === valueRef.current) return;
    valueRef.current = next;
    onChange(next);
  };
  const hold = (dir: 1 | -1) => {
    tap("soft");
    step(dir);
    clear();
    // 길게 누르면 계속 오르내립니다
    timers.current.t = setTimeout(() => {
      timers.current.i = setInterval(() => step(dir), 80);
    }, 400);
  };
  return (
    <div className="flex items-center gap-2 select-none">
      <button
        onPointerDown={() => hold(-1)}
        onPointerUp={clear}
        onPointerLeave={clear}
        onPointerCancel={clear}
        onContextMenu={(e) => e.preventDefault()}
        className="w-10 h-10 rounded-full bg-gradient-to-b from-white to-[#F7F8F5] border border-[#E5E7EB] shadow-[0_3px_0_#E5E7EB] flex items-center justify-center active:translate-y-[2px] touch-none"
        aria-label={`${label} 감소`}
      >
        <Minus className="w-5 h-5 text-[#6B7280]" />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (!Number.isFinite(n)) return;
          onChange(Math.min(max, Math.max(min, Math.floor(n))));
        }}
        className="w-16 text-center text-xl font-bold tabular-nums rounded-xl border border-[#E5E7EB] py-1.5"
        aria-label={label}
      />
      <button
        onPointerDown={() => hold(1)}
        onPointerUp={clear}
        onPointerLeave={clear}
        onPointerCancel={clear}
        onContextMenu={(e) => e.preventDefault()}
        className="w-10 h-10 rounded-full flex items-center justify-center text-white shadow-[0_3px_0_#285C99] active:translate-y-[2px] touch-none"
        style={{ background: "linear-gradient(180deg, #5B93D6 0%, #3578C8 100%)" }}
        aria-label={`${label} 증가`}
      >
        <Plus className="w-5 h-5" />
      </button>
    </div>
  );
}

export function Step3() {
  const { draft, updateDraft, setScreen, customerFlow, aiScanEnabled } = useApp();
  const ladderUnit = getPricing().ladder;

  /** 출발지/도착지 작업 방식(계단·엘리베이터)을 각각 독립적으로 설정합니다. 한쪽을 바꿔도 반대편은 그대로 둡니다. */
  // 공용 workEnv(구 데이터 호환·다른 화면 표시용) 계산
  const combineEnv = (f?: WorkMethod, t?: WorkMethod): WorkEnv => {
    const stair = f === "계단" || t === "계단";
    const elev = f === "엘리베이터" || t === "엘리베이터";
    return stair && elev ? "계단+엘리베이터" : stair ? "계단" : elev ? "엘리베이터" : "없음";
  };
  const setSideEnv = (side: "from" | "to", method: WorkMethod) => {
    tap("soft");
    // 계단·엘리베이터를 고르면 그 장소의 사다리차는 해제(계단/엘리베이터/사다리차 중 하나만).
    if (side === "from") {
      updateDraft({
        fromEnv: method,
        fromDecideOnVisit: false,
        workEnv: combineEnv(method, draft.toEnv),
        ladderFrom: false,
        ladderFromPrice: 0,
        ladder: draft.ladderTo ? 1 : 0,
        ladderPrice: draft.ladderToPrice,
      });
    } else {
      updateDraft({
        toEnv: method,
        toDecideOnVisit: false,
        workEnv: combineEnv(draft.fromEnv, method),
        ladderTo: false,
        ladderToPrice: 0,
        ladder: draft.ladderFrom ? 1 : 0,
        ladderPrice: draft.ladderFromPrice,
      });
    }
  };

  /**
   * 층수 입력 — 지하 5층 ~ 100층 정수만 저장. 출발지·도착지 독립.
   * 직접 고치면 주소에서 찾은 층수로 다시 덮어쓰지 않습니다.
   */
  const setSideFloor = (side: "from" | "to", raw: number) => {
    if (!Number.isFinite(raw)) return;
    const n = Math.min(100, Math.max(-5, Math.floor(raw)));
    if (n === 0) return;
    updateDraft(
      side === "from" ? { fromFloor: n, fromFloorEdited: true } : { toFloor: n, toFloorEdited: true },
    );
  };

  /** 출발지/도착지 사다리차 사용 — 각각 독립(5단계 차량 화면과 같은 필드를 씁니다). */
  const toggleSideLadder = (side: "from" | "to") => {
    tap("soft");
    if (side === "from") {
      const on = !draft.ladderFrom;
      const price = on ? draft.ladderFromPrice || ladderUnit : 0;
      updateDraft({
        ladderFrom: on,
        ...(on ? { fromDecideOnVisit: false } : {}),
        ladderFromPrice: price,
        ladderFromSeparate: false,
        ladder: (on ? 1 : 0) + (draft.ladderTo ? 1 : 0),
        ladderPrice: price + draft.ladderToPrice,
        // 사다리차를 켜면 그 장소의 계단/엘리베이터 선택 해제(셋 중 하나만).
        ...(on ? { fromEnv: undefined, workEnv: combineEnv(undefined, draft.toEnv) } : {}),
      });
    } else {
      const on = !draft.ladderTo;
      const price = on ? draft.ladderToPrice || ladderUnit : 0;
      updateDraft({
        ladderTo: on,
        ...(on ? { toDecideOnVisit: false } : {}),
        ladderToPrice: price,
        ladderToSeparate: false,
        ladder: (draft.ladderFrom ? 1 : 0) + (on ? 1 : 0),
        ladderPrice: draft.ladderFromPrice + price,
        ...(on ? { toEnv: undefined, workEnv: combineEnv(draft.fromEnv, undefined) } : {}),
      });
    }
  };
  // 예전 자료에서 사다리차와 계단/엘리베이터가 함께 저장된 경우 사다리차 하나만 남깁니다.
  useEffect(() => {
    const fixFrom = !!draft.ladderFrom && !!draft.fromEnv;
    const fixTo = !!draft.ladderTo && !!draft.toEnv;
    if (!fixFrom && !fixTo) return;
    const f = fixFrom ? undefined : draft.fromEnv;
    const t = fixTo ? undefined : draft.toEnv;
    updateDraft({ fromEnv: f, toEnv: t, workEnv: combineEnv(f, t) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.ladderFrom, draft.ladderTo, draft.fromEnv, draft.toEnv]);
  const swipe = useSwipeNav(
    () => setScreen("step2"),
     () => setScreen(customerFlow ? "scan" : afterWorkConditions(aiScanEnabled)),
  );
  return (
    <MobileShell className="jp-estimate-flow jp-tone-3 jp-redesign">
      <StepHero step={3} total={customerFlow ? 4 : 6} title="작업 조건" pose="elevator"
        bubble="층수·엘리베이터·사다리차 조건을 골라 주세요!" onBack={() => setScreen("step2")} />
      <div className="px-4 pt-1 space-y-5 flex-1 overflow-auto pb-32" {...swipe}>
        {(["from", "to"] as const).map((side) => {
          const isFrom = side === "from";
          const place = isFrom ? "출발지" : "도착지";
          const floor = isFrom ? draft.fromFloor : draft.toFloor;
          const ladderOn = isFrom ? !!draft.ladderFrom : !!draft.ladderTo;
          // 예전에 저장된 자료에 둘 다 켜져 있어도 화면에는 사다리차 하나만 선택으로 보입니다.
          const env = ladderOn ? undefined : isFrom ? draft.fromEnv : draft.toEnv;
          return (
            <Fragment key={side}>
            <div
              key={side}
              className={isFrom ? "" : "mt-7 border-t-2 border-dashed border-[#D7DEEB] pt-7"}
            >
              <Field label={`${place} 작업 조건`}>
                <div className="grid grid-cols-2 gap-3">
                  <Card
                    selected={env === "계단"}
                    onClick={() => setSideEnv(side, "계단")}
                    className="text-center py-5"
                  >
                    <Art3D src={ENV_IMG["계단"]} alt="계단" size={56} className="mx-auto mb-2" />
                    <div className="text-[17px] font-black text-[#25282D]">계단 (수작업)</div>
                  </Card>
                  <Card
                    selected={env === "엘리베이터"}
                    onClick={() => setSideEnv(side, "엘리베이터")}
                    className="text-center py-5"
                  >
                    <Art3D
                      src={ENV_IMG["엘리베이터"]}
                      alt="엘리베이터"
                      size={56}
                      className="mx-auto mb-2"
                    />
                    <div className="text-[17px] font-black text-[#25282D]">엘리베이터</div>
                  </Card>
                </div>
                {customerFlow && (() => {
                  const decide = isFrom ? !!draft.fromDecideOnVisit : !!draft.toDecideOnVisit;
                  return (
                    <Card
                      selected={decide}
                      onClick={() => updateDraft(isFrom
                        ? { fromDecideOnVisit: !decide, ...(decide ? {} : { fromEnv: undefined, ladderFrom: false }) }
                        : { toDecideOnVisit: !decide, ...(decide ? {} : { toEnv: undefined, ladderTo: false }) })}
                      className="mt-3 text-center py-4"
                    >
                      <div className="text-[17px] font-black text-[#25282D]">방문 후 결정</div>
                      <div className="text-[14px] font-semibold text-[#6B7280]">잘 모르시면 눌러 주세요</div>
                    </Card>
                  );
                })()}
                {!env && !ladderOn && !(isFrom ? draft.fromDecideOnVisit : draft.toDecideOnVisit) && (
                  <div className="mt-2 text-[13px] font-semibold text-[#D95C5C]">
                    {place} 작업 방식을 선택해 주세요 (계단 / 엘리베이터)
                  </div>
                )}
                <div className="h-3" />
                <Card selected={ladderOn} onClick={() => toggleSideLadder(side)}>
                  <div className="flex items-center gap-3">
                    <Art3D src={VEHICLE_IMG.ladder} alt="사다리차" size={48} />
                    <div className="flex-1">
                      <div className="text-[17px] font-black text-[#25282D]">
                        {place} 사다리차 사용
                      </div>
                      <div className="text-[14px] font-semibold text-[#6B7280]">
                        필요하면 눌러서 선택하세요
                      </div>
                    </div>
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center ${
                        ladderOn ? "bg-[#3578C8] text-white" : "border-2 border-[#E5E7EB]"
                      }`}
                    >
                      {ladderOn && <Check className="w-4 h-4" />}
                    </div>
                  </div>
                </Card>
                <div className="h-3" />
                <Card>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-[17px] font-black text-[#25282D]">{place} 층수</div>
                      <div className="mt-0.5 text-[14px] font-semibold text-[#6B7280]">
                        {floorLabel(floor)}
                      </div>
                    </div>
                    <FloorStepper
                      value={floor}
                      onChange={(n) => setSideFloor(side, n)}
                      label={`${place} 층수`}
                      min={-5}
                    />
                  </div>
                </Card>
              </Field>
            </div>
            </Fragment>
          );
        })}
      </div>
      <BottomButtonBar>
         <PrimaryButton className="jp-next-btn" onClick={() => setScreen(customerFlow ? "scan" : afterWorkConditions(aiScanEnabled))}>{customerFlow ? "다음: 집 평수 선택" : aiScanEnabled ? "다음: AI 촬영" : "다음: 공간별 품목"}</PrimaryButton>
      </BottomButtonBar>
    </MobileShell>
  );
}

// ============ Step 5: Vehicles (저장된 내부 키 step4 유지) ============
export function Step4() {
  const { draft, updateDraft, setScreen } = useApp();
  const [companyTruck35Price, setCompanyTruck35Price] = useState<number | null>(null);
  const readVehicleDefaults = useServerFn(getCompanyDefaults);
  useEffect(() => {
    let alive = true;
    void readVehicleDefaults().then(r => { if (alive && r.ok) setCompanyTruck35Price(r.data.truck35Price ?? null); }).catch(() => {});
    return () => { alive = false; };
  }, [readVehicleDefaults]);
  const ladderUnit = getPricing().ladder;
  const goNext = () => setScreen("options");
  const vehicles = [
    {
      key: "truck1t" as const,
      name: "1톤 차량",
      img: VEHICLE_IMG.truck1t,
      max: 10,
      val: draft.truck1t,
    },
    {
      key: "truck35t" as const,
      name: "3.5톤 차량",
      img: VEHICLE_IMG.truck5t,
      max: 10,
      val: draft.truck35t ?? 0,
    },
    {
      key: "truck5t" as const,
      name: "5톤 차량",
      img: VEHICLE_IMG.truck5t,
      max: 10,
      val: draft.truck5t,
    },
  ];
  const swipe = useSwipeNav(() => setScreen("step6"), goNext);
  return (
    <MobileShell className="jp-estimate-flow jp-tone-5 jp-redesign">
      <StepHero step={5} total={6} title="차량 선택" pose="boxes"
        bubble="짐 양에 맞는 차량을 골라 주세요!" onBack={() => setScreen("step6")} />
      <div className="px-4 pt-1 space-y-4 flex-1 overflow-auto pb-32" {...swipe}>
        {vehicles.map((v) => (
          <Card key={v.key} selected={v.val > 0} className="jp-quantity-card" data-quantity-selected={v.val > 0}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Art3D src={v.img} alt={v.name} size={72} />

                <div>
                  <div className="text-[19px] font-black text-[#25282D]">{v.name}</div>
                  <div className="text-[14px] font-bold text-[#6B7280]">최대 {v.max}대</div>
                </div>
              </div>
              <Counter
                value={v.val}
                onChange={(n) => updateDraft({ [v.key]: n, ...(v.key === "truck35t" && draft.truck35Price == null && companyTruck35Price != null ? { truck35Price: companyTruck35Price } : {}) })}
                min={0}
                max={v.max}
              />
            </div>
          </Card>
        ))}
        {(draft.truck35t ?? 0) > 0 && draft.truck35Price == null && <p role="alert" className="text-sm text-destructive">3.5톤 운송료 미설정 · 설정에서 단가를 저장한 뒤 차량을 선택해 주세요.</p>}
        <Card selected={draft.ladderFrom || draft.ladderTo}>
          <div className="flex items-center gap-3 mb-3">
            <Art3D src={VEHICLE_IMG.ladder} alt="사다리차" size={56} />
            <div>
              <div className="text-[19px] font-black text-[#25282D]">사다리차 사용 위치</div>
              <div className="text-[14px] font-bold text-[#6B7280]">출발지·도착지를 선택하세요</div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex items-center gap-2 px-3 py-3 rounded-xl border border-[#E5E7EB] bg-white font-semibold text-sm">
              <input
                type="checkbox"
                className="w-5 h-5"
                checked={draft.ladderFrom}
                onChange={(e) => {
                  tap("soft");
                  const on = e.target.checked;
                  const price = on ? draft.ladderFromPrice || ladderUnit : 0;
                  updateDraft({
                    ladderFrom: on,
                    ladderFromPrice: price,
                    ladderFromSeparate: false,
                    ladder: (on ? 1 : 0) + (draft.ladderTo ? 1 : 0),
                    ladderPrice: price + draft.ladderToPrice,
                  });
                }}
              />
              출발지
            </label>
            <label className="flex items-center gap-2 px-3 py-3 rounded-xl border border-[#E5E7EB] bg-white font-semibold text-sm">
              <input
                type="checkbox"
                className="w-5 h-5"
                checked={draft.ladderTo}
                onChange={(e) => {
                  tap("soft");
                  const on = e.target.checked;
                  const price = on ? draft.ladderToPrice || ladderUnit : 0;
                  updateDraft({
                    ladderTo: on,
                    ladderToPrice: price,
                    ladderToSeparate: false,
                    ladder: (on ? 1 : 0) + (draft.ladderFrom ? 1 : 0),
                    ladderPrice: draft.ladderFromPrice + price,
                  });
                }}
              />
              도착지
            </label>
          </div>
          <div className="mt-3 space-y-2">
            {draft.ladderFrom && (
              <Field label="출발지 금액">
                <MoneyInput
                  value={draft.ladderFromSeparate ? 0 : draft.ladderFromPrice}
                  disabled={draft.ladderFromSeparate}
                  onChange={(n) => updateDraft({ ladderFromPrice: n, ladderFromManual: true, ladderFromNote: undefined })}
                  step={10000}
                  placeholder="금액 입력"
                />
                <label className="mt-2 flex items-center gap-2 text-sm font-semibold text-[#25282D]">
                  <input
                    type="checkbox"
                    className="w-5 h-5"
                    checked={draft.ladderFromSeparate}
                    onChange={(e) => {
                      tap("soft");
                      const sep = e.target.checked;
                      // 별도는 금액을 지우지 않고 합계에서만 뺍니다(포함으로 되돌리면 그 금액이 다시 반영)
                      updateDraft({ ladderFromSeparate: sep });
                    }}
                  />
                  출발지 별도
                </label>
                {draft.ladderFromSeparate && (
                  <p className="mt-1 text-sm font-bold text-[#E8590C]">{LADDER_SEPARATE_TEXT}</p>
                )}
                {draft.ladderFromNote && !draft.ladderFromManual && (
                  <p className="mt-1 text-sm font-bold text-[#B4232A]" data-ladder-note="from">{draft.ladderFromNote}</p>
                )}
                {draft.ladderFromManual ? (
                  <button type="button" className="mt-1 text-sm font-bold text-[#3578C8] underline" onClick={() => updateDraft({ ladderFromManual: false, truck1t: draft.truck1t })}>
                    층수·차량 기준 자동 금액으로 되돌리기
                  </button>
                ) : !draft.ladderFromNote && (
                  <p className="mt-1 text-xs font-semibold text-[#6B7280]">출발지 층수와 5톤·1톤 대수로 자동 계산된 금액입니다.</p>
                )}
              </Field>
            )}
            {draft.ladderTo && (
              <Field label="도착지 금액">
                <MoneyInput
                  value={draft.ladderToSeparate ? 0 : draft.ladderToPrice}
                  disabled={draft.ladderToSeparate}
                  onChange={(n) => updateDraft({ ladderToPrice: n, ladderToManual: true, ladderToNote: undefined })}
                  step={10000}
                  placeholder="금액 입력"
                />
                <label className="mt-2 flex items-center gap-2 text-sm font-semibold text-[#25282D]">
                  <input
                    type="checkbox"
                    className="w-5 h-5"
                    checked={draft.ladderToSeparate}
                    onChange={(e) => {
                      tap("soft");
                      const sep = e.target.checked;
                      // 별도는 금액을 지우지 않고 합계에서만 뺍니다(포함으로 되돌리면 그 금액이 다시 반영)
                      updateDraft({ ladderToSeparate: sep });
                    }}
                  />
                  도착지 별도
                </label>
                {draft.ladderToSeparate && (
                  <p className="mt-1 text-sm font-bold text-[#E8590C]">{LADDER_SEPARATE_TEXT}</p>
                )}
                {draft.ladderToNote && !draft.ladderToManual && (
                  <p className="mt-1 text-sm font-bold text-[#B4232A]" data-ladder-note="to">{draft.ladderToNote}</p>
                )}
                {draft.ladderToManual ? (
                  <button type="button" className="mt-1 text-sm font-bold text-[#3578C8] underline" onClick={() => updateDraft({ ladderToManual: false, truck1t: draft.truck1t })}>
                    층수·차량 기준 자동 금액으로 되돌리기
                  </button>
                ) : !draft.ladderToNote && (
                  <p className="mt-1 text-xs font-semibold text-[#6B7280]">도착지 층수와 5톤·1톤 대수로 자동 계산된 금액입니다.</p>
                )}
              </Field>
            )}
            <div className="flex justify-between text-sm font-bold">
              <span className="text-[#6B7280]">사다리차 합계</span>
              <span className="text-[#25282D]">
                {won(ladderIncludedAmount(draft, "from") + ladderIncludedAmount(draft, "to") + extraLadderIncluded(draft))}
              </span>
            </div>
          </div>
        </Card>
        {/* 사다리차와 작업 인원 사이 간격 넓히기 */}
        {draft.houseLinked && draft.extraOrigin?.address && <div className="text-sm font-bold text-muted-foreground">{houseLabel(draft.extraOrigin.id)} · {draft.extraOrigin.address} · {draft.extraOrigin.floor ?? '미입력'}층 · {draft.extraOrigin.ladder ? draft.extraOrigin.ladderSeparate ? LADDER_SEPARATE_TEXT : draft.extraOrigin.ladderNote || `사다리차 ${won(draft.extraOrigin.ladderPrice || 0)}` : draft.extraOrigin.env || '방문 확인'}</div>}
        <div aria-hidden className="h-6" />
        <Field label="작업 인원">
          <Card selected={draft.workers > 0} className="jp-quantity-card" data-quantity-selected={draft.workers > 0}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Art3D src={CHAR_IMG.male} alt="남자 작업자" size={56} />
                <div>
                  <div className="text-[17px] font-black text-[#25282D]">남자 작업자</div>
                  <div className="text-[14px] font-bold text-[#6B7280]">0~10명</div>
                </div>
              </div>
              <Counter
                value={draft.workers}
                onChange={(n) => updateDraft({ workers: n })}
                min={0}
                max={10}
              />
            </div>
          </Card>
          <div className="h-2" />
          <Card selected={draft.kitchenStaff > 0} className="jp-quantity-card" data-quantity-selected={draft.kitchenStaff > 0}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Art3D src={CHAR_IMG.female} alt="주방 이모" size={56} />
                <div>
                  <div className="text-[17px] font-black text-[#25282D]">주방 이모</div>
                  <div className="text-[14px] font-bold text-[#6B7280]">0~5명</div>
                </div>
              </div>
              <Counter
                value={draft.kitchenStaff}
                onChange={(n) => updateDraft({ kitchenStaff: n })}
                min={0}
                max={5}
              />
            </div>
          </Card>
        </Field>
      </div>
      <BottomButtonBar>
         <PrimaryButton onClick={goNext}>다음: 옵션·보관료</PrimaryButton>
      </BottomButtonBar>
    </MobileShell>
  );
}

// ============ Step 4: Items (저장된 내부 키 step6 유지) ============
/** 평수별 집 구조(구획) */
export const SIZE_TABS: { key: string; rooms: string[] }[] = [
  { key: "5~10평", rooms: ["안방", "부엌", "베란다"] },
  { key: "10~20평", rooms: ["안방", "거실", "부엌", "베란다"] },
  { key: "20~30평", rooms: ["안방", "작은방", "거실", "부엌", "베란다"] },
  { key: "30~40평", rooms: ["안방", "작은방", "입구방", "거실", "부엌", "베란다"] },
  { key: "40~50평", rooms: ["안방", "작은방1", "작은방2", "입구방", "거실", "부엌", "베란다"] },
  { key: "50~60평", rooms: ["안방", "작은방1", "작은방2", "서재방", "입구방", "거실", "부엌", "베란다"] },
  { key: "60~70평", rooms: ["안방", "작은방1", "작은방2", "작은방3", "서재방", "입구방", "거실", "부엌", "베란다"] },
];

/** 평수를 못 찾았을 때 쓰는 기본 구간 */
const DEFAULT_SIZE_TAB = SIZE_TABS.find((t) => t.key === "30~40평") ?? SIZE_TABS[0];

export const ROOM_TINT: Record<string, string> = {
  안방: "from-[#5B93D6] to-[#3578C8]",
  작은방: "from-[#5FD08A] to-[#2F9E44]",
  입구방: "from-[#A78BFA] to-[#7C3AED]",
  거실: "from-[#F472B6] to-[#DB2777]",
  부엌: "from-[#FBBF24] to-[#D97706]",
  베란다: "from-[#38BDF8] to-[#0284C7]",
  옷방: "from-[#60A5FA] to-[#2563EB]",
  서재: "from-[#94A3B8] to-[#6B7280]",
  서재방: "from-[#94A3B8] to-[#6B7280]",
};

/** 번호 마지막 4자리 (발송 결과에 가려서 보여 줍니다) */
function digitsTail(phone: string): string {
  const n = (phone || "").replace(/[^0-9]/g, "");
  return n.slice(-4) || "----";
}

/**
 * 아이콘 고르기 후보.
 * 이름으로 추천한 아이콘을 맨 앞에 두고, 그 뒤로 자주 쓰는 아이콘을 붙입니다.
 */
/** 품목 한 개의 만들기 진행 상태 */
type IconJobState = "queued" | "generating" | "saving" | "done" | "skipped" | "failed";
interface IconJob {
  name: string;
  state: IconJobState;
  error?: string;
}
/** 진행 상태를 사장님 말로 보여 줍니다 */
const ICON_JOB_TEXT: Record<IconJobState, string> = {
  queued: "대기",
  generating: "만드는 중",
  saving: "저장 중",
  done: "저장 완료",
  skipped: "기존 품목 사용",
  failed: "실패",
};

function iconChoices(name: string): string[] {
  const first = name.trim() ? icon3dFor(undefined, name) : DEFAULT_ICON3D;
  const rest = Object.values(ICON3D);
  return [...new Set([first, DEFAULT_ICON3D, ...rest])].slice(0, 60);
}

export function Step6() {
  const {
    draft,
    updateDraft,
    patchDraft,
    setScreen,
    setCurrentRoom,
    estimates,
    catalogHidden,
    hideCatalogItem,
    companyItems,
    refreshCompanyItems,
    customerFlow,
    aiScanEnabled,
  } = useApp();
  const useScan = !customerFlow && aiScanEnabled;
  const [size, setSize] = useState<string>(() => {
    if (draft.sizeTab) return draft.sizeTab;
    const n = draft.rooms.length;
    const hit = SIZE_TABS.find((t) => t.rooms.length === n);
    return hit ? hit.key : "30~40평";
  });
  const [openRoom, setOpenRoom] = useState<string | null>(null);
  const [tab, setTab] = useState<string>(CATS5[0]);
  const [q, setQ] = useState("");
  /** 타이핑이 멈춘 뒤 검색합니다 (글자마다 목록을 다시 그리지 않아 빠릅니다) */
  const [qd, setQd] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setQd(q), 200);
    return () => clearTimeout(timer);
  }, [q]);
  const [pickedCollapsed, setPickedCollapsed] = useState(false);
  const [listMode, setListMode] = useState<Exclude<ItemListMode, "category"> | null>(null);
  const [listTab, setListTab] = useState<string>(CATS5[0]);
  const [listQuery, setListQuery] = useState("");
  const [manualOpen, setManualOpen] = useState(false);
  const [newItemId, setNewItemId] = useState<string | null>(null);
  const draftRef = useRef(draft);
  draftRef.current = draft;
  const itemWriteLock = useRef(false);
  const [itemWriteBusy, setItemWriteBusy] = useState(false);
  const openList = (mode: Exclude<ItemListMode, "category">, category = tab) => {
    setListTab(category);
    setListQuery(q);
    setListMode(mode);
  };
  /**
   * 화면은 즉시 바꾸고 저장은 순서대로 이어서 처리합니다.
   * - 입력을 잠그지 않습니다: 저장 중에 누른 +·−도 바로 반영되고, 마지막 상태가 이어서 저장됩니다.
   * - 서버 응답으로 화면 수량을 덮어쓰지 않으므로 늦은 응답이 최신 수량을 되돌리지 않습니다.
   * - 저장에 실패하면 마지막으로 저장에 성공한 상태로만 되돌립니다.
   */
  const savedDraftRef = useRef<Estimate>(draft);
  const itemDirtyRef = useRef(false);
  const itemTouchedKeys = useRef(new Set<keyof Estimate>());
  const itemSaveLoop = useRef<Promise<boolean> | null>(null);
  const runItemSaves = async (): Promise<boolean> => {
    setItemWriteBusy(true);
    itemWriteLock.current = true;
    let ok = true;
    try {
      while (itemDirtyRef.current) {
        itemDirtyRef.current = false;
        const snapshot = draftRef.current;
        try {
          if (customerFlow) await customerFlow.persist(snapshot);
          else {
            const result = await saveEstimateDraft({ data: { estimateId: snapshot.id, payload: JSON.stringify(snapshot), revision: nextRevision() } });
            if (!result.ok || result.stale) throw new Error(result.error || "저장 내용이 변경되었습니다. 다시 확인해 주세요.");
          }
          savedDraftRef.current = snapshot;
        } catch (cause) {
          ok = false;
          itemDirtyRef.current = false;
          const base = savedDraftRef.current;
          const rollback = Object.fromEntries([...itemTouchedKeys.current].map((key) => [key, base[key]])) as Partial<Estimate>;
          draftRef.current = { ...draftRef.current, ...rollback };
          updateDraft(rollback);
          toast.error(cause instanceof Error ? cause.message : "저장하지 못했습니다. 이전 상태로 되돌렸습니다.");
          break;
        }
      }
    } finally {
      itemTouchedKeys.current.clear();
      itemSaveLoop.current = null;
      itemWriteLock.current = false;
      setItemWriteBusy(false);
    }
    return ok;
  };
  const persistItemPatch = (make: (current: Estimate) => Partial<Estimate>): Promise<boolean> => {
    const before = draftRef.current;
    if (!itemSaveLoop.current) savedDraftRef.current = before;
    const patch = make(before);
    for (const key of Object.keys(patch) as Array<keyof Estimate>) itemTouchedKeys.current.add(key);
    draftRef.current = { ...before, ...patch };
    updateDraft(patch);
    itemDirtyRef.current = true;
    if (!itemSaveLoop.current) itemSaveLoop.current = runItemSaves();
    return itemSaveLoop.current;
  };
  useEffect(() => {
    if (!openRoom) return;
    const token = `room-${Date.now()}`;
    window.history.pushState({ ...window.history.state, jpRoomPicker: token }, "");
    const onPop = (event: PopStateEvent) => {
      if (window.history.state?.jpRoomPicker !== token) {
        event.stopImmediatePropagation();
        setOpenRoom(null);
      }
    };
    window.addEventListener("popstate", onPop, true);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector("[data-item-layer]")) setOpenRoom(null);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("popstate", onPop, true);
      if (window.history.state?.jpRoomPicker === token) window.history.back();
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [openRoom]);
  /** 수량을 0으로 줄일 때 뜨는 삭제 확인창 */
  const [confirmRemove, setConfirmRemove] = useState<{
    id: string;
    name: string;
    room?: string;
  } | null>(null);
  /** 품목을 다른 공간으로 옮기는 창 */
  const [moveItem, setMoveItem] = useState<{
    id: string;
    name: string;
    qty: number;
    room?: string;
  } | null>(null);

  /**
   * 공간별 담은 품목 접기·펼치기.
   * 접어도 담은 품목·수량은 그대로 남고, 화면을 나갔다 와도 상태가 유지됩니다.
   */
  const [openRooms, setOpenRooms] = useState<string[] | null>(null);
  useEffect(() => {
    if (customerFlow) { setOpenRooms([]); return; }
    let saved: string[] | null = null;
    try {
      const raw = localStorage.getItem(ROOM_OPEN_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      if (Array.isArray(parsed)) saved = parsed.filter((x): x is string => typeof x === "string");
    } catch {
      /* 저장값을 읽지 못하면 품목이 있는 공간을 펼칩니다 */
    }
    setOpenRooms(
      saved ??
        draft.rooms.filter((r) => Object.keys(r.items).length > 0).map((r) => r.name),
    );
    // 처음 들어올 때 한 번만 정합니다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** 특정 공간의 품목 수량을 바꿉니다 (다른 공간·품목은 건드리지 않습니다) */
  const setQtyInRoom = (roomName: string, itemId: string, qty: number) => {
    tap("soft");
    void persistItemPatch((current) => ({ rooms: withRoomQuantity(current.rooms, roomName, itemId, qty) }));
  };

  /** +·− 한 번: 화면에 보이는 값이 아니라 가장 최신 수량에서 1개씩 더하고 뺍니다 (0 미만 금지) */
  const stepQtyInRoom = (roomName: string, itemId: string, delta: 1 | -1) => {
    tap("soft");
    void persistItemPatch((current) => ({ rooms: withRoomQuantityStep(current.rooms, roomName, itemId, delta) }));
  };

  /** 수량 1에서 더 줄이면 바로 지우지 않고 삭제 확인창을 띄웁니다 */
  const decQtyInRoom = (roomName: string, itemId: string, itemName: string, qty: number) => {
    if (qty <= 1) {
      tap("soft");
      setConfirmRemove({ id: itemId, name: itemName, room: roomName });
      return;
    }
    setQtyInRoom(roomName, itemId, qty - 1);
  };


  /** 사장님이 설정에서 고친 평수별 기본품목 (없으면 기본값) */
  const [ownerPresets, setOwnerPresets] = useState<SizePresets>({});
  useEffect(() => {
    if (customerFlow) return;
    let alive = true;
    getSizePresets()
      .then((r) => {
        if (alive && r.ok) setOwnerPresets(r.presets);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const presetRooms: PresetRoom[] = useMemo(
    () => ownerPresets[size] ?? DEFAULT_SIZE_PRESETS[size] ?? [],
    [ownerPresets, size],
  );

  const tabRooms = (SIZE_TABS.find((t) => t.key === size) || DEFAULT_SIZE_TAB).rooms;
  /** 화면에 보여 줄 공간 — 평수 구획 + 기본품목에 있는 공간 */
  const sizeRooms = useMemo(
    () => [...new Set([...tabRooms, ...presetRooms.map((r) => r.room)])],
    [tabRooms, presetRooms],
  );
  /** 사장님이 방을 직접 관리한 견적은 저장된 방 순서(고유 ID)를 그대로 보여 줍니다 */
  const roomsManaged = !customerFlow && !!draft.roomsCustomized;
  const displayNames = useMemo(
    () => (roomsManaged ? draft.rooms.filter((r) => !draft.houseLinked || roomHouse(r) === activeHouseOf(draft)).map((r) => r.name) : sizeRooms),
    [roomsManaged, draft.rooms, sizeRooms, draft.houseLinked, draft.activeHouse],
  );
  const manageRooms = (make: (rooms: Room[]) => Room[]) =>
    persistItemPatch((current) => {
      const base = current.roomsCustomized ? current.rooms : materializeRooms(current.rooms, sizeRooms);
      const known = new Set(base.map((r) => r.id));
      const made = make(base);
      // 두 집 견적에서 새로 만든 방은 지금 작성 중인 집에만 속합니다.
      return { rooms: current.houseLinked ? made.map((r) => (known.has(r.id) ? r : { ...r, originId: activeHouseOf(current) })) : made, roomsCustomized: true };
    });
  const [roomDialog, setRoomDialog] = useState<{ mode: "add" } | { mode: "rename"; id: string; name: string } | null>(null);
  const [roomDelete, setRoomDelete] = useState<{ id: string; name: string } | null>(null);
  const roomCardDrag = useRoomDrag(!customerFlow, (id, toIndex) => {
    const base = draftRef.current.roomsCustomized ? draftRef.current.rooms : materializeRooms(draftRef.current.rooms, sizeRooms);
    if (moveRoom(base, id, toIndex) === base) return;
    void manageRooms((rooms) => moveRoom(rooms, id, toIndex)).then((ok) => { if (ok) toast.success("방 순서를 저장했습니다"); });
  });
  const submitRoomName = async (name: string): Promise<boolean> => {
    if (!roomDialog) return false;
    if (roomDialog.mode === "add") {
      const ok = await manageRooms((rooms) => addRoom(rooms, name));
      if (ok) toast.success("방을 추가했습니다");
      return ok;
    }
    const { id, name: oldName } = roomDialog;
    const ok = await manageRooms((rooms) => renameRoom(rooms, id, name));
    if (ok) {
      toast.success("방 이름을 바꿨습니다");
      const newName = draftRef.current.rooms.find((r) => r.id === id)?.name;
      if (newName && newName !== oldName) {
        // 이 방의 촬영 사진도 새 이름으로 이어 줍니다(이 견적만)
        void import("@/integrations/supabase/client").then(({ supabase }) =>
          supabase.from("room_scans").update({ room: newName }).eq("estimate_id", draftRef.current.id).eq("room", oldName));
      }
    }
    return ok;
  };

  const selectedCustomItems = useMemo(() => {
    const selected = new Set(draft.rooms.flatMap((r) => Object.keys(r.items)));
    return (draft.customItems || []).filter((item) => selected.has(item.id));
  }, [draft.customItems, draft.rooms]);
  const persistentCustomItems = useMemo(
    () => mergeItemCatalog(companyItems, selectedCustomItems),
    [companyItems, selectedCustomItems],
  );

  const [nameOverrides, setNameOverrides] = useState<Record<string, string>>({});
  /** 사장님이 직접 옮긴 품목 배치(분류·묶음·순서) — 자동 분류보다 우선, 새로고침 후에도 유지 */
  const [itemLayout, setItemLayout] = useState<ItemLayout>({});
  const itemMoveLock = useRef(false);
  useEffect(() => {
    if (customerFlow) return;
    let alive = true;
    getItemLayout()
      .then((r) => {
        if (!alive || !r.ok) return;
        setItemLayout(r.layout as ItemLayout);
        // 서버에 저장된 '지운 품목'은 업데이트·재설치·다른 기기에서도 계속 숨깁니다
        for (const [id, e] of Object.entries(r.layout)) if (e.hidden) hideCatalogItem(id);
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [customerFlow]);

  /**
   * 드래그·분류 이동 저장 — 먼저 화면에 반영하고, 서버 저장에 실패하면 이전 배치로 되돌립니다.
   * 공간(방) 선택은 건드리지 않고 품목의 분류·묶음·순서만 바꿉니다.
   */
  const persistItemMove = async (patch: ItemLayout, movedId: string, label: string, opts?: { silent?: boolean }) => {
    if (itemMoveLock.current || !Object.keys(patch).length) return false;
    itemMoveLock.current = true;
    const prev = itemLayout;
    setItemLayout((cur) => {
      const next = { ...cur };
      for (const [id, entry] of Object.entries(patch)) next[id] = { ...next[id], ...entry };
      return next;
    });
    const r = await saveItemLayout({ data: { patch } }).catch(() => ({ ok: false as const, error: "네트워크 연결을 확인해 주세요" }));
    itemMoveLock.current = false;
    if (!r.ok) {
      setItemLayout(prev);
      toast.error(r.error || "자리 이동을 저장하지 못했습니다. 이전 위치로 되돌렸습니다.");
      return false;
    }
    // 직접 추가한 품목은 서버 품목 기록의 분류도 함께 맞춥니다
    const entry = patch[movedId];
    if (movedId.startsWith("ci_") && entry?.cat5) {
      const nm = catalog.find((c) => c.id === movedId)?.name || itemNameById(movedId) || label;
      void updateItemIcon({
        data: { itemId: movedId, name: nm, cat: entry.cat5 === "운동·레저용품" ? "운동·레저" : entry.cat5, subgroup: entry.group },
      }).then(() => refreshCompanyItems()).catch(() => {});
    }
    if (!opts?.silent) toast.success(`「${label}」의 자리를 옮겼습니다`);
    return true;
  };

  /** 드래그로 놓은 자리를 저장할 배치 조각으로 바꿉니다 */
  const handleItemDrop = (itemId: string, target: DropTarget, cat5: string) => {
    const patch = buildAnchoredMovePatch(itemId, { cat5, group: target.group, beforeId: target.beforeId }, items, itemLayout);
    if (!Object.keys(patch).length) return;
    const nm = catalog.find((c) => c.id === itemId)?.name || itemNameById(itemId) || "품목";
    void persistItemMove(patch, itemId, nm);
  };

  /** 공간 선택 화면의 카드 드래그 — 카드를 길게 눌러 같은 탭 안에서 자리를 바꿉니다 */
  const roomListRef = useRef<HTMLDivElement>(null);
  const roomDrag = useItemDrag({
    containerRef: roomListRef,
    enabled: !customerFlow && !qd.trim() && !itemWriteBusy,
    onDrop: (id, t) => handleItemDrop(id, t, tab),
  });
  const [renameItem, setRenameItem] = useState<{ id: string; name: string } | null>(null);
  const [renameSaving, setRenameSaving] = useState(false);
  const submitRename = async () => {
    if (!renameItem || renameSaving) return;
    const name = cleanRenamedItem(renameItem.name);
    if (!name) { toast.error("품목 이름을 입력해 주세요"); return; }
    if (name.length > ITEM_NAME_MAX) { toast.error(`품목 이름은 ${ITEM_NAME_MAX}자 이내로 입력해 주세요`); return; }
    if (!/[가-힣]/.test(name)) { toast.error("한글이 포함된 이름을 입력해 주세요"); return; }
    setRenameSaving(true);
    try {
      const r = await saveItemNameOverride({ data: { itemId: renameItem.id, name } });
      if (!r.ok) { toast.error(r.error || "이름을 저장하지 못했습니다"); return; }
      setNameOverrides((m) => ({ ...m, [renameItem.id]: name }));
      // 현재 작성 중인 견적에도 즉시 반영합니다(이미 보낸 견적 기록은 건드리지 않음).
      updateDraft({ itemNames: { ...(draft.itemNames || {}), [renameItem.id]: name } });
      toast.success("품목 이름을 저장했습니다");
      setRenameItem(null);
    } catch {
      toast.error("이름을 저장하지 못했습니다");
    } finally {
      setRenameSaving(false);
    }
  };
  // 기본 품목과 현재 업체의 영구 생성 품목을 안정적인 ID로 병합합니다.
  const catalog = useMemo(
    () =>
      customerFlow ? [
        // 짐픽 원본 품목(같은 ID·이름·그림)을 가구·가전·주방만 그대로 사용합니다.
        ...BROWSE_ITEMS.filter((i) => ["가구", "가전", "주방"].includes(i.cat5) && !(customerFlow.hidden || []).includes(i.id)),
        ...customerFlow.catalog.filter((c) => !BROWSE_ITEMS.some((b) => b.id === c.id)),
      ] : [
        ...BROWSE_ITEMS,
        ...persistentCustomItems.map((c) => ({
          id: c.id,
          name: c.name,
          cat: c.cat,
          cat5: c.cat === "운동·레저" ? "운동·레저용품" : cat5For(c.cat, c.cat),
          sub: c.subgroup || itemSubgroup(c.name, c.cat),
          group: c.subgroup,
          emoji: "📦",
          extra: c.extra,
          baseName: undefined as string | undefined,
        })),
      ].filter(
        (i) => !(draft.hiddenItems || []).includes(i.id) && !(catalogHidden || []).includes(i.id),
      ).map((i) => {
        // 사장님이 수정한 이름만 바꾸고 ID·분류·규격(원래 이름 기준)은 그대로 둡니다.
        const renamed = customerFlow ? undefined : nameOverrides[i.id] || draft.itemNames?.[i.id];
        return renamed && renamed !== i.name ? { ...i, name: renamed, baseName: i.name } : i;
      }),
    [persistentCustomItems, draft.hiddenItems, catalogHidden, customerFlow, nameOverrides, draft.itemNames],
  );

  // 계정별 수정 이름을 불러오고, 작성 중인 견적의 선택 품목에 이름을 함께 저장합니다.
  useEffect(() => {
    if (customerFlow) return;
    let alive = true;
    getItemNameOverrides().then((r) => { if (alive && r.ok) setNameOverrides(r.names); }).catch(() => {});
    return () => { alive = false; };
  }, [customerFlow]);
  useEffect(() => {
    if (customerFlow || draft.status !== "작성중") return;
    const selected = new Set(draft.rooms.flatMap((r) => Object.keys(r.items).filter((id) => (r.items[id] || 0) > 0)));
    const next = { ...(draft.itemNames || {}) };
    let changed = false;
    for (const id of selected) if (nameOverrides[id] && next[id] !== nameOverrides[id]) { next[id] = nameOverrides[id]; changed = true; }
    if (changed) updateDraft({ itemNames: next });
  }, [customerFlow, draft.status, draft.rooms, draft.itemNames, nameOverrides]);

  /** 품목이 하나도 없는 카테고리 탭은 감춥니다 (박스 품목 제거 후 빈 탭 방지) */
  const visibleCats = useMemo(
    () => customerFlow ? ["가구", "가전", "주방"] : CATS5.filter((c) => catalog.some((i) => effectiveCat5(i, itemLayout) === c)),
    [catalog, itemLayout],
  );

  /** 화면을 좌우로 드래그하면 앞·뒤 단계로 넘어갑니다 */
  const swipe = useSwipeNav(
    () => setScreen(beforeItemSelection(useScan)),
    () => setScreen("step4"),
  );
  /** 품목 목록에서 좌우로 드래그하면 분류 탭이 넘어갑니다 */
  const tabSwipe = useSwipeNav(
    () => {
      const i = visibleCats.indexOf(tab as (typeof visibleCats)[number]);
      if (i > 0) {
        tap("soft");
        setQ("");
        setTab(visibleCats[i - 1]);
      }
    },
    () => {
      const i = visibleCats.indexOf(tab as (typeof visibleCats)[number]);
      if (i >= 0 && i < visibleCats.length - 1) {
        tap("soft");
        setQ("");
        setTab(visibleCats[i + 1]);
      }
    },
  );

  /** 평수 변경 확인창 — stage 1: 기본 확인, stage 2: 직접 추가 품목 재확인 */
  const [sizeConfirm, setSizeConfirm] = useState<{ key: string; stage: 1 | 2 } | null>(null);
  /** 품목 목록에 없어서 담지 못한 기본품목 (품목 등록 필요) */
  const [needRegister, setNeedRegister] = useState<{ room: string; name: string; qty: number }[]>(
    [],
  );

  /** 지금 담긴 품목 개수 (평수 변경 확인창을 띄울지 판단합니다) */
  const pickedCount = draft.rooms.reduce((a, r) => a + roomSummary(r.items).count, 0);


  /**
   * 평수별 기본품목을 실제 품목 데이터에 넣습니다.
   * merge   기존 품목·수량은 그대로 두고 빠진 품목만 추가 (중복 생성 없음)
   * replace 기본품목 구성으로 새로 채움
   */
  const applyPreset = (key: string, mode: "merge" | "replace") => {
    const rows = ownerPresets[key] ?? DEFAULT_SIZE_PRESETS[key] ?? [];
    const resolved = resolvePreset(rows, catalog);
    const baseRooms = (SIZE_TABS.find((t) => t.key === key) || DEFAULT_SIZE_TAB).rooms;
    const names = [...new Set([...baseRooms, ...resolved.rooms.map((r) => r.room)])];

    const rooms = draft.rooms.map((r) => ({ ...r, items: { ...r.items } }));
    for (const n of names) {
      if (!rooms.some((r) => r.name === n))
        rooms.push({ id: `r_${n}`, name: n, items: {} as Record<string, number> });
    }
    if (mode === "replace") for (const r of rooms) r.items = {};
    for (const pr of resolved.rooms) {
      const t = rooms.find((r) => r.name === pr.room);
      if (!t) continue;
      for (const [id, qty] of Object.entries(pr.items)) {
        // 「현재 품목에 추가」는 이미 담긴 품목의 수량을 그대로 유지합니다
        if (mode === "merge" && t.items[id]) continue;
        t.items[id] = qty;
      }
    }

    setSize(key);
    setNeedRegister(resolved.missing);
    setSizeConfirm(null);
    updateDraft({ sizeTab: key, rooms });
    tap("success");
    toast.success(
      mode === "merge" ? `${key} 기본품목을 현재 품목에 추가했습니다` : `${key} 기본품목을 담았습니다`,
    );
  };

  /**
   * 평수 버튼 — 평수 구간·추천 기본품목·안내만 바꿉니다.
   * 이미 담은 품목·수량·방·사진·폐기 표시는 절대 지우거나 덮어쓰지 않습니다.
   */
  const pickSize = (key: string) => {
    tap("soft");
    const baseRooms = (SIZE_TABS.find((t) => t.key === key) || DEFAULT_SIZE_TAB).rooms;
    // 방을 직접 관리한 견적은 지운 방을 평수 버튼으로 되살리지 않습니다
    const missingRooms = draft.roomsCustomized ? [] : baseRooms.filter((n) => !draft.rooms.some((r) => r.name === n));
    setSize(key);
    setNeedRegister([]);
    updateDraft({
      ...areaOnlyPatch(key),
      ...(missingRooms.length
        ? {
            rooms: [
              ...draft.rooms,
              ...missingRooms.map((n) => ({ id: `r_${n}`, name: n, items: {} as Record<string, number> })),
            ],
          }
        : {}),
    });
    toast.success(`${key}으로 변경되었습니다. 기존에 입력한 품목은 그대로 유지됩니다.`);
  };

  /** 폐기물 표시 저장 중인 품목 */
  const [disposalBusy, setDisposalBusy] = useState(false);
  /**
   * 폐기물로 표시/해제 — 이 방의 이 품목 하나만 바꿉니다.
   * 서버(업체 본인 견적 임시저장)에 먼저 저장하고, 성공했을 때만 화면을 바꿉니다.
   */
  const toggleDisposalRef = useRef<(roomName: string, itemId: string, undo?: boolean) => Promise<void>>(async () => {});
  /** 두 번 누르기 판정 — 350ms 안에 같은 카드를 다시 누르면 폐기 전환, 아니면 한 번 누르기 실행 */
  const tapTimer = useRef<{ key: string; at: number; t: ReturnType<typeof setTimeout>; single: () => void } | null>(null);
  useEffect(() => () => { if (tapTimer.current) clearTimeout(tapTimer.current.t); }, []);
  const cardTap = (roomName: string, itemId: string, single: () => void) => {
    if (itemWriteLock.current) return;
    const key = `${roomName}:${itemId}`;
    const previous = tapTimer.current;
    if (previous && isSameCardDoubleTap(previous, key, Date.now())) {
      clearTimeout(previous.t);
      tapTimer.current = null;
      void toggleDisposalRef.current(roomName, itemId);
      return;
    }
    if (previous) { clearTimeout(previous.t); tapTimer.current = null; previous.single(); }
    tapTimer.current = { key, at: Date.now(), single, t: setTimeout(() => { tapTimer.current = null; single(); }, CARD_DOUBLE_TAP_MS) };
  };
  const toggleDisposal = async (roomName: string, itemId: string, undo = false) => {
    if (itemWriteLock.current) return;
    const target = draftRef.current.rooms.find((r) => r.name === roomName);
    if (!target || !(target.items[itemId] > 0)) {
      toast.error("먼저 품목을 담은 뒤 폐기물로 바꿀 수 있습니다.");
      return;
    }
    const next = !target.disposal?.[itemId];
    setDisposalBusy(true);
    try {
      const saved = await persistItemPatch((current) => ({ rooms: withRoomDisposal(current.rooms, roomName, itemId, next) }));
      if (!saved) return;
      tap("success");
      if (next) {
        toast.success("폐기물로 변경했습니다", {
          duration: 3000,
          action: { label: "실행 취소", onClick: () => void toggleDisposalRef.current(roomName, itemId, true) },
        });
      } else {
        toast.success(undo ? "일반 품목으로 되돌렸습니다" : "폐기물에서 제외했습니다");
      }
      setItemMenu(null);
    } catch {
      toast.error("저장하지 못했습니다. 다시 시도해 주세요");
    } finally {
      setDisposalBusy(false);
    }
  };
  toggleDisposalRef.current = toggleDisposal;

  /** 전체 선택 해제 — 담긴 품목만 비우고 고객정보·주소·차량·옵션은 그대로입니다 */
  const clearAllItems = () => {
    tap("soft");
    updateDraft({ rooms: draft.rooms.map((r) => ({ ...r, items: {} as Record<string, number> })) });
    setNeedRegister([]);
    toast.success("담은 품목을 모두 비웠습니다");
  };

  /** 품목을 다른 공간으로 옮깁니다 (수량 그대로) */
  const moveItemTo = (itemId: string, qty: number, from: string, to: string) => {
    if (from === to) {
      setMoveItem(null);
      return;
    }
    const rooms = draft.rooms.map((r) => ({ ...r, items: { ...r.items } }));
    if (!rooms.some((r) => r.name === to))
      rooms.push({ id: `r_${to}`, name: to, items: {} as Record<string, number> });
    const src = rooms.find((r) => r.name === from);
    const dst = rooms.find((r) => r.name === to);
    if (!src || !dst) {
      toast.error("옮길 공간을 찾지 못했습니다");
      return;
    }
    delete src.items[itemId];
    dst.items[itemId] = (dst.items[itemId] ?? 0) + qty;
    updateDraft({ rooms });
    setMoveItem(null);
    tap("success");
    toast.success(`${to}(으)로 옮겼습니다`);
  };

  const roomOf = (name: string) => draft.rooms.find((r) => r.name === name);
  const room = openRoom ? roomOf(openRoom) : undefined;

  /**
   * 수량을 정합니다.
   * 담을 공간을 아직 고르지 않았으면 품목 이름에 어울리는 공간으로 자동 배정합니다.
   */
  const setQty = (itemId: string, qty: number, itemName?: string) => {
    if (room) {
      setQtyInRoom(room.name, itemId, qty);
      return;
    }
    let rooms = draft.rooms;
    let target: Room | undefined = room;
    if (!target) {
      if (qty <= 0) return;
      const name =
        itemName || catalog.find((c) => c.id === itemId)?.name || itemNameById(itemId) || "";
      const pick = suggestRoomName(name, displayNames) || displayNames[0];
      if (!pick) return;
      if (!rooms.some((r) => r.name === pick))
        rooms = [...rooms, { id: `r_${pick}`, name: pick, items: {} as Record<string, number> }];
      target = rooms.find((r) => r.name === pick);
      if (!target) return;
      setOpenRoom(pick);
      setCurrentRoom(target.id);
      toast.success(`「${name || "품목"}」을(를) ${pick}에 담았습니다`);
    }
    const tid = target.id;
    const items = { ...target.items };
    if (qty <= 0) delete items[itemId];
    else items[itemId] = qty;
    // 담을 때(수량>0) 최근 선택 목록 맨 앞에 기록합니다(최신순, 중복 제거, 최대 12개).
    const recent =
      qty > 0
        ? [itemId, ...(draft.recentItems || []).filter((x) => x !== itemId)].slice(0, 12)
        : draft.recentItems;
    updateDraft({
      rooms: rooms.map((r) => (r.id === tid ? { ...r, items } : r)),
      ...(recent ? { recentItems: recent } : {}),
    });
  };

  /**
   * 수량을 줄일 때 0이 되려 하면 바로 지우지 않고 확인창을 띄웁니다.
   * (실수로 한 번 더 눌러 사라지는 일을 막습니다)
   */
  const decQty = (itemId: string, itemName: string, qty: number) => {
    tap("soft");
    if (qty <= 1) {
      setConfirmRemove({ id: itemId, name: itemName });
      return;
    }
    setQty(itemId, qty - 1);
  };

  /** 품목 만들기·고치기 창 — null 이면 닫힘, id 가 있으면 고치는 중 */
  const [itemForm, setItemForm] = useState<{
    id?: string;
    name: string;
    cat: string;
    qty: number;
    icon: string;
  } | null>(null);
  /** 직접 추가한 품목의 작은 메뉴 */
  const [itemMenu, setItemMenu] = useState<string | null>(null);
  /** 전체 목록에서 삭제 확인 */
  const [confirmCatalogDel, setConfirmCatalogDel] = useState<string | null>(null);

  /** ─── 3D 품목 생성 (검색 결과에 없는 품목의 3D 아이콘 만들기) ───────── */
  /** 만들기 확인 화면 (null 이면 닫힘) */
  const [iconGen, setIconGen] = useState<{
    name: string;
    /** 품목 종류 (= 품목 그룹). 부피는 종류에 따라 자동으로 정해집니다 */
    kind: string;
    /** 담을 공간 — 지금 열어 둔 공간이 기본값입니다 */
    room: string;
    /** 현장에서 찍은 사진 (없어도 됩니다) */
    photo?: string;
    /** 같은 이름이 있어도 새로 만듭니다 (이미지 다시 만들기) */
    force?: boolean;
  } | null>(null);
  /** 품목 그룹(자리) 이동 창 */
  const [groupMove, setGroupMove] = useState<{ id: string; name: string; cat5: string; group: string } | null>(null);
  /** 비슷한 이름의 기존 품목이 있을 때 물어봅니다 */
  const [iconSimilar, setIconSimilar] = useState<{ id: string; name: string } | null>(null);
  const [iconBusy, setIconBusy] = useState(false);
  const [iconError, setIconError] = useState<string | null>(null);
  /** 같은 업체가 전에 만들어 둔 아이콘 (있으면 다시 만들지 않습니다) */
  const [savedIcon, setSavedIcon] = useState<IconResult | null>(null);
  /** 여러 품목을 한 번에 만들 때 품목별 진행 상태 */
  const [iconJobs, setIconJobs] = useState<IconJob[]>([]);


  const openIconGen = () => {
    const name = cleanItemName(q);
    tap("soft");
    setIconJobs([]);
    if (!room?.name) {
      toast.error("품목을 담을 공간을 먼저 선택해 주세요.");
      return;
    }
    setIconError(null);
    setIconSimilar(null);
    setIconGen({ name, kind: name ? guessKind(name) : "기타", room: room.name });
  };


  /**
   * 만들어진(또는 저장돼 있던) 아이콘을 품목으로 담습니다.
   * 품목 등록 → 고른 공간에 수량 반영까지 모두 성공해야 null(성공)을 돌려줍니다.
   * 담긴 품목은 같은 종류(침대·서랍장·TV 등) 옆으로 자동 정렬돼 보입니다.
   */
  const applyGeneratedIcon = (
    res: IconResult,
    roomName: string,
    opts?: { qty?: number; extra?: number; keepOpen?: boolean },
  ): string | null => {
    if (!res.itemId || !res.iconUrl) return "아이콘 주소를 받지 못했습니다.";
    if (!roomName) return "담을 공간을 고르지 못했습니다. 공간을 다시 선택해 주세요.";
    const itemId = res.itemId;
    const iconUrl = res.iconUrl;
    const name = cleanItemName(res.name || "") || "이름 수정 필요";
    const cat = res.cat || guessCategory(name);
    const addQty = Math.max(0, Math.min(99, opts?.qty ?? 1));
    const extra = Math.max(0, opts?.extra ?? 0);

    registerCustomIcons([{ id: itemId, icon: iconUrl }]);

    // 항상 「가장 최신 견적」에 합칩니다 —
    // 품목을 여러 개 잇달아 만들어도 앞서 만든 품목·수량이 지워지지 않습니다.
    patchDraft((d) => {
      let rooms = d.rooms;
      if (!rooms.some((r) => r.name === roomName))
        rooms = [
          ...rooms,
          { id: `r_${roomName}`, name: roomName, items: {} as Record<string, number> },
        ];
      const list = d.customItems || [];
      const entry = {
        id: itemId,
        name,
        cat,
        subgroup: res.subgroup,
        size: res.size,
        extra,
        icon: iconUrl,
        active: true,
      };
      const nextCustom = list.some((c) => c.id === itemId)
        ? list.map((c) => (c.id === itemId ? { ...c, ...entry } : c))
        : [...list, entry];
      const nextRooms =
        addQty <= 0
          ? rooms
          : rooms.map((r) =>
              r.name === roomName
                ? { ...r, items: { ...r.items, [itemId]: (r.items[itemId] ?? 0) + addQty } }
                : r,
            );
      return {
        customItems: nextCustom,
        hiddenItems: (d.hiddenItems || []).filter((x) => x !== itemId),
        rooms: nextRooms,
        recentItems: [itemId, ...(d.recentItems || []).filter((x) => x !== itemId)].slice(0, 12),
      };
    });

    // 품목 목록에서 바로 보이도록 해당 분류 탭을 열고, 담긴 공간을 펼쳐 둡니다
    setTab(cat5For(cat));
    setOpenRooms((prev) => {
      const cur = prev ?? [];
      if (cur.includes(roomName)) return cur;
      const next = [...cur, roomName];
      try {
        localStorage.setItem(ROOM_OPEN_KEY, JSON.stringify(next));
      } catch {
        /* 저장 공간이 없어도 화면 표시는 그대로입니다 */
      }
      return next;
    });
    setSavedIcon(null);
    setIconSimilar(null);
    if (!opts?.keepOpen) {
      setIconGen(null);
      setQ("");
    }
    tap("success");
    return null;
  };

  /** 기존 품목을 「추가할 공간」으로 고른 공간에 1개 더 담습니다 (중복 생성 대신) */
  const useExistingItem = (
    id: string,
    name: string,
    opts?: { keepOpen?: boolean; silent?: boolean },
  ) => {
    const roomName = iconGen?.room || room?.name || "";
    if (!roomName) {
      setQty(id, 1, name);
    } else {
      // 고른 공간이 목록에 없으면 먼저 만들고, 그 공간의 수량만 1개 올립니다
      patchDraft((d) => {
        let rooms = d.rooms;
        if (!rooms.some((r) => r.name === roomName))
          rooms = [
            ...rooms,
            { id: `r_${roomName}`, name: roomName, items: {} as Record<string, number> },
          ];
        return {
          rooms: rooms.map((r) =>
            r.name === roomName ? { ...r, items: { ...r.items, [id]: (r.items[id] ?? 0) + 1 } } : r,
          ),
          recentItems: [id, ...(d.recentItems || []).filter((x) => x !== id)].slice(0, 12),
        };
      });
      setOpenRooms((prev) => {
        const cur = prev ?? [];
        if (cur.includes(roomName)) return cur;
        const next = [...cur, roomName];
        try {
          localStorage.setItem(ROOM_OPEN_KEY, JSON.stringify(next));
        } catch {
          /* 저장 공간이 없어도 화면 표시는 그대로입니다 */
        }
        return next;
      });
      if (!opts?.silent) toast.success(`「${name}」을(를) ${roomName}에 담았습니다`);
    }
    setIconSimilar(null);
    if (!opts?.keepOpen) {
      setIconGen(null);
      setQ("");
    }
  };


  /**
   * 「목록에 없는 품목 추가」 — 저장·이미지 생성·고른 공간 담기를 한 번에 합니다.
   * 쉼표·줄바꿈으로 여러 품목을 적으면 한 번에 만듭니다 (모바일 성능을 위해 2개씩).
   */
  const runIconGen = async (opts?: { force?: boolean }) => {
    if (!iconGen || iconBusy) return;
    const roomName = iconGen.room || room?.name || "";
    if (!roomName) {
      setIconError("품목을 담을 공간을 먼저 선택해 주세요.");
      return;
    }
    const regen = !!(opts?.force || iconGen.force);
    const names = regen
      ? [cleanItemName(iconGen.name)].filter(Boolean)
      : splitItemNames(iconGen.name);
    if (!names.length) {
      setIconError("품목 이름을 입력해 주세요.");
      return;
    }

    // 한 개만 적었을 때는 비슷한 이름의 기존 품목을 먼저 물어봅니다 (중복 생성 방지)
    if (names.length === 1 && !regen) {
      const normalized = normItemName(names[0]);
      const exact = catalog.find((item) => normItemName(item.name) === normalized);
      if (exact) {
        useExistingItem(exact.id, exact.name);
        return;
      }
      const similar = catalog.find(
        (item) =>
          normItemName(item.name).includes(normalized) ||
          normalized.includes(normItemName(item.name)),
      );
      if (similar && normalized.length >= 2) {
        setIconSimilar({ id: similar.id, name: similar.name });
        return;
      }
    }

    setIconBusy(true);
    setIconError(null);
    setIconSimilar(null);
    setIconJobs(names.map((name) => ({ name, state: "queued" as IconJobState })));
    const mark = (i: number, patch: Partial<IconJob>) =>
      setIconJobs((js) => js.map((j, k) => (k === i ? { ...j, ...patch } : j)));

    let made = 0;
    let reused = 0;
    let failed = 0;
    let cursor = 0;
    const worker = async () => {
      while (cursor < names.length) {
        const i = cursor;
        cursor += 1;
        const name = cleanItemName(names[i]);
        const normalized = normItemName(name);
        if (!name || !normalized) {
          mark(i, { state: "failed", error: "품목 이름을 확인해 주세요." });
          failed += 1;
          continue;
        }
        // 이미 있는 품목이면 이미지를 새로 만들지 않고 그대로 씁니다
        if (!regen) {
          const exact = catalog.find((item) => normItemName(item.name) === normalized);
          if (exact) {
            useExistingItem(exact.id, exact.name, { keepOpen: true, silent: true });
            mark(i, { state: "skipped" });
            reused += 1;
            continue;
          }
        }
        const kind = kindOf(names.length > 1 ? guessKind(name) : iconGen.kind);
        mark(i, { state: "generating" });
        try {
          const res = await generateItemIcon({
            data: {
              name,
              cat: kind.cat,
              room: roomName,
              kind: kind.label,
              volume: kind.volume,
              ...(regen ? { force: true } : {}),
              ...(iconGen.photo && names.length === 1 ? { photo: iconGen.photo } : {}),
            },
          });
          if (!res.ok || !res.iconUrl) {
            mark(i, { state: "failed", error: res.error || "이미지 생성에 실패했습니다." });
            failed += 1;
            continue;
          }
          mark(i, { state: "saving" });
          // 이미 담겨 있는 품목의 그림만 다시 만든 경우에는 수량을 올리지 않습니다
          const already = regen && draft.rooms.some((r) => (r.items[res.itemId ?? ""] ?? 0) > 0);
          const fail = applyGeneratedIcon(res, roomName, {
            qty: already ? 0 : 1,
            extra: res.volume ?? kind.volume,
            keepOpen: true,
          });
          if (fail) {
            mark(i, { state: "failed", error: fail });
            failed += 1;
            continue;
          }
          try {
            const refreshed = await refreshCompanyItems();
            if (!refreshed.some((item) => item.id === res.itemId)) {
              mark(i, { state: "failed", error: "저장된 품목을 다시 확인하지 못했습니다." });
              failed += 1;
              continue;
            }
          } catch (e) {
            mark(i, {
              state: "failed",
              error: e instanceof Error ? e.message : "저장된 품목을 다시 불러오지 못했습니다.",
            });
            failed += 1;
            continue;
          }
          // 고른 「저장될 위치」에 정확히 들어가도록 배치도 함께 저장합니다
          if (res.itemId) {
            const k5 = cat5For(kind.cat, kind.cat);
            void persistItemMove({ [res.itemId]: { cat5: k5, group: kind.label } }, res.itemId, name, { silent: true });
          }
          mark(i, { state: "done" });
          if (res.reused) reused += 1;
          else made += 1;
        } catch (e) {
          mark(i, {
            state: "failed",
            error: e instanceof Error ? e.message : "네트워크 연결을 확인해 주세요.",
          });
          failed += 1;
        }
      }
    };

    try {
      await Promise.all([worker(), worker()]);
    } finally {
      setIconBusy(false);
    }

    if (failed > 0) {
      setIconError(`생성 ${made}개 · 기존 품목 사용 ${reused}개 · 실패 ${failed}개`);
      return;
    }
    toast.success(
      `${made > 0 ? `${made}개 만들었습니다` : "기존 품목을 담았습니다"}${reused > 0 && made > 0 ? ` · 기존 품목 ${reused}개` : ""}`,
    );
    setIconGen(null);
    setIconJobs([]);
    setQ("");
  };

  // 검색 결과가 없을 때, 전에 만들어 둔 아이콘이 있으면 먼저 보여 줍니다 (중복 생성 방지)
  const noResult =
    !customerFlow && !!qd.trim() && !catalog.some((i) => matchesQuery(qd, i.name, i.sub, i.cat5));
  useEffect(() => {
    if (!noResult) {
      setSavedIcon(null);
      return;
    }
    const name = cleanItemName(qd);
    if (name.length < 2) {
      setSavedIcon(null);
      return;
    }
    let alive = true;
    const timer = setTimeout(() => {
      findItemIcon({ data: { name } })
        .then((r) => {
          if (!alive) return;
          setSavedIcon(r.ok && r.iconUrl ? r : null);
        })
        .catch(() => alive && setSavedIcon(null));
    }, 400);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [qd, noResult]);

  const openEditItem = (id: string) => {
    const c = (draft.customItems || []).find((x) => x.id === id);
    if (!c) return;
    tap("soft");
    setItemMenu(null);
    setItemForm({
      id,
      name: c.name,
      cat: c.cat,
      qty: room?.items[id] ?? 1,
      icon: c.icon || icon3dFor(undefined, c.name),
    });
  };

  /** 창에서 저장 — 새로 만들거나, 이름·분류·아이콘을 고칩니다 */
  const saveItemForm = async () => {
    if (!itemForm) return;
    const name = itemForm.name.trim();
    if (!name) {
      toast.error("품목 이름을 적어 주세요");
      return;
    }
    const list = draft.customItems || [];
    if (itemForm.id) {
      if (itemForm.id.startsWith("ci_ai_")) {
        const saved = await updateItemIcon({ data: { itemId: itemForm.id, name, cat: itemForm.cat } });
        if (!saved.ok) {
          toast.error(saved.error || "품목명을 저장하지 못했습니다");
          return;
        }
      }
      updateDraft({
        customItems: list.map((c) =>
          c.id === itemForm.id
            ? { ...c, name, cat: itemForm.cat, subgroup: itemSubgroup(name, itemForm.cat), icon: itemForm.icon }
            : c,
        ),
      });
      toast.success(`「${name}」을(를) 고쳤습니다`);
    }
    setQ("");
    setItemForm(null);
    tap("success");
  };

  /**
   * 전체 목록에서 지우기 — 실제로 지우지 않고 숨김 처리만 합니다.
   * 지난 견적서에 남아 있는 이름·수량은 그대로 보입니다.
   */
  const removeFromCatalog = async (id: string) => {
    const nm =
      BROWSE_ITEMS.find((x) => x.id === id)?.name ||
      (draft.customItems || []).find((x) => x.id === id)?.name ||
      itemNameById(id) ||
      "품목";
    if (!customerFlow) {
      const saved = await saveItemLayout({ data: { patch: { [id]: { hidden: true } } } })
        .catch(() => ({ ok: false as const, error: "네트워크 연결을 확인해 주세요" }));
      if (!saved.ok) {
        toast.error(saved.error || "품목 삭제를 저장하지 못했습니다. 다시 시도해 주세요.");
        return;
      }
    }
    if (id.startsWith("ci_ai_")) {
      const result = await deactivateItemIcon({ data: { itemId: id } });
      if (!result.ok) {
        toast.error(result.error || "품목을 삭제하지 못했습니다");
        return;
      }
      await refreshCompanyItems().catch(() => {});
    }
    // 앱 전체에서 숨깁니다 (지난 견적의 이름·수량은 보존)
    hideCatalogItem(id);
    updateDraft({
      hiddenItems: [...(draft.hiddenItems || []), id],
      customItems: (draft.customItems || []).map((x) =>
        x.id === id ? { ...x, active: false } : x,
      ),
      // 지금 방에 담겨 있으면 함께 빼 줍니다
      rooms: draft.rooms.map((r) => {
        if (!(id in r.items)) return r;
        const items = { ...r.items };
        delete items[id];
        return { ...r, items };
      }),
    });
    setItemMenu(null);
    tap("soft");
    toast.success(`「${nm}」을(를) 목록에서 지웠습니다`);
  };

  /**
   * 직접 만든(3D 생성) 품목을 같은 종류의 앞부분에 둡니다.
   * 최근에 만든 품목이 더 앞에 오도록 저장 순서를 뒤에서부터 셉니다.
   */
  const customOrder = useMemo(() => {
    const list = draft.customItems || [];
    const map = new Map<string, number>();
    list.forEach((c, i) => map.set(c.id, -(list.length - i)));
    return map;
  }, [draft.customItems]);
  const newFirst = (id: string) => customOrder.get(id) ?? 0;

  // 검색어가 있으면 전체에서, 없으면 현재 탭에서 보여 주고 같은 종류끼리 정렬합니다.
  const items = catalog
    .filter((i) => (qd.trim() ? matchesQuery(qd, i.name, i.sub, i.cat5) : effectiveCat5(i, itemLayout) === tab))
    .slice()
    .sort((a, b) => {
      const ag = effectiveGroup(a, itemLayout);
      const bg = effectiveGroup(b, itemLayout);
      return (
        groupRank(ag) - groupRank(bg) ||
        ag.localeCompare(bg, "ko") ||
        // 사장님이 드래그로 정한 순서가 있으면 그대로 따릅니다
        (itemLayout[a.id]?.order ?? 5000) - (itemLayout[b.id]?.order ?? 5000) ||
        itemSubRank(itemBaseName(a)) - itemSubRank(itemBaseName(b)) ||
        // 직접 만든 3D 품목은 같은 세부 종류 안에서 맨 앞(최근 생성이 먼저)
        newFirst(a.id) - newFirst(b.id) ||
        a.name.localeCompare(b.name, "ko")
      );
    });
  /**
   * 한 공간에 담긴 품목 목록 —
   * 침대·협탁·서랍장… 처럼 같은 종류끼리 모여 보이도록 정렬해 돌려줍니다.
   */
  const pickedOf = (r: { items: Record<string, number> }) =>
    sortByGroup(
      Object.entries(r.items).map(([id, qty]) => {
        const c = catalog.find((x) => x.id === id);
        const cat = c && "cat" in c ? (c.cat as string) : undefined;
        return {
          id,
          qty,
          name: c?.name || itemNameById(id) || id,
          cat,
        };
      }),
    );
  const picked = room ? pickedOf(room) : [];
  /** 선택 품목 화면은 분류 정렬 없이, 담은 순서 그대로 한 줄에 3개씩 보여 줍니다. */
  const pickedInOrder = room ? pickedIdsInInputOrder(room.items).map((id) => {
    const c = catalog.find((x) => x.id === id);
    return { id, name: c?.name || itemNameById(id) || id };
  }) : [];
  const totalKinds = draft.rooms.reduce((a, r) => a + roomSummary(r.items).kinds, 0);

  /**
   * 자주 담는 품목 —
   * 사장님이 직접 등록한 목록이 있으면 그것을, 없으면 지난 견적 이력에서 뽑습니다.
   */
  const [favIds, setFavIds] = useState<string[] | null>(null);
  const [favEditOpen, setFavEditOpen] = useState(false);
  const [favDraft, setFavDraft] = useState<string[]>([]);
  const [favQuery, setFavQuery] = useState("");
  const [favSaving, setFavSaving] = useState(false);

  useEffect(() => {
    if (customerFlow) return;
    let alive = true;
    getFavoriteItems()
      .then((r) => {
        if (alive && r.ok) setFavIds(r.itemIds);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const frequent = useMemo(() => {
    const ids = favIds ?? frequentItemIds(estimates, 8);
    return ids
      .map((id) => catalog.find((c) => c.id === id))
      .filter((i): i is (typeof catalog)[number] => !!i);
  }, [favIds, estimates, catalog]);

  const openFavEdit = () => {
    tap("soft");
    setFavDraft(favIds ?? frequent.map((i) => i.id));
    setFavQuery("");
    setFavEditOpen(true);
  };

  const toggleFav = (id: string) => {
    setFavDraft((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= FAVORITE_LIMIT) {
        toast.error(`자주 담는 품목은 최대 ${FAVORITE_LIMIT}개까지 등록할 수 있습니다`);
        return prev;
      }
      return [...prev, id];
    });
    tap("soft");
  };

  const favSaveLock = useRef(false);

  const saveFav = async () => {
    if (favSaveLock.current) return;
    favSaveLock.current = true;
    setFavSaving(true);
    try {
      const r = await saveFavoriteItems({ data: { itemIds: favDraft } });
      if (!r.ok) {
        toast.error(r.error || "자주 담는 품목을 저장하지 못했습니다");
        return;
      }
      setFavIds(favDraft);
      setFavEditOpen(false);
      tap("success");
      toast.success("자주 담는 품목을 저장했습니다");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "자주 담는 품목을 저장하지 못했습니다");
    } finally {
      favSaveLock.current = false;
      setFavSaving(false);
    }
  };

  const toggleMenuFavorite = async (itemId: string) => {
    const current = favIds ?? frequent.map((item) => item.id);
    const included = current.includes(itemId);
    if (!included && current.length >= FAVORITE_LIMIT) {
      toast.error(`자주 담는 품목은 최대 ${FAVORITE_LIMIT}개까지 등록할 수 있습니다`);
      return;
    }
    const next = included ? current.filter((id) => id !== itemId) : [...current, itemId];
    const result = await saveFavoriteItems({ data: { itemIds: next } });
    if (!result.ok) {
      toast.error(result.error || "자주 담는 품목을 저장하지 못했습니다");
      return;
    }
    setFavIds(next);
    setItemMenu(null);
    toast.success(included ? "자주 담는 품목에서 해제했습니다" : "자주 담는 품목에 등록했습니다");
  };

  const saveOneManualItem = async (input: ManualItemInput) => {
    if (!room) throw new Error("공간을 먼저 선택해 주세요.");
    if (itemWriteLock.current) throw new Error("품목 저장이 끝난 뒤 다시 시도해 주세요.");
    if (input.favorite && (favIds ?? frequent.map((item) => item.id)).length >= FAVORITE_LIMIT) throw new Error(`자주 담는 품목은 최대 ${FAVORITE_LIMIT}개까지 등록할 수 있습니다.`);
    const exact = catalog.find((item) => normItemName(item.name) === normItemName(input.name));
    const result: IconResult = exact ? { ok: true, itemId: exact.id, name: exact.name } : await createManualItem({ data: { ...input, room: room.name } });
    if (!result.ok || !result.itemId) throw new Error(result.error || "품목 등록에 실패했습니다.");
    const itemId = result.itemId;
    if (result.iconUrl) registerCustomIcons([{ id: itemId, icon: result.iconUrl }]);
    const saved = await persistItemPatch((current) => ({
      rooms: withRoomQuantity(current.rooms, room.name, itemId, current.rooms.find((r) => r.name === room.name)?.items[itemId] || 1),
      ...(!exact && result.iconUrl ? { customItems: [...(current.customItems || []).filter((item) => item.id !== itemId), {
        id: itemId, name: result.name || input.name, cat: result.cat || input.cat, extra: result.volume ?? input.volume, icon: result.iconUrl, subgroup: result.subgroup, active: true,
      }] } : {}),
    }));
    if (!saved) throw new Error("품목은 등록됐지만 방 선택을 저장하지 못했습니다. 다시 시도해 주세요.");
    await refreshCompanyItems().catch(() => {});
    if (input.favorite) {
      const next = [...new Set([...(favIds ?? frequent.map((item) => item.id)), itemId])];
      const favoriteResult = await saveFavoriteItems({ data: { itemIds: next } }).catch(() => ({ ok: false }));
      if (!favoriteResult.ok) throw new Error("품목은 등록·선택됐지만 자주 담는 품목 저장에 실패했습니다. 다시 시도해 주세요.");
      setFavIds(next);
    }
    return { itemId, cat: result.cat || input.cat, reused: !!(result.reused || exact) };
  };

  /** 쉼표·줄바꿈으로 여러 품목을 넣어도 하나씩 차례로 저장합니다. */
  const saveManualItem = async (inputs: ManualItemInput[]) => {
    const done: { itemId: string; cat: string; reused: boolean }[] = [];
    for (const input of inputs) {
      try { done.push(await saveOneManualItem(input)); }
      catch (e) {
        const msg = e instanceof Error ? e.message : "품목 등록에 실패했습니다.";
        throw new Error(done.length ? `${done.length}개 저장 후 「${input.name}」에서 멈췄습니다: ${msg}` : msg);
      }
    }
    const last = done[done.length - 1];
    if (!last) return;
    setTab(last.cat === "운동·레저" ? "운동·레저용품" : cat5For(last.cat));
    setQ("");
    setManualOpen(false);
    setListMode(null);
    setNewItemId(last.itemId);
    setTimeout(() => setNewItemId((id) => (id === last.itemId ? null : id)), 2000);
    toast.success(done.length > 1 ? `품목 ${done.length}개를 등록하고 이 방에 선택했습니다` : last.reused ? "기존 품목을 이 방에 선택했습니다" : "품목을 등록하고 이 방에 선택했습니다");
  };

  return (
    <MobileShell className="jp-estimate-flow jp-tone-4 jp-redesign">
      <StepHero step={4} total={customerFlow ? 4 : 6} title="직접 선택" pose="boxes"
        bubble="방을 선택하고 이삿짐 품목을 확인해 주세요." onBack={() => setScreen(beforeItemSelection(useScan))} />

      {/* 평수 선택 — 예전처럼 한 줄을 좌우로 밀어서 봅니다 */}
      <div className="bg-white border-b border-[#E5E7EB] px-4 py-3">
        {!customerFlow && <div className="mb-1.5 px-1 text-[14px] font-black text-[#25282D]">출발지 평수</div>}
        <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto px-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {SIZE_TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => pickSize(t.key)}
              className={`min-w-[108px] shrink-0 snap-start px-3 py-2.5 rounded-2xl text-[14px] font-black text-center whitespace-nowrap transition-all duration-150 active:translate-y-[2px] ${
                t.key === size
                  ? "text-white bg-gradient-to-b from-[#5B93D6] to-[#3578C8] shadow-[0_4px_0_#285C99,0_8px_16px_rgba(7,81,216,0.32),inset_0_1px_0_rgba(255,255,255,0.5)] active:shadow-[0_1px_0_#285C99]"
                  : "text-[#2A6FD6] bg-gradient-to-b from-white to-[#F7F8F5] shadow-[0_3px_0_#E5E7EB,inset_0_1px_0_#fff] active:shadow-[0_1px_0_#E5E7EB]"
              }`}
            >
              {t.key}
            </button>
          ))}
        </div>
        {!customerFlow && (
          <>
            <div className="mb-1.5 mt-2 px-1 text-[14px] font-black text-[#25282D]">도착지 평수</div>
            {/* 도착지 평수 — 값만 저장합니다. 방·품목·수량·폐기물 표시는 건드리지 않습니다. */}
            <div role="radiogroup" aria-label="도착지 평수" className="flex snap-x snap-mandatory gap-2 overflow-x-auto px-1 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {[...SIZE_TABS.map((t) => t.key), ...(draft.toSizeTab && !SIZE_TABS.some((t) => t.key === draft.toSizeTab) ? [draft.toSizeTab] : [])].map((key) => (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={draft.toSizeTab === key}
                  onClick={() => {
                    tap("soft");
                    updateDraft({ toSizeTab: draft.toSizeTab === key ? undefined : key });
                  }}
                  className={`min-w-[108px] shrink-0 snap-start px-3 py-2.5 rounded-2xl text-[14px] font-black text-center whitespace-nowrap transition-all duration-150 active:translate-y-[2px] ${
                    draft.toSizeTab === key
                      ? "text-white bg-gradient-to-b from-[#5B93D6] to-[#3578C8] shadow-[0_4px_0_#285C99,0_8px_16px_rgba(7,81,216,0.32),inset_0_1px_0_rgba(255,255,255,0.5)] active:shadow-[0_1px_0_#285C99]"
                      : "text-[#2A6FD6] bg-gradient-to-b from-white to-[#F7F8F5] shadow-[0_3px_0_#E5E7EB,inset_0_1px_0_#fff] active:shadow-[0_1px_0_#E5E7EB]"
                  }`}
                >
                  {key}
                </button>
              ))}
            </div>
          </>
        )}
        <div className="mt-2 flex gap-2">
          <button
            onClick={clearAllItems}
            className="flex-1 min-w-0 py-2.5 rounded-2xl text-[13px] font-black text-[#B4232A] bg-white border border-[#FECACA] shadow-[0_3px_0_#FEE2E2] active:translate-y-[2px]"
          >
            전체 선택 해제
          </button>
        </div>
        {disposalItems(draft).length > 0 && (
          <div className="mt-2 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5">
            <div className="text-[13px] font-black text-[#B4232A]">
              폐기물 {disposalItems(draft).reduce((a, d) => a + d.qty, 0)}개 · 적재량 계산에서 제외됨
            </div>
          </div>
        )}
        {needRegister.length > 0 && (
          <div className="mt-2 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-3">
            <div className="text-[13px] font-black text-[#B45309]">
              품목 등록 필요 {needRegister.length}건
            </div>
            <div className="mt-1 text-[12px] font-bold text-[#92400E] leading-relaxed">
              {needRegister.map((m) => `${m.room} · ${m.name} ${m.qty}`).join(" / ")}
            </div>
            <div className="mt-1 text-[11px] font-semibold text-[#B45309]">
              품목 목록에 없어 담지 못했습니다. 공간을 눌러 직접 추가하거나 3D 아이콘을 만들어
              주세요.
            </div>
          </div>
        )}
      </div>

      {/* 디지털 3D 집 구조 */}
      <div
        className="jp-room-canvas flex-1 overflow-auto pb-6"
        data-room-grid-scroll
        {...swipe}
      >
        <div className="jp-room-list grid min-w-0 grid-cols-1">
          {displayNames.map((name, index) => {
            const r = roomOf(name);
            const s = roomSummary(r?.items || {});
            const cardId = r?.id ?? `r_${name}`;
            const press = roomCardDrag.pressProps(cardId);
            const dragging = roomCardDrag.dragId === cardId;
            const dropHint = roomCardDrag.dragId !== null && !dragging && roomCardDrag.overIndex === index;
            const art = r?.kind || name.replace(/^(?:출발지 [12]|첫 번째 집|두 번째 집) · /, '');
            return (
              <div
                key={cardId}
                data-room-card-id={cardId}
                data-room-card-index={index}
                data-room-dragging={dragging || undefined}
                style={{ transition: dragging ? "none" : undefined, outline: dropHint ? "3px dashed #3578C8" : dragging ? "3px solid #3578C8" : undefined, outlineOffset: 2, boxShadow: dragging ? "0 18px 36px -10px rgba(7,81,216,0.45)" : undefined }}
                className="jp-room-horizontal relative grid min-w-0 text-card-foreground"
              >
                <Button variant="ghost"
                  {...press}
                  style={{ touchAction: roomCardDrag.dragId ? "none" : undefined, WebkitTouchCallout: "none", userSelect: "none" }}
                  onClick={() => {
                    tap("soft");
                    if (r) setCurrentRoom(r.id);
                    // 고객 화면: 평수로 보이는 방이 아직 초안에 없으면 짐픽과 같은 모양으로 추가해 바로 엽니다.
                    else if (customerFlow) updateDraft({ rooms: [...draft.rooms, { id: `r_${name}`, name, items: {}, disposal: {} }] });
                    setOpenRoom(name);
                    setPickedCollapsed(false);
                    setQ("");
                  }}
                  aria-label={`${name} 방 열기`}
                  className="jp-room-face h-auto min-w-0 w-full flex-col items-stretch justify-start gap-0 whitespace-normal p-0 text-left active:translate-y-[2px] transition-transform"
                >
                  <span
                    className={`inline-block px-3 py-1 rounded-xl text-white text-[14px] font-black bg-gradient-to-b ${
                      ROOM_TINT[art] || "from-[#5B93D6] to-[#3578C8]"
                    } shadow-[0_3px_0_rgba(0,0,0,0.18),inset_0_1px_0_rgba(255,255,255,0.45)] max-w-full self-start truncate align-top`}
                  >
                    {name.replace(/^(?:출발지 [12]|첫 번째 집|두 번째 집) · /, "")}
                  </span>
                  <div className="jp-room-original-art relative flex w-full items-center justify-center aspect-square">
                    <Art3D src={roomImageFor(art)} alt={name} size={120} />
                  </div>
                  {/* 담은 품목 미리보기 — 3D 아이콘 3개까지, 나머지는 +N */}
                  {(() => {
                    const entries = Object.entries(r?.items ?? {}).filter(([, qty]) => qty > 0);
                    if (entries.length === 0) return null;
                    const shownItems = entries.slice(0, 3);
                    const rest = entries.length - shownItems.length;
                    const nameOf = (id: string) => catalog.find((c) => c.id === id)?.name || id;
                    return (
                      <>
                        <div className="mt-1 flex flex-wrap items-center justify-center gap-1">
                          {shownItems.filter(([id]) => r?.disposal?.[id]).map(([id, qty]) => (
                            <span
                              key={id}
                              className="relative rounded-xl bg-gradient-to-b from-white to-[#F7F8F5] border border-[#E5E7EB] p-0.5 shadow-[0_2px_0_#E5E7EB,inset_0_1px_0_#fff]"
                            >
                              <ItemArt id={id} name={nameOf(id)} size={34} />
                              {r?.disposal?.[id] && <DisposalX />}
                              {qty > 1 && (
                                <span className="absolute -top-1 -right-1 min-w-4 px-1 rounded-full bg-[#3578C8] text-white text-[9px] font-black text-center">
                                  {qty}
                                </span>
                              )}
                            </span>
                          ))}
                        </div>
                        {/* 품목 이름·수량 — 두 줄까지 보여 주고 나머지는 「외 N종」 */}
                        <div className="mt-1 text-center text-[11px] font-bold text-muted-foreground leading-snug line-clamp-2 break-keep">
                          {shownItems.map(([id, qty]) => `${nameOf(id)} ${qty}`).join(" · ")}
                        </div>
                        {rest > 0 && (
                          <div className="text-center text-[11px] font-bold text-muted-foreground">
                            외 {rest}종
                          </div>
                        )}
                      </>
                    );
                  })()}
                  <div className="mt-1 text-center text-[12px] font-extrabold text-foreground">
                    {s.kinds > 0 ? `${s.kinds}종 · ${s.count}개` : "품목 없음"}
                  </div>
                </Button>
                <div className="jp-room-quick min-w-0" data-room-quick={name}>
                  {([{ id: "basket", label: "이사바구니" }, { id: "box", label: "이사박스" }]).map(item => (
                    <div key={item.id} className="jp-room-quick-row grid min-w-0 items-center" onPointerDown={e => e.stopPropagation()}>
                      <span className="jp-room-quick-art relative flex items-center justify-center"><ItemArt id={item.id} name={item.label} size={88} />{r?.disposal?.[item.id] && <DisposalX />}</span>
                      <span className="jp-room-quick-name min-w-0 break-keep text-[14px] font-black text-foreground">{item.label}</span>
                      <div className="jp-room-quick-controls grid w-full min-w-0 grid-cols-[44px_minmax(24px,1fr)_44px] items-center gap-1">
                        <Button size="icon" variant="outline" className="jp-room-quantity-button size-11 shrink-0 text-xl" aria-label={`${name} ${item.label} 감소`} onClick={e => { e.stopPropagation(); stepQtyInRoom(name, item.id, -1); }}><Minus /></Button>
                        <output aria-label={`${name} ${item.label} 수량`} className="min-w-0 text-center text-xl font-black tabular-nums">{r?.items[item.id] || 0}</output>
                        <Button size="icon" variant="outline" className="jp-room-quantity-button size-11 shrink-0 text-xl" aria-label={`${name} ${item.label} 증가`} onClick={e => { e.stopPropagation(); stepQtyInRoom(name, item.id, 1); }}><Plus /></Button>
                      </div>
                    </div>
                  ))}
                </div>
                {!customerFlow && (
                  <div className="absolute top-2 right-2 z-10">
                    <RoomMenu name={name} disabled={itemWriteBusy}
                      onRename={() => setRoomDialog({ mode: "rename", id: cardId, name })}
                      onDelete={() => setRoomDelete({ id: cardId, name })} />
                  </div>
                )}
              </div>
            );
          })}
          {!customerFlow && (
            <button type="button" data-room-add onClick={() => { tap("soft"); setRoomDialog({ mode: "add" }); }}
              className="min-h-[160px] rounded-3xl border-2 border-dashed border-[#9DB8E0] bg-white/70 text-[16px] font-black text-[#3578C8] active:translate-y-[2px]">
              ＋ 방 추가
            </button>
          )}
        </div>
      </div>
      <RoomNameDialog
        open={!!roomDialog}
        title={roomDialog?.mode === "rename" ? "방 이름 변경" : "방 추가"}
        initial={roomDialog?.mode === "rename" ? roomDialog.name : ""}
        validate={(n) => {
          const base = draft.roomsCustomized ? draft.rooms : materializeRooms(draft.rooms, sizeRooms);
          return roomNameError(base, n, roomDialog?.mode === "rename" ? roomDialog.id : undefined);
        }}
        onSubmit={submitRoomName}
        onClose={() => setRoomDialog(null)}
      />
      <RoomDeleteDialog
        name={roomDelete?.name ?? null}
        onClose={() => setRoomDelete(null)}
        onConfirm={() => {
          const target = roomDelete;
          setRoomDelete(null);
          if (!target) return;
          void manageRooms((rooms) => deleteRoom(rooms, target.id)).then((ok) => { if (ok) toast.success(`${target.name}을(를) 삭제했습니다`); });
        }}
      />


      <BottomButtonBar>
         <PrimaryButton onClick={() => setScreen("step4")}>
           <span className="inline-flex items-center gap-2">{customerFlow ? "다음: 입력 내용 확인" : "다음: 차량 선택"}</span>
        </PrimaryButton>
      </BottomButtonBar>

      {/* 4단계 공간별 전체 화면 품목 선택 */}
      {room && (
        <div className="fixed inset-x-0 top-0 z-50 h-[100dvh] overflow-hidden bg-card text-card-foreground" role="dialog" aria-modal="true" aria-label={`${room.name} 품목 선택`} data-room-picker>
          <div className="mx-auto flex h-full w-full max-w-md min-h-0 flex-col bg-card">
            <header className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border px-4 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
              <div className="flex min-w-0 items-center gap-3">
                <Button variant="ghost" size="icon" className="size-9 shrink-0" aria-label="이전 화면" onClick={() => { if (!itemWriteLock.current) setOpenRoom(null); }}><ChevronLeft /></Button>
                <h2 className="truncate text-lg font-black">{room.name.replace(/^출발지 [12] · /, '')}</h2>
                <span className="shrink-0 text-sm font-bold text-muted-foreground">{roomSummary(room.items).kinds}종 · {roomSummary(room.items).count}개</span>
              </div>
              <Button variant="ghost" size="icon" className="h-10 w-10 shrink-0" onClick={() => setOpenRoom(null)} aria-label="닫기"><X /></Button>
            </header>
            <RoomPickedStrip
              items={picked} disposal={room.disposal} collapsed={pickedCollapsed}
              onView={() => openList("picked")} busy={itemWriteBusy}
              onToggle={() => setPickedCollapsed((value) => !value)}
              onRemove={(item) => setConfirmRemove({ id: item.id, name: item.name, room: room.name })}
              onMenu={setItemMenu}
              onDecrease={(item) => decQty(item.id, item.name, item.qty)}
              onIncrease={(item) => setQty(item.id, item.qty + 1, item.name)}
            />
            <div className="shrink-0 space-y-2 border-b border-border px-4 pb-3 pt-1" data-room-filters>
                <div className="flex gap-2 overflow-x-auto -mx-1 px-1 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {visibleCats.map((c) => (
                    <Button variant="ghost"
                      key={c}
                      data-category={c}
                      data-selected={!q && c === tab}
                      onClick={() => {
                        tap("soft");
                         setTab(c);
                         setQ("");
                      }}
                      className="jp-category-tab shrink-0 rounded-2xl px-4 py-2.5 text-[14px] font-black whitespace-nowrap transition-all active:translate-y-[2px]"
                    >
                      {c}
                    </Button>
                  ))}
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#6B7280]" />
                  <TextInput
                    placeholder="품목명을 검색하세요"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    className="pl-9"
                  />
                </div>

              {!customerFlow && <div className="flex justify-end">
                <Button variant="ghost" size="sm" onClick={() => { setListTab(tab); setManualOpen(true); }} className="text-auth-primary"><Plus /> 목록에 없는 품목 추가</Button>
              </div>}
            </div>
            <div ref={roomListRef} className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain px-4 pt-3 pb-8 space-y-4 [-webkit-overflow-scrolling:touch]" data-room-item-list {...tabSwipe}>
                {/* 자주 담는 품목 — 검색 없이 눌러서 바로 담습니다 */}
                {!customerFlow && <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-[13.5px] font-black text-[#25282D]">
                      자주 담는 품목

                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Button variant="ghost" size="sm" onClick={openFavEdit} className="font-bold">편집</Button>
                      <Button variant="ghost" size="sm" onClick={() => openList("favorites")} className="font-bold">더보기 <ChevronRight className="size-4" /></Button>
                    </div>
                  </div>
                  <div className="flex gap-2 overflow-x-auto py-2">
                    {frequent.map((it) => {
                      const qty = room?.items[it.id] || 0;
                      return (
                        <button
                          key={it.id}
                           disabled={itemWriteBusy}
                           onClick={() => cardTap(room.name, it.id, () => setQty(it.id, qty + 1, it.name))}
                          className="relative flex w-20 shrink-0 flex-col items-center gap-1 rounded-lg border px-1 pb-1.5 pt-2 transition-transform active:translate-y-[2px]"
                          style={{
                            borderColor: qty > 0 ? "#3578C8" : "#E5E7EB",
                            background: qty > 0 ? "#F7F8F5" : "#FFFFFF",
                            boxShadow: qty > 0 ? "0 3px 0 #E5E7EB" : "0 2px 0 #F7F8F5",
                          }}
                        >
                          <span className="relative inline-flex"><ItemArt id={it.id} name={it.name} size={36} />{room.disposal?.[it.id] && <DisposalX />}</span>
                          <span
                            className="w-full text-center text-[14px] font-black leading-tight line-clamp-2"
                            style={{ color: qty > 0 ? "#3578C8" : "#6B7280" }}
                            title={it.name}
                          >
                            {it.name}
                          </span>
                          {qty > 0 && (
                            <span className="absolute -top-1.5 -right-1.5 min-w-5 rounded-full bg-[#3578C8] px-1.5 py-0.5 text-[10px] font-black text-white shadow-[0_2px_0_#285C99]">
                              {qty}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                }
                {/* 같은 종류끼리 묶어서 3D 카드로 보여줍니다 — 카드를 길게 눌러 끌면 자리를 바꿀 수 있습니다 */}
                <div className="space-y-4">
                  {[...new Set(items.map((i) => effectiveGroup(i, itemLayout)))].map((g) => {
                    const groupItems = items.filter((i) => effectiveGroup(i, itemLayout) === g);
                    const dropHere = !!roomDrag.dragId && roomDrag.target?.group === g;
                    return (
                    <div key={g} data-item-group={g} className={dropHere ? "rounded-xl ring-2 ring-[#FF8A00] ring-offset-1" : ""}>
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`px-2.5 py-1 rounded-xl text-[12px] font-black shadow-[0_2px_0_#1F5AB0] ${dropHere ? "bg-gradient-to-b from-[#FFA94D] to-[#FF8A00] text-white" : "text-white bg-gradient-to-b from-[#7FB6FF] to-[#2A6FD6]"}`}>
                          {g}{dropHere ? " — 여기에 놓기" : ""}
                        </span>
                        <span className="flex-1 h-px bg-[#E5E7EB]" />
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {groupItems.map((it, idx) => {
                            const qty = room.items[it.id] || 0;
                            const disposed = qty > 0 && !!room.disposal?.[it.id];
                            const barBefore = dropHere && roomDrag.target?.beforeId === it.id;
                            const barEnd = dropHere && roomDrag.target?.beforeId === null && idx === groupItems.length - 1;
                            return (
                              <Fragment key={it.id}>
                                {barBefore && <div className="col-span-full h-1 rounded-full bg-[#FF8A00]" />}
                                <ItemPickerCard item={it} qty={qty} disposed={disposed} busy={itemWriteBusy}
                                selectedMode={false} categoryMode onMenu={() => setItemMenu(it.id)} onRemove={() => setQty(it.id, 0)}
                                dragging={roomDrag.dragId === it.id}
                                dragCardDown={!customerFlow && !qd.trim() ? roomDrag.onCardDown(it.id) : undefined}
                                onTap={() => customerFlow ? setQty(it.id, qty > 0 ? 0 : 1) : cardTap(room.name, it.id, () => setQty(it.id, qty + 1))}
                                onQuantity={(next) => setQty(it.id, next)} onStep={(delta) => stepQtyInRoom(room.name, it.id, delta)} />
                                {barEnd && <div className="col-span-full h-1 rounded-full bg-[#FF8A00]" />}
                              </Fragment>
                            );
                          })}
                      </div>
                    </div>
                    );
                  })}
                  {items.length === 0 && !noResult && (
                    <p className="py-3 text-center text-[13px] font-bold text-[#9AA4B2]">
                      검색 결과가 없습니다
                    </p>
                  )}
                  {/* 검색 결과에 없는 품목 — 깨진 그림·박스 대신 안내와 만들기 버튼을 보여 줍니다 */}
                  {noResult && (
                    <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4 text-center shadow-[inset_0_1px_0_#fff]">
                      <p className="text-[14px] font-black text-[#25282D]">
                        등록된 품목이 없습니다
                      </p>
                      <p className="mt-1 break-words text-[13px] font-bold text-[#25282D]">
                        「{q.trim()}」
                      </p>
                      {savedIcon?.iconUrl && (
                        <button
                          onClick={() => {
                            const failed = applyGeneratedIcon(savedIcon, room.name);
                            if (failed) toast.error(failed);
                          }}
                          className="mx-auto mt-3 flex items-center gap-2 rounded-2xl border border-[#3578C8] bg-[#F7F8F5] px-3 py-2 text-[13px] font-black text-[#25282D] active:translate-y-[1px]"
                        >
                          <Icon3D
                            src={savedIcon.iconUrl}
                            alt={savedIcon.name || "아이콘"}
                            size={36}
                          />
                          전에 만든 아이콘으로 담기
                        </button>
                      )}
                      <div className="mt-3">
                        <button
                          onClick={openIconGen}
                          className="w-full rounded-2xl bg-gradient-to-b from-[#5B93D6] to-[#3578C8] py-3 text-[14px] font-black text-white shadow-[0_4px_0_#285C99] active:translate-y-[2px] active:shadow-none"
                        >
                          목록에 없는 품목 추가
                        </button>
                      </div>
                    </div>
                  )}
                </div>

            </div>
            <footer className="shrink-0 border-t border-border bg-card px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]" data-room-picker-footer>
               <PrimaryButton disabled={itemWriteBusy} onClick={() => setOpenRoom(null)}>
                <span className="inline-flex items-center gap-2"><Check className="w-5 h-5" /> 이 공간 완료</span>
              </PrimaryButton>
            </footer>

            {listMode && <ItemListLayer
              highlightId={newItemId} mode={listMode} roomName={room.name} catalog={catalog} favorites={frequent} picked={pickedInOrder}
              quantities={room.items} disposal={room.disposal} cats={visibleCats} tab={listTab} query={listQuery} busy={itemWriteBusy}
              onTab={setListTab} onQuery={setListQuery} onClose={() => { if (!itemWriteLock.current) setListMode(null); }}
              onAdd={() => setManualOpen(true)} onEdit={openFavEdit} onMenu={setItemMenu}
              onTap={(item) => {
                const currentQty = draftRef.current.rooms.find((r) => r.name === room.name)?.items[item.id] || 0;
                setQtyInRoom(room.name, item.id, customerFlow ? (currentQty > 0 ? 0 : 1) : currentQty + 1);
              }}
              onImageTap={customerFlow ? undefined : (item) => cardTap(room.name, item.id, () => {
                const currentQty = draftRef.current.rooms.find((r) => r.name === room.name)?.items[item.id] || 0;
                setQtyInRoom(room.name, item.id, customerFlow ? (currentQty > 0 ? 0 : 1) : currentQty + 1);
              })}
              onQuantity={(item, qty) => setQtyInRoom(room.name, item.id, Math.max(0, qty))}
              onStep={(item, delta) => stepQtyInRoom(room.name, item.id, delta)}
              onRemove={(item) => setConfirmRemove({ id: item.id, name: item.name, room: room.name })}
              layout={itemLayout}
              onMoveItem={customerFlow ? undefined : (id, t) => handleItemDrop(id, t, listTab)}
            />}
            {manualOpen && <ManualItemForm category={listTab} onClose={() => setManualOpen(false)} onSave={saveManualItem} />}

            {/* 품목 만들기 · 고치기 */}
            {/* 3D 아이콘 만들기 — 확인 후 실제로 그림을 만듭니다 */}
            {iconGen && (
              <div className="fixed inset-0 z-[60] flex items-end justify-center">
                <div
                  className="absolute inset-0 bg-[#25282D]/45"
                  onClick={() => !iconBusy && setIconGen(null)}
                />
                <div className="relative h-[62%] w-full overflow-y-auto overscroll-contain rounded-t-3xl bg-gradient-to-b from-white to-[#F7F8F5] p-5 pb-[max(1rem,env(safe-area-inset-bottom))]">

                  <div className="flex items-center gap-2">
                    <span className="rounded-2xl bg-gradient-to-b from-[#5B93D6] to-[#3578C8] px-3.5 py-1.5 text-[15px] font-black text-white shadow-[0_3px_0_#285C99]">
                      {iconGen.room || room?.name}
                    </span>
                    <span className="text-[18px] font-black text-[#25282D]">목록에 없는 품목 추가</span>
                  </div>
                  <p className="mt-1.5 text-[12.5px] font-bold text-[#6B7280]">
                    품목 이름(여러 개 가능)과 사진을 등록하면 고른 공간과 알맞은 품목 그룹에
                    자동으로 들어갑니다
                  </p>


                  <div className="mt-3 space-y-3">
                    <Field label="만들 품목 이름">
                      <textarea
                        value={iconGen.name}
                        rows={2}
                        maxLength={160}
                        placeholder="예: 캣타워, 스타일러, 돌침대, 김치냉장고"
                        className="w-full resize-none rounded-2xl border border-[#E5E7EB] bg-white px-3.5 py-3 text-[15px] font-bold text-[#25282D] outline-none focus:border-[#3578C8]"
                        onChange={(e) => {
                          const name = e.target.value;
                          setIconGen((f) => (f ? { ...f, name, kind: guessKind(name) } : f));
                        }}
                      />
                      <p className="mt-1 text-[12px] font-bold text-[#6B7280]">
                        쉼표 또는 줄바꿈으로 여러 품목을 입력할 수 있습니다.
                      </p>
                    </Field>

                    {/* 저장될 위치 — 이름으로 자동 지정하고, 사장님이 바꿀 수 있습니다 */}
                    {(() => {
                      const kind = kindOf(iconGen.kind);
                      const cat5 = cat5For(kind.cat, kind.cat);
                      const unsure = iconGen.kind === "기타" && !!iconGen.name.trim();
                      return (
                        <div>
                          <div className="mb-1.5 text-[13px] font-black text-[#6B7280]">저장될 위치</div>
                          <p className="mb-2 text-[13px] font-black text-[#25282D]">
                            {cat5} &gt; {iconGen.kind}
                          </p>
                          {unsure && (
                            <p className="mb-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-[12px] font-bold text-[#92610A]">
                              이름만으로는 위치를 정하기 어렵습니다. 아래에서 알맞은 종류를 골라 주세요.
                            </p>
                          )}
                          <div className="flex flex-wrap gap-2">
                            {ITEM_KINDS.map((k) => (
                              <button
                                key={k.label}
                                type="button"
                                onClick={() => setIconGen((f) => (f ? { ...f, kind: k.label } : f))}
                                className={`rounded-2xl px-3 py-2 text-[13px] font-black ${
                                  iconGen.kind === k.label
                                    ? "bg-gradient-to-b from-[#5B93D6] to-[#3578C8] text-white shadow-[0_3px_0_#285C99]"
                                    : "border border-[#E5E7EB] bg-white text-[#6B7280] shadow-[0_3px_0_#F7F8F5]"
                                }`}
                              >
                                {k.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })()}

                    {/* 품목 사진 — 촬영하거나 갤러리에서 고릅니다 */}
                    <div>
                      <div className="mb-1.5 text-[13px] font-black text-[#6B7280]">
                        품목 사진 (없어도 추가할 수 있습니다)
                      </div>
                      <div className="flex items-center gap-3">
                        <label className="flex flex-1 items-center justify-center gap-2 rounded-2xl border border-[#3578C8] bg-[#F8FBFF] py-3 text-[13.5px] font-black text-[#2A6FD6] active:translate-y-[1px]">
                          <CamIcon className="h-5 w-5" />
                          {iconGen.photo ? "사진 다시 고르기" : "사진 촬영 · 선택"}
                          <input
                            type="file"
                            accept="image/*"
                            capture="environment"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              e.target.value = "";
                              if (!file) return;
                              try {
                                const photo = await shrinkPhoto(file);
                                setIconError(null);
                                setIconGen((f) => (f ? { ...f, photo } : f));
                              } catch {
                                setIconError("사진을 불러오지 못했습니다.");
                              }
                            }}
                          />
                        </label>
                        {iconGen.photo && (
                          <img
                            src={iconGen.photo}
                            alt="고른 품목 사진"
                            className="h-14 w-14 rounded-xl border border-[#E5E7EB] object-cover"
                          />
                        )}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 text-[13px] font-black text-[#6B7280]">추가할 공간</div>
                      <div className="flex flex-wrap gap-2">
                        {[...new Set([...displayNames, ...draft.rooms.map((r) => r.name)])].map((rn) => (
                          <button
                            key={rn}
                            onClick={() => setIconGen((f) => (f ? { ...f, room: rn } : f))}
                            className={`rounded-2xl px-3 py-2 text-[13px] font-black ${
                              iconGen.room === rn
                                ? "bg-gradient-to-b from-[#5B93D6] to-[#3578C8] text-white shadow-[0_3px_0_#285C99]"
                                : "border border-[#E5E7EB] bg-white text-[#6B7280] shadow-[0_3px_0_#F7F8F5]"
                            }`}
                          >
                            {rn}
                          </button>
                        ))}
                      </div>
                    </div>

                    {iconSimilar && !iconBusy && (
                      <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-3">
                        <p className="text-[13px] font-black text-[#25282D]">
                          비슷한 품목이 있습니다. 기존 품목을 사용할까요?
                        </p>
                        <p className="mt-1 text-[12.5px] font-bold text-[#6B7280]">
                          「{iconSimilar.name}」
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          <button
                            onClick={() => useExistingItem(iconSimilar.id, iconSimilar.name)}
                            className="rounded-2xl bg-gradient-to-b from-[#5B93D6] to-[#3578C8] px-3 py-2 text-[13px] font-black text-white"
                          >
                            기존 품목 사용
                          </button>
                          <button
                            onClick={() => void runIconGen({ force: true })}
                            className="rounded-2xl border border-[#3578C8] bg-white px-3 py-2 text-[13px] font-black text-[#2A6FD6]"
                          >
                            새 품목으로 추가
                          </button>
                          <button
                            onClick={() => setIconSimilar(null)}
                            className="rounded-2xl border border-[#E5E7EB] bg-white px-3 py-2 text-[13px] font-black text-[#6B7280]"
                          >
                            취소
                          </button>
                        </div>
                      </div>
                    )}

                    {iconJobs.length > 0 && (
                      <div className="rounded-2xl border border-[#E5E7EB] bg-[#F8FBFF] p-3">
                        <div className="flex items-center gap-2">
                          {iconBusy && (
                            <span className="h-5 w-5 animate-spin rounded-full border-[3px] border-[#E5E7EB] border-t-[#3578C8]" />
                          )}
                          <span className="text-[13.5px] font-black text-[#25282D]">
                            전체 {iconJobs.length}개 중{" "}
                            {iconJobs.filter((j) => j.state === "done" || j.state === "skipped").length}개
                            완료
                          </span>
                        </div>
                        <ul className="mt-2 space-y-1">
                          {iconJobs.map((j, i) => (
                            <li
                              key={`${j.name}_${i}`}
                              className="flex items-start justify-between gap-2 text-[12.5px] font-bold"
                            >
                              <span className="text-[#25282D]">{j.name}</span>
                              <span
                                className={
                                  j.state === "failed"
                                    ? "text-[#D95C5C]"
                                    : j.state === "done"
                                      ? "text-[#3E9B78]"
                                      : "text-[#6B7280]"
                                }
                              >
                                {ICON_JOB_TEXT[j.state]}
                                {j.error ? ` · ${j.error}` : ""}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {!iconBusy && iconError && (
                      <div className="rounded-2xl border border-[#FBD5D5] bg-[#FFF5F5] p-3">
                        <p className="text-[13px] font-black text-[#D95C5C]">
                          품목을 추가하지 못했습니다
                        </p>
                        <p className="mt-1 break-words text-[12.5px] font-bold text-[#7A271A]">
                          {iconError}
                        </p>
                      </div>
                    )}

                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={() => setIconGen(null)}
                        disabled={iconBusy}
                        className="flex-1 rounded-2xl border border-[#E5E7EB] bg-white py-3.5 text-[15px] font-black text-[#6B7280] disabled:opacity-50"
                      >
                        취소
                      </button>
                      <button
                        onClick={() => void runIconGen()}
                        disabled={
                          iconBusy ||
                          !splitItemNames(iconGen.name).some((n) => cleanItemName(n).length >= 2)
                        }
                        className="flex-1 rounded-2xl bg-gradient-to-b from-[#5B93D6] to-[#3578C8] py-3.5 text-[15px] font-black text-white shadow-[0_4px_0_#285C99] active:translate-y-[2px] active:shadow-none disabled:opacity-50"
                      >
                        {iconBusy ? "만드는 중…" : iconError ? "다시 시도" : "품목 생성"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {itemForm && (
              <div className="absolute inset-0 z-20 flex items-end justify-center">
                <div
                  className="absolute inset-0 bg-[#25282D]/45"
                  onClick={() => setItemForm(null)}
                />
                <div className="relative max-h-[88%] w-full overflow-auto rounded-t-3xl bg-white p-5 pb-[max(1rem,env(safe-area-inset-bottom))]">
                  <div className="text-[18px] font-black text-[#25282D]">
                    품목명 수정
                  </div>
                  <p className="mt-1 text-[12.5px] font-bold text-[#6B7280]">
                    수정한 이름은 새로고침 후에도 그대로 유지됩니다
                  </p>

                  <div className="mt-3 space-y-3">
                    <Field label="품목명">
                      <TextInput
                        value={itemForm.name}
                        placeholder="예: 모션침대"
                        onChange={(e) => {
                          const name = e.target.value;
                          setItemForm((f) =>
                            f
                              ? {
                                  ...f,
                                  name,
                                  // 이름을 적으면 분류와 아이콘을 자동으로 추천합니다
                                  cat: f.id ? f.cat : name ? guessCategory(name) : f.cat,
                                  icon: name ? icon3dFor(undefined, name) : f.icon,
                                }
                              : f,
                          );
                        }}
                      />
                    </Field>

                    <div>
                      <div className="mb-1.5 text-[13px] font-black text-[#6B7280]">
                        대분류{" "}
                        <span className="font-bold text-[#9AA4B2]">— 자동 추천, 눌러서 변경</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {["가전", "가구", "주방", "생활용품", "특수"].map((c) => (
                          <button
                            key={c}
                            onClick={() => setItemForm((f) => (f ? { ...f, cat: c } : f))}
                            className={`rounded-2xl px-3.5 py-2 text-[13.5px] font-black ${
                              itemForm.cat === c
                                ? "bg-gradient-to-b from-[#5B93D6] to-[#3578C8] text-white shadow-[0_3px_0_#285C99]"
                                : "border border-[#E5E7EB] bg-white text-[#6B7280] shadow-[0_3px_0_#F7F8F5]"
                            }`}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1.5 text-[13px] font-black text-[#6B7280]">
                        아이콘 <span className="font-bold text-[#9AA4B2]">— 눌러서 고르기</span>
                      </div>
                      <div className="grid max-h-[190px] grid-cols-5 gap-2 overflow-auto rounded-2xl border border-[#E5E7EB] bg-[#F8FBFF] p-2">
                        {iconChoices(itemForm.name).map((src) => (
                          <button
                            key={src}
                            onClick={() => setItemForm((f) => (f ? { ...f, icon: src } : f))}
                            className={`flex items-center justify-center rounded-xl border p-1 ${
                              itemForm.icon === src
                                ? "border-[#3578C8] bg-[#DCE9FF] shadow-[0_3px_0_#E5E7EB]"
                                : "border-[#E5E7EB] bg-white"
                            }`}
                          >
                            <Icon3D src={src} alt="아이콘" size={40} />
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={() => setItemForm(null)}
                      className="flex-1 rounded-2xl border border-[#E5E7EB] bg-white py-3.5 font-black text-[14px] text-[#6B7280] shadow-[0_3px_0_#F7F8F5]"
                    >
                      취소
                    </button>
                    <PrimaryButton onClick={saveItemForm} className="flex-1">
                      저장
                    </PrimaryButton>
                  </div>
                </div>
              </div>
            )}

            {/* 품목 이름 수정 창 */}
            {renameItem && (
              <div className="fixed inset-0 z-[90] flex items-center justify-center px-5" role="dialog" aria-modal="true" aria-label="품목 이름 수정">
                <div className="absolute inset-0 bg-[#25282D]/45" onClick={() => !renameSaving && setRenameItem(null)} />
                <form
                  className="relative w-full max-w-sm rounded-3xl bg-white p-5"
                  onSubmit={(e) => { e.preventDefault(); void submitRename(); }}
                >
                  <div className="text-[16px] font-black text-[#25282D]">이름 수정</div>
                  <input
                    autoFocus
                    value={renameItem.name}
                    maxLength={ITEM_NAME_MAX}
                    onChange={(e) => setRenameItem({ ...renameItem, name: e.target.value })}
                    aria-label="품목 이름"
                    className="mt-3 h-12 w-full rounded-xl border border-[#CBD5E1] px-3 text-[16px] font-bold text-[#25282D] outline-none focus:border-[#FF8A00]"
                  />
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <button type="button" disabled={renameSaving} onClick={() => setRenameItem(null)} className="rounded-2xl border border-[#E5E7EB] bg-white py-3 font-black text-[14px] text-[#25282D]">취소</button>
                    <button type="submit" disabled={renameSaving || !cleanRenamedItem(renameItem.name)} className="rounded-2xl bg-[#FF8A00] py-3 font-black text-[14px] text-white disabled:opacity-40">{renameSaving ? "저장 중…" : "저장"}</button>
                  </div>
                </form>
              </div>
            )}
            {/* 직접 추가한 품목의 작은 메뉴 */}
            {itemMenu && (
              <div className="absolute inset-0 z-20 flex items-end justify-center">
                <div
                  className="absolute inset-0 bg-[#25282D]/45"
                  onClick={() => setItemMenu(null)}
                />
                <div className="relative w-full rounded-t-3xl bg-white p-5 pb-[max(1rem,env(safe-area-inset-bottom))]">
                  <div className="text-[16px] font-black text-[#25282D]">
                    {catalog.find((c) => c.id === itemMenu)?.name ||
                      itemNameById(itemMenu) ||
                      "품목"}
                  </div>
                  <p className="mt-1 text-[12.5px] font-bold text-[#9AA4B2]">
                    {itemMenu.startsWith("ci_") ? "직접 추가한 품목" : "품목 관리"}
                  </p>
                  <div className="mt-3 space-y-2">
                    {!customerFlow && (
                      <button
                        data-item-rename
                        onClick={() => {
                          const nm = catalog.find((c) => c.id === itemMenu)?.name || itemNameById(itemMenu) || "";
                          setRenameItem({ id: itemMenu, name: nm });
                          setItemMenu(null);
                        }}
                        className="w-full rounded-2xl border border-[#E5E7EB] bg-white py-3.5 font-black text-[14px] text-[#25282D] shadow-[0_3px_0_#F7F8F5]"
                      >
                        이름 수정
                      </button>
                    )}
                    {room && (itemMenu in room.items) && (
                      <button
                        onClick={() => {
                          const nm =
                            catalog.find((c) => c.id === itemMenu)?.name ||
                            itemNameById(itemMenu) ||
                            "품목";
                          setMoveItem({
                            id: itemMenu,
                            name: nm,
                            qty: room.items[itemMenu] || 1,
                            room: room.name,
                          });
                          setItemMenu(null);
                        }}
                        className="w-full rounded-2xl border border-[#CFE0F7] bg-white py-3.5 font-black text-[14px] text-[#2A6FD6] shadow-[0_3px_0_#EAF2FC]"
                      >
                        자리 이동
                      </button>
                    )}
                    <button
                      onClick={() => {
                        const it = catalog.find((c) => c.id === itemMenu);
                        const c = (draft.customItems || []).find((x) => x.id === itemMenu);
                        const nm = it?.name || itemNameById(itemMenu) || "품목";
                        const group = c?.subgroup || it?.sub || itemSubgroup(nm, c?.cat || "기타");
                        toast.success(
                          `${nm} · ${group}${
                            room && itemMenu in room.items ? ` · ${room.name} ${room.items[itemMenu]}개` : ""
                          }`,
                        );
                      }}
                      className="w-full rounded-2xl border border-[#E5E7EB] bg-white py-3.5 font-black text-[14px] text-[#25282D] shadow-[0_3px_0_#F7F8F5]"
                    >
                      품목정보 보기
                    </button>
                    {!customerFlow && (
                      <button
                        data-item-move-cat
                        onClick={() => {
                          const it = catalog.find((c) => c.id === itemMenu);
                          const nm = it?.name || itemNameById(itemMenu) || "품목";
                          setGroupMove({
                            id: itemMenu,
                            name: nm,
                            cat5: effectiveCat5(it || { id: itemMenu, name: nm }, itemLayout),
                            group: effectiveGroup(it || { id: itemMenu, name: nm }, itemLayout),
                          });
                          setItemMenu(null);
                        }}
                        className="w-full rounded-2xl border border-[#CFE0F7] bg-white py-3.5 font-black text-[14px] text-[#2A6FD6] shadow-[0_3px_0_#EAF2FC]"
                      >
                        분류 이동
                      </button>
                    )}
                    {itemMenu.startsWith("ci_ai_") && (
                      <button
                        onClick={() => {
                          const nm =
                            catalog.find((c) => c.id === itemMenu)?.name ||
                            itemNameById(itemMenu) ||
                            "품목";
                          setIconError(null);
                          setIconSimilar(null);
                          setIconGen({
                            name: nm,
                            kind: guessKind(nm),
                            room: room?.name || "",
                            force: true,
                          });
                          setItemMenu(null);
                        }}
                        className="w-full rounded-2xl border border-[#E5E7EB] bg-white py-3.5 font-black text-[14px] text-[#25282D] shadow-[0_3px_0_#F7F8F5]"
                      >
                        이미지 다시 만들기
                      </button>
                    )}
                    {itemMenu.startsWith("ci_") && (
                      <button
                        onClick={() => openEditItem(itemMenu)}
                        className="w-full rounded-2xl border border-[#E5E7EB] bg-white py-3.5 font-black text-[14px] text-[#25282D] shadow-[0_3px_0_#F7F8F5]"
                      >
                        품목명 수정
                      </button>
                    )}
                    <button
                      onClick={() => void toggleMenuFavorite(itemMenu)}
                      className="w-full rounded-2xl border border-[#E5E7EB] bg-white py-3.5 font-black text-[14px] text-[#25282D] shadow-[0_3px_0_#F7F8F5]"
                    >
                      {(favIds ?? frequent.map((item) => item.id)).includes(itemMenu)
                        ? "자주 담는 품목 해제"
                        : "자주 담는 품목 등록"}
                    </button>
                    {room && (room.items[itemMenu] ?? 0) > 0 && (
                      <button
                        disabled={disposalBusy}
                        onClick={() => void toggleDisposal(room.name, itemMenu)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-[#F7C5C5] bg-white py-3.5 font-black text-[14px] text-[#DC2626] shadow-[0_3px_0_#FDECEC] disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" />
                        {disposalBusy
                          ? "저장 중…"
                          : room.disposal?.[itemMenu]
                            ? "폐기 표시 해제"
                            : "폐기물로 표시"}
                      </button>
                    )}
                    <button
                      onClick={() => setConfirmCatalogDel(itemMenu)}
                      className="w-full rounded-2xl border border-[#F3C7C7] bg-white py-3.5 font-black text-[14px] text-[#D95C5C] shadow-[0_3px_0_#FBEAEA]"
                    >
                      이 품목을 목록에서 삭제
                    </button>
                    <button
                      onClick={() => setItemMenu(null)}
                      className="w-full py-3 text-[14px] font-bold text-[#94A3B8]"
                    >
                      닫기
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 분류 이동 — 대분류와 묶음을 골라 저장합니다. 새로고침 후에도 유지되고, 견적에서 고른 공간은 그대로입니다 */}
            {groupMove && (
              <div className="absolute inset-0 z-30 flex items-end justify-center">
                <div className="absolute inset-0 bg-[#25282D]/45" onClick={() => setGroupMove(null)} />
                <div className="relative max-h-[80%] w-full overflow-auto rounded-t-3xl bg-white p-5 pb-[max(1rem,env(safe-area-inset-bottom))]">
                  <div className="text-[16px] font-black text-[#25282D]">
                    「{groupMove.name}」 분류 이동
                  </div>
                  <p className="mt-1 text-[12.5px] font-bold text-[#9AA4B2]">
                    저장될 위치: {groupMove.cat5} &gt; {groupMove.group}
                  </p>
                  <div className="mt-3">
                    <div className="mb-1.5 text-[13px] font-black text-[#6B7280]">대분류</div>
                    <div className="flex flex-wrap gap-2">
                      {CATS5.map((c) => (
                        <button
                          key={c}
                          onClick={() => setGroupMove((g) => (g ? { ...g, cat5: c } : g))}
                          className={`rounded-2xl px-3 py-2 text-[13px] font-black ${
                            groupMove.cat5 === c
                              ? "bg-gradient-to-b from-[#5B93D6] to-[#3578C8] text-white shadow-[0_3px_0_#285C99]"
                              : "border border-[#E5E7EB] bg-white text-[#6B7280] shadow-[0_3px_0_#F7F8F5]"
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="mt-3">
                    <div className="mb-1.5 text-[13px] font-black text-[#6B7280]">묶음</div>
                    <div className="flex flex-wrap gap-2">
                      {[...new Set([
                        ...ITEM_FAMILIES.map((f) => f.label),
                        ...catalog.filter((i) => effectiveCat5(i, itemLayout) === groupMove.cat5).map((i) => effectiveGroup(i, itemLayout)),
                      ])].map((label) => (
                        <button
                          key={label}
                          onClick={() => setGroupMove((g) => (g ? { ...g, group: label } : g))}
                          className={`rounded-2xl px-3 py-2 text-[13px] font-black ${
                            groupMove.group === label
                              ? "bg-gradient-to-b from-[#5B93D6] to-[#3578C8] text-white shadow-[0_3px_0_#285C99]"
                              : "border border-[#E5E7EB] bg-white text-[#6B7280] shadow-[0_3px_0_#F7F8F5]"
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button
                    onClick={async () => {
                      const target = groupMove;
                      const ok = await persistItemMove({ [target.id]: { cat5: target.cat5, group: target.group } }, target.id, target.name);
                      if (!ok) return;
                      if (target.id.startsWith("ci_")) {
                        updateDraft({
                          customItems: (draft.customItems || []).map((c) =>
                            c.id === target.id
                              ? { ...c, cat: target.cat5 === "운동·레저용품" ? "운동·레저" : target.cat5, subgroup: target.group }
                              : c,
                          ),
                        });
                      }
                      setTab(target.cat5);
                      setListTab(target.cat5);
                      setGroupMove(null);
                      tap("success");
                    }}
                    className="mt-4 w-full rounded-2xl bg-gradient-to-b from-[#5B93D6] to-[#3578C8] py-3.5 text-[14px] font-black text-white shadow-[0_4px_0_#285C99] active:translate-y-[2px] active:shadow-none"
                  >
                    이 위치로 저장
                  </button>
                  <button
                    onClick={() => setGroupMove(null)}
                    className="mt-2 w-full py-3 text-[14px] font-bold text-[#94A3B8]"
                  >
                    닫기
                  </button>
                </div>
              </div>
            )}

            {/* 전체 목록에서 삭제 확인 */}
            {confirmCatalogDel && (
              <div className="absolute inset-0 z-30 flex items-center justify-center px-6">
                <div
                  className="absolute inset-0 bg-[#25282D]/45"
                  onClick={() => setConfirmCatalogDel(null)}
                />
                <div className="relative w-full max-w-[320px] rounded-3xl bg-white p-5 text-center shadow-[0_16px_40px_rgba(15,23,42,0.3)]">
                  <div className="text-[16px] font-black leading-snug text-[#25282D]">
                    「
                    {catalog.find((c) => c.id === confirmCatalogDel)?.name ||
                      itemNameById(confirmCatalogDel) ||
                      "이 품목"}
                    」을(를)
                    <br />
                    품목 목록에서 삭제하시겠습니까?
                  </div>
                  <p className="mt-2 text-[12.5px] font-bold leading-relaxed text-[#6B7280]">
                    지난 견적서에 적힌 이름과 수량은 그대로 남습니다.
                  </p>
                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={() => setConfirmCatalogDel(null)}
                      className="flex-1 rounded-2xl border border-[#E5E7EB] bg-white py-3 font-black text-[14px] text-[#6B7280] shadow-[0_3px_0_#F7F8F5]"
                    >
                      취소
                    </button>
                    <button
                      onClick={() => {
                        removeFromCatalog(confirmCatalogDel);
                        setConfirmCatalogDel(null);
                      }}
                      className="flex-1 rounded-2xl bg-gradient-to-b from-[#D95C5C] to-[#D95C5C] py-3 font-black text-[14px] text-white shadow-[0_3px_0_#A81E20]"
                    >
                      삭제
                    </button>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>
      )}

      {/* 수량을 0으로 줄이거나 뱃지의 X 를 눌렀을 때 (공간 목록·드로어 모두에서 동작) */}
      {confirmRemove && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center px-6">
          <div
            className="absolute inset-0 bg-[#25282D]/40"
            onClick={() => setConfirmRemove(null)}
          />
          <div className="relative w-full max-w-[300px] rounded-3xl bg-white p-5 text-center shadow-[0_16px_40px_rgba(15,23,42,0.3)]">
            <div className="text-[16px] font-black text-[#25282D]">
              이 품목을 공간에서 삭제할까요?
            </div>
            <p className="mt-1.5 text-[13px] font-bold text-[#6B7280]">
              「{confirmRemove.room ?? room?.name ?? ""}」의 {confirmRemove.name}
            </p>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => setConfirmRemove(null)}
                className="flex-1 rounded-2xl border border-[#E5E7EB] bg-white py-3 font-black text-[14px] text-[#6B7280] shadow-[0_3px_0_#F7F8F5]"
              >
                취소
              </button>
              <button
                onClick={() => {
                  tap("soft");
                  const target = confirmRemove.room ?? room?.name;
                  if (target) setQtyInRoom(target, confirmRemove.id, 0);
                  setConfirmRemove(null);
                }}
                className="flex-1 rounded-2xl bg-gradient-to-b from-[#D95C5C] to-[#D95C5C] py-3 font-black text-[14px] text-white shadow-[0_3px_0_#A81E20]"
              >
                삭제
              </button>
            </div>
          </div>
        </div>
      )}
      {/* 평수 변경 확인 — 담은 품목을 지키기 위해 두 번 물어봅니다 */}
      {sizeConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-6">
          <div className="absolute inset-0 bg-[#25282D]/45" onClick={() => setSizeConfirm(null)} />
          <div className="relative w-full max-w-[320px] rounded-3xl bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.3)]">
            <div className="text-center text-[16px] font-black leading-snug text-[#25282D]">
              현재 입력한 품목에 선택한 평수의 기본품목을 추가하시겠습니까?
            </div>
            <p className="mt-1.5 text-center text-[13px] font-bold text-[#6B7280]">
              기존 품목은 지우지 않고, 없는 품목만 추가합니다
            </p>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => setSizeConfirm(null)}
                className="flex-1 rounded-2xl border border-[#E5E7EB] bg-white py-3 font-black text-[14px] text-[#6B7280] shadow-[0_3px_0_#F7F8F5]"
              >
                취소
              </button>
              <button
                onClick={() => applyPreset(sizeConfirm.key, "merge")}
                className="flex-1 rounded-2xl bg-gradient-to-b from-[#5B93D6] to-[#3578C8] py-3 font-black text-[14px] text-white shadow-[0_3px_0_#285C99]"
              >
                기본품목 추가
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 품목을 다른 공간으로 옮기기 */}
      {moveItem && (moveItem.room ?? openRoom) && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center px-6">
          <div className="absolute inset-0 bg-[#25282D]/45" onClick={() => setMoveItem(null)} />
          <div className="relative w-full max-w-[320px] rounded-3xl bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.3)]">
            <div className="text-center text-[16px] font-black text-[#25282D]">
              {moveItem.name} {moveItem.qty}개를 어디로 옮길까요?
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {sizeRooms
                .filter((n) => n !== (moveItem.room ?? openRoom))
                .map((n) => (
                  <button
                    key={n}
                    onClick={() =>
                      moveItemTo(
                        moveItem.id,
                        moveItem.qty,
                        (moveItem.room ?? openRoom) as string,
                        n,
                      )
                    }
                    className="rounded-2xl border border-[#E5E7EB] bg-gradient-to-b from-white to-[#F7F8F5] py-3 font-black text-[14px] text-[#2A6FD6] shadow-[0_3px_0_#E5E7EB] active:translate-y-[2px]"
                  >
                    {n}
                  </button>
                ))}
            </div>
            <button
              onClick={() => setMoveItem(null)}
              className="mt-3 w-full rounded-2xl border border-[#E5E7EB] bg-white py-3 font-black text-[14px] text-[#6B7280]"
            >
              취소
            </button>
          </div>
        </div>
      )}

      {/* 자주 담는 품목 편집 */}
      {favEditOpen && (
        <FullScreenItemFrame level="form" title="자주 담는 품목 편집" onClose={() => { if (!favSaving) setFavEditOpen(false); }}>
          <div className="flex min-h-0 flex-1 flex-col bg-card">
            <div className="border-b border-[#F7F8F5] px-4 py-3">
              <div className="text-[17px] font-black text-[#25282D]">자주 담는 품목 편집</div>
              <div className="mt-0.5 text-[12px] font-bold text-[#6B7280]">
                등록 {favDraft.length} / {FAVORITE_LIMIT}개 · 눌러서 추가·삭제
              </div>
            </div>

            <div className="flex-1 space-y-3 overflow-auto px-4 py-3">
              {/* 등록된 품목 — 순서 변경·삭제 */}
              <div className="rounded-2xl border border-[#E5E7EB] bg-[#F8FBFF] p-3">
                <div className="text-[12.5px] font-black text-[#25282D]">등록한 품목</div>
                {favDraft.length === 0 ? (
                  <div className="py-3 text-center text-[12.5px] font-bold text-[#94A3B8]">
                    아래에서 품목을 골라 추가해 주세요
                  </div>
                ) : (
                  <div className="mt-2"><FavoriteItemGrid ids={favDraft} busy={favSaving} label={(id) => pickerItemLabel(id, catalog.find((c) => c.id === id)?.name, itemNameById(id))} onChange={setFavDraft} onRemove={toggleFav} /></div>
                )}
              </div>

              {/* 전체 품목 검색 후 추가 */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8]" />
                <input
                  value={favQuery}
                  onChange={(e) => setFavQuery(e.target.value)}
                  placeholder="전체 품목 검색 (예: 냉장고)"
                  className="w-full rounded-2xl border border-[#E5E7EB] bg-white py-3 pl-9 pr-3 text-[14px] font-bold outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-2 pb-2">
                {catalog
                  .filter((i) => (favQuery ? i.name.includes(favQuery) : true))
                  .slice(0, 120)
                  .map((it) => {
                    const on = favDraft.includes(it.id);
                    return (
                      <button
                        key={it.id}
                        onClick={() => toggleFav(it.id)}
                        className="flex min-h-11 items-center gap-1.5 rounded-2xl border pl-1.5 pr-3 text-[13px] font-black"
                        style={{
                          borderColor: on ? "#3578C8" : "#E5E7EB",
                          background: on ? "#F7F8F5" : "#FFFFFF",
                          color: on ? "#3578C8" : "#6B7280",
                        }}
                      >
                        <ItemArt id={it.id} name={it.name} size={26} />
                        {it.name}
                        {on && <Check className="h-4 w-4" />}
                      </button>
                    );
                  })}
              </div>
            </div>

            <div className="space-y-2 border-t border-[#F7F8F5] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <PrimaryButton onClick={() => void saveFav()} disabled={favSaving}>
                {favSaving ? "저장 중…" : "저장"}
              </PrimaryButton>
              <button
                onClick={() => setFavEditOpen(false)}
                disabled={favSaving}
                className="w-full rounded-2xl border border-[#E5E7EB] bg-white py-3.5 text-[14px] font-black text-[#6B7280] shadow-[0_3px_0_#F7F8F5] disabled:opacity-50"
              >
                취소
              </button>
            </div>
          </div>
        </FullScreenItemFrame>
      )}
    </MobileShell>
  );
}

// ============ Options & Storage ============
export function OptionsScreen() {
  const { draft, updateDraft, patchDraft, companyItems, catalogHidden, setScreen, setResultFrom } = useApp();
  const [addingOption, setAddingOption] = useState(false);
  const [optionNames, setOptionNames] = useState<Record<string, string>>({});
  useEffect(() => {
    let alive = true;
    getItemNameOverrides().then((result) => { if (alive && result.ok) setOptionNames(result.names); }).catch(() => {});
    return () => { alive = false; };
  }, []);
  const optionCatalog = useMemo(() => {
    const custom = mergeItemCatalog(companyItems, draft.customItems);
    return [...ITEM_CATALOG, ...custom.filter((item) => item.active !== false)]
      .filter((item) => !catalogHidden.includes(item.id) && !draft.hiddenItems.includes(item.id))
      .map((item) => ({
        id: item.id,
        name: optionNames[item.id] || draft.itemNames?.[item.id] || item.name,
        aliases: [item.name, draft.itemNames?.[item.id] || ""],
        icon: ("icon" in item && typeof item.icon === "string" ? item.icon : undefined) || icon3dFor(item.id, item.name),
      }));
  }, [companyItems, draft.customItems, draft.hiddenItems, draft.itemNames, catalogHidden, optionNames]);
  const days = useMemo(
    () => storageDays(draft.storageStart, draft.storageEnd),
    [draft.storageStart, draft.storageEnd],
  );
  const storageOn = usesStorage(draft);

  const optionsSwipe = useSwipeNav(() => setScreen("step4"), undefined);
  return (
    <MobileShell className="jp-estimate-flow jp-tone-6 jp-redesign">
      <StepHero step={6} total={6} title="옵션·보관료" pose="calculator"
        bubble="추가 작업과 추가 비용을 확인해 주세요!" onBack={() => setScreen("step4")} />
      {/* 마지막 단계: 왼쪽 밀기로는 계산·완료·발송을 진행하지 않습니다. */}
      <div className="px-4 pt-1 space-y-3 flex-1 overflow-auto pb-32" {...optionsSwipe}>
        {draft.options.length === 0 && (
          <div className="text-center text-[#6B7280] py-10 text-sm">
            추가된 옵션 품목이 없습니다. 아래에서 직접 추가해 주세요.
          </div>
        )}
        {draft.options.map((o, i) => (
          <Card key={o.id}>
            <div className="flex items-center justify-between gap-2">
              <label className="flex flex-1 items-center gap-3 text-[17px] font-black text-[#25282D]">
                <input
                  type="checkbox"
                  checked={o.enabled}
                  onChange={(e) => {
                    tap("soft");
                    updateDraft({
                      options: draft.options.map((x, j) =>
                        j === i ? { ...x, enabled: e.target.checked } : x,
                      ),
                    });
                  }}
                  className="w-5 h-5"
                />
                <OptionArt option={o} size={44} />
                {o.name}
              </label>
              <button
                onClick={() => {
                  tap("soft");
                  updateDraft({ options: draft.options.filter((_, j) => j !== i) });
                }}
                className="p-2 text-[#D95C5C]"
                aria-label="옵션 삭제"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            {o.enabled && (
              <div className="mt-3 space-y-2">
                <MoneyInput
                  value={o.price}
                  step={10000}
                  placeholder="추가 금액 입력"
                  normalize={roundUpOptionPrice}
                  onChange={(n) =>
                    updateDraft({
                      options: draft.options.map((x, j) => (j === i ? { ...x, price: n } : x)),
                    })
                  }
                />

                <label className="flex items-center gap-2 text-sm font-semibold text-[#25282D]">
                  <input
                    type="checkbox"
                    className="w-5 h-5"
                    checked={o.separate}
                    onChange={(e) => {
                      tap("soft");
                      updateDraft({
                        options: draft.options.map((x, j) =>
                          j === i ? { ...x, separate: e.target.checked } : x,
                        ),
                      });
                    }}
                  />
                  별도 (견적 합계에서 제외)
                </label>
              </div>
            )}
          </Card>
        ))}
        <Button
          variant="outline"
          onClick={() => setAddingOption(true)}
          className="h-auto w-full py-4 border-2 border-dashed border-ring text-foreground font-bold gap-2"
        >
          <Plus className="w-5 h-5" /> 옵션 품목 직접 추가
        </Button>
        {addingOption && <OptionAddDialog catalog={optionCatalog} onClose={() => setAddingOption(false)}
          onAdd={(option) => { patchDraft((current) => ({ options: [...current.options, option] })); tap("soft"); }} />}
        <Card className="space-y-2">
          <div className="font-bold">특약사항</div>
          <textarea
            value={draft.specialTerms}
            onChange={(e) => updateDraft({ specialTerms: e.target.value })}
            placeholder="예) 사다리차 사용료 별도, 주차 공간 확보 필요, 폐기물 처리 미포함 등"
            rows={4}
            className="w-full px-4 py-3 rounded-xl border border-[#E5E7EB] bg-gradient-to-b from-[#F8FAFD] to-white text-base shadow-[inset_0_2px_4px_rgba(15,23,42,0.06)] focus:outline-none focus:border-[#3578C8] resize-none"
          />
        </Card>

        {storageOn && (
          <Card className="space-y-3">
            <div className="font-bold">보관 정보</div>
            <Field label="보관 시작일">
              <TextInput
                type="date"
                value={draft.storageStart}
                onChange={(e) => updateDraft({ storageStart: e.target.value })}
              />
            </Field>
            <Field label="보관 종료일">
              <TextInput
                type="date"
                value={draft.storageEnd}
                onChange={(e) => updateDraft({ storageEnd: e.target.value })}
              />
            </Field>
            <Field label="하루 보관료">
              <MoneyInput
                value={draft.storageDaily}
                onChange={(n) => updateDraft({ storageDaily: n })}
                step={1000}
              />
            </Field>
            {days < 0 ? (
              <div className="text-sm font-semibold text-[#D95C5C]">
                보관 종료일이 시작일보다 빠릅니다. 날짜를 다시 확인해 주세요.
              </div>
            ) : (
              <div className="text-sm">
                보관 일수: <b>{days}일</b> · 하루 {won(draft.storageDaily)} · 총 보관료:{" "}
                <b className="text-[#25282D]">{won(Math.max(0, days) * draft.storageDaily)}</b>
              </div>
            )}
            {draft.storageDeferred === true && (
              <label className="flex items-start gap-2 text-sm font-semibold">
                <input type="checkbox" className="mt-0.5 h-5 w-5" checked={draft.storageEndConfirmed === true} disabled={!draft.storageStart || !draft.storageEnd || days < 0}
                  onChange={(e) => updateDraft({ storageEndConfirmed: e.target.checked })} />
                <span>실제 보관 종료일 확정 — 보관료를 최종 잔금 정산에 포함합니다{draft.storageEndConfirmed === true ? "" : " (확정 전: 보관료 별도 · 보관 종료 후 정산)"}</span>
              </label>
            )}
          </Card>
        )}
      </div>
      <BottomButtonBar>
        <PrimaryButton
          onClick={() => {
            setResultFrom("options");
            setScreen("result");
          }}
        >
          견적 계산 보기
        </PrimaryButton>
      </BottomButtonBar>
    </MobileShell>
  );
}

// ============ Result ============
export function Result() {
  const { draft, setScreen, saveDraft, commitSavedSheet, updateDraft, estimates, finishToHome, resultFrom } =
    useApp();
  /**
   * 견적 상세 상단 뒤로가기 화살표를 누르면 6단계(옵션)로 돌아갑니다.
   * 이후 각 화면의 뒤로가기가 5→4→3→2→1→홈 순으로 이어집니다.
   */
  const backTo = (resultFrom as Screen) || "history";
  const { blocked: entBlocked, entitlement: sendEnt, refresh: refreshEnt } = useEntitlement();
  const smsBlocked = entBlocked;
  const smsBlockMessage = TRIAL_EXPIRED_MESSAGE;
  /** 「견적 완료 · 처음으로」 진행 중 — 두 번 눌려도 한 번만 실행됩니다 */
  const [finishing, setFinishing] = useState(false);
  const [finishError, setFinishError] = useState<string | null>(null);
  /** 하단 「견적 완료」 버튼 저장 진행 중 — 중복 저장을 막습니다 */
  const [completing, setCompleting] = useState(false);
  const [detail, setDetail] = useState(false);
  const [detailEdit, setDetailEdit] = useState(false);
  const [edit, setEdit] = useState(false);
  // 문자발송은 견적서 상세 화면의 「견적서 문자발송」 버튼에서만 실행합니다.
  /** 종이 견적서 화면 */
  const [sheetOpen, setSheetOpen] = useState(false);
  /** 견적서를 열면 먼저 보이는 고객용 표지 화면 (표는 「견적서 보기」에서만) */
  const [sheetEdit, setSheetEdit] = useState(false);
  const [confirmSheet, setConfirmSheet] = useState(false);
  /** 카카오톡 직원 공유 확인창 */
  const [staffShareOpen, setStaffShareOpen] = useState(false);
  const [staffSharing, setStaffSharing] = useState(false);
  const [shareContacts, setShareContacts] = useState<WorkerContact[]>([]);
  const [staffExpires, setStaffExpires] = useState<string | null>(null);
  const [staffPreparedUrl, setStaffPreparedUrl] = useState<string | null>(null);
  const [staffPrepareError, setStaffPrepareError] = useState<string | null>(null);
  /** 기본 업체 정보 저장 중 */
  const [savingDefaults, setSavingDefaults] = useState(false);
  /** 설정에 저장한 상호명 — 견적서 머리글 업체명으로 씁니다(과거 확정 견적은 건드리지 않음) */
  const [sheetCompanyName, setSheetCompanyName] = useState("");
  /** 인쇄용 견적서 서명란 — 설정의 대표자명과 본인 업체 도장 */
  const [sheetOwnerName, setSheetOwnerName] = useState("");
  const [sheetStampUrl, setSheetStampUrl] = useState<string | null>(null);
  const printRef = useRef<HTMLDivElement>(null);

  /**
   * 저장해 둔 기본 업체 정보(담당자·계좌)를 자동으로 채웁니다.
   * 이미 확정하거나 발송한 견적서, 그리고 이미 값이 있는 칸은 그대로 둡니다.
   */
  const defaultsFilled = useRef(false);
  useEffect(() => {
    if (defaultsFilled.current) return;
    let alive = true;
    getCompanyDefaults()
      .then((r) => {
        if (!alive || !r.ok) return;
        defaultsFilled.current = true;
        const d = r.data;
        // 상호명은 확정 여부와 관계없이 설정의 현재 값을 바로 반영합니다.
        setSheetCompanyName(d.companyName.trim());
        setSheetOwnerName(d.ownerName.trim());
        if (d.stampPath) void stampSignedUrl(d.stampPath, 3600).then((url) => { if (alive) setSheetStampUrl(url); });
        // 확정·발송된 견적의 나머지 스냅샷 값은 변경하지 않습니다.
        if (draft.sheetConfirmedAt || draft.termsSentAt) return;
        const patch: Record<string, string> = {};
        // 담당자·연락처가 비어 있으면 설정의 담당자→대표자명, 담당자연락처→업체 연락처 순으로 채웁니다.
        if (!draft.staffName?.trim() && (d.staffName || d.ownerName))
          patch.staffName = d.staffName || d.ownerName;
        if (!draft.staffPhone?.trim() && (d.staffPhone || d.phone))
          patch.staffPhone = d.staffPhone || d.phone;
        if (!draft.bankName?.trim() && d.bankName) patch.bankName = d.bankName;
        if (!draft.bankAccount?.trim() && d.bankAccount) patch.bankAccount = d.bankAccount;
        if (!draft.bankHolder?.trim() && d.bankHolder) patch.bankHolder = d.bankHolder;
        if (Object.keys(patch).length) updateDraft(patch);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.id]);

  /** 수정한 업체 정보를 다음 견적서에도 쓰도록 저장합니다 */
  const persistCompanyDefaults = async () => {
    setSavingDefaults(true);
    try {
      const r = await saveCompanyDefaults({
        data: {
          staffName: draft.staffName ?? "",
          staffPhone: draft.staffPhone ?? "",
          bankName: draft.bankName ?? "",
          bankAccount: draft.bankAccount ?? "",
          bankHolder: draft.bankHolder ?? "",
        },
      });
      if (!r.ok) {
        toast.error("업체 정보를 저장하지 못했습니다", {
          description: r.error ?? "알 수 없는 오류",
        });
        return;
      }
      toast.success("담당자·계좌 정보를 기본값으로 저장했습니다");
    } catch (err) {
      console.error("[companyDefaults]", err);
      toast.error("업체 정보 저장 중 오류가 발생했습니다", {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setSavingDefaults(false);
    }
  };

  /** 캡처할 견적서 영역 */
  const sheetRef = useRef<HTMLDivElement>(null);
  /** 이 견적의 약관 발송·동의 상태 (읽기 전용 — 업체가 대신 동의할 수 없습니다) */
  const [termsStatus, setTermsStatus] = useState<TermsStatusRow | null>(null);
  const [termsLoading, setTermsLoading] = useState(true);
  const termsRequest = useRef<string | null>(null);
  const termsGeneration = useRef(0);
  const termsEstimateId = useRef(draft.id);
  termsEstimateId.current = draft.id;
  const loadTermsStatus = (force = false) => {
    const id = draft.id;
    if (!force && termsRequest.current === id) return;
    const generation = ++termsGeneration.current;
    termsRequest.current = id;
    if (!termsStatus) setTermsLoading(true);
    getTermsStatuses({ data: { estimateId: id } })
      .then((r) => {
        if (!r.ok || termsEstimateId.current !== id || generation !== termsGeneration.current) return;
        // 같은 견적을 여러 차수로 보냈으면 가장 최근 것을 봅니다
        setTermsStatus(r.rows[0] ?? null);
      })
      .catch(() => {})
      .finally(() => { if (termsRequest.current === id) termsRequest.current = null; if (termsEstimateId.current === id) setTermsLoading(false); });
  };
  useEffect(() => {
    let alive = true;
    const generation = ++termsGeneration.current;
    setTermsLoading(true);
    getTermsStatuses({ data: { estimateId: draft.id } })
      .then((r) => {
        if (alive && generation === termsGeneration.current && r.ok) setTermsStatus(r.rows[0] ?? null);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setTermsLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [draft.id]);
  // 입금 확인·금액 조정 뒤 서버의 최신 확인 입금액으로 견적서를 다시 그립니다
  useEffect(() => {
    const reload = () => loadTermsStatus(true);
    window.addEventListener("jimpick:payment-updated", reload);
    return () => window.removeEventListener("jimpick:payment-updated", reload);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.id]);

  /** 예약금 입금이 DB에서 확인된 계약인지 (취소 계약 제외) */
  const depositConfirmed =
    !!termsStatus &&
    !termsStatus.contractCancelled &&
    ["deposit_paid", "partial", "completed"].includes(normalizePaymentStatus(termsStatus.paymentStatus));
  useEffect(() => {
    if (!depositConfirmed && staffShareOpen) setStaffShareOpen(false);
  }, [depositConfirmed, staffShareOpen]);
  // 다른 화면에서 입금 확인을 바꾸고 돌아오면 다시 확인합니다
  useEffect(() => {
    const onFocus = () => { if (document.visibilityState === "visible") loadTermsStatus(); };
    document.addEventListener("visibilitychange", onFocus);
    return () => document.removeEventListener("visibilitychange", onFocus);
  }, [draft.id]);

  /** 약관 미리보기(요약)·전체보기 펼침 */
  const [termsPreviewOpen, setTermsPreviewOpen] = useState(false);
  const [termsFullOpen, setTermsFullOpen] = useState(false);

  /** 문자 발송 상태 */
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<EdgeSmsResult | null>(null);
  /** 발송에 필요한데 아직 비어 있는 항목 */
  const [missingFields, setMissingFields] = useState<MissingField[]>([]);
  /** 고객 화면 미리보기 열림 */
  const [customerPreview, setCustomerPreview] = useState(false);
  /** 이미 보낸 견적서 — 다시 보낼지 물어봅니다 */
  const [askResend, setAskResend] = useState(false);
  const smsLock = useRef(false);
  const smsOpenedAt = useRef<number | null>(null);

  /**
   * 실제 발송 — 같은 버튼을 여러 번 눌러도 한 번만 나갑니다.
   *
   * 1) 보내는 순간의 견적서를 서버에 먼저 올립니다 (고객이 볼 원본).
   * 2) 앱은 「어느 견적서인지」만 알려 줍니다.
   *    받는 번호·금액·문자 내용은 서버가 견적서에서 직접 읽어 만듭니다.
   */
  const doSendSms = async (opts?: { resend?: boolean }) => {
    // 빠른 연속 클릭에도 문자 앱이 한 번만 열리도록 동기 잠금 + 2초 재열기 방지
    if (sending || smsLock.current) return;
    if (smsOpenedAt.current && Date.now() - smsOpenedAt.current < 2000) return;
    smsLock.current = true;
    try { await doSendSmsInner(opts); } finally { smsLock.current = false; }
  };
  const doSendSmsInner = async (opts?: { resend?: boolean }) => {
    if (smsBlocked) {
      setSendResult({ ok: false, error: smsBlockMessage });
      return;
    }
    const planError = storagePaymentPlanError(total, plannedDeposit(total, draft.depositOverride), usesStorage(draft) ? draft.plannedInterim ?? 0 : 0);
    if (planError) { setSendResult({ ok: false, error: planError }); return; }
    // 필수 데이터 검사 — 하나라도 비어 있으면 발송하지 않습니다
    const check = checkSendable(draft, total);
    setMissingFields(check.missing);
    if (!check.ok) {
      setAskResend(false);
      setSendResult({
        ok: false,
        error: "발송에 필요한 정보가 부족합니다.",
      });
      return;
    }
    setMissingFields([]);
    setAskResend(false);
    setSending(true);
    setSendResult(null);
    // 발송 중에는 앱 업데이트 새로고침을 미룹니다 (작업 내용 보호)
    (window as unknown as { __jimpickBusy?: boolean }).__jimpickBusy = true;
    try {
      // 0) 계정 세션이 있는지 먼저 봅니다.
      //    화면에 로그인으로 보여도 계정 세션이 없으면 서버가 막습니다.
      if (!(await hasSession())) {
        setSendResult({
          ok: false,
          needLogin: true,
          error:
            "계정 로그인이 필요합니다. 로그인 화면에서 사장님 계정으로 로그인한 뒤 다시 보내 주세요.",
        });
        setSending(false);
        return;
      }

      // Use the exact token accepted by the server, including collision recovery.
      let publishedToken = shareToken();
      // 고객에게 공유하는 값과 작성본에 남길 견적서 원본을 하나의 값으로 만듭니다
      const sendSnap = {
        sheetNo: draft.sheetNo ?? "",
        version: draft.sheetVersion ?? 1,
        confirmedAt: draft.sheetConfirmedAt || Date.now(),
        total,
        parts,
        rooms: sheetRooms,
      };
      // 고객 공유 자료 — 작성 카드에 보이는 이름·그림을 품목별로 고정하고 선택한 품목만 담습니다.
      const sharedJson = serializeSharedSnapshot({
        draft: { ...draft, total, deposit: plannedDeposit(total, draft.depositOverride), sheetConfirmedAt: sendSnap.confirmedAt, sheetSnapshot: sendSnap },
        rooms: sendSnap.rooms.map((room) => ({ ...room, items: room.items.map((it) => ({ ...it, icon: icon3dFor(it.id, it.name) })) })),
        parts: sendSnap.parts,
        total: sendSnap.total,
      } as never, builtinItemOf);
      if (!sharedJson) {
        setSendResult({ ok: false, error: "견적서 자료가 너무 커서 보낼 수 없습니다. 품목 수를 줄인 뒤 다시 시도해 주세요." });
        setSending(false);
        return;
      }
      // 1) 견적서를 서버에 올려 둡니다. 이것이 있어야 고객이 링크를 열 수 있습니다.
      try {
        const pub = await publishEstimateTerms({
          data: {
            estimateId: draft.id,
            sheetNo: draft.sheetNo ?? undefined,
            sheetVersion: draft.sheetVersion ?? 1,
            customerName: draft.customerName ?? "",
            moveDate: draft.moveDate ?? undefined,
            total,
            contactPhone: draft.phone ?? undefined,
            companyPhone: draft.staffPhone ?? undefined,
            termsName: TERMS_NAME,
            termsVersion: TERMS_VERSION,
            termsEffectiveAt: TERMS_EFFECTIVE_AT,
            accessToken: publishedToken,
            sheetSnapshot: sharedJson,
          },
        });
        if (!pub.ok) {
          setSendResult({
            ok: false,
            error: pub.error ?? "견적서를 서버에 올리지 못했습니다. 잠시 후 다시 시도해 주세요.",
          });
          setSending(false);
          return;
        }
        if (!pub.accessToken) throw new Error("고객 링크 저장을 확인하지 못했습니다. 다시 시도해 주세요.");
        publishedToken = pub.accessToken;
        updateDraft({ shareToken: publishedToken, shareTokenVersion: draft.sheetVersion ?? 1, sheetConfirmedAt: sendSnap.confirmedAt, sheetSnapshot: sendSnap });
        saveDraft();
      } catch (e) {
        setSendResult({
          ok: false,
          error:
            e instanceof Error && /로그인|auth/i.test(e.message)
              ? "로그인이 필요합니다. 설정 화면에서 계정 로그인을 한 뒤 다시 시도해 주세요."
              : "견적서를 서버에 올리지 못해 발송하지 않았습니다.",
        });
        setSending(false);
        return;
      }

      // 2) 휴대전화 기본 문자 앱을 엽니다 (알리고·서버 발송 없음).
      //    보내기는 사장님이 문자 앱에서 직접 누르므로, 여기서는 발송 완료로 저장하지 않습니다.
      const body = estimateSmsText({
        customerName: draft.customerName ?? "",
        movingDate: formatMoveDateTime(draft.moveDate, draft.moveTime),
        totalAmount: total,
        secureUrl: publicUrl(`/share/${draft.id}?t=${encodeURIComponent(publishedToken)}`),
      });
      if (!hasSmsApp()) {
        await navigator.clipboard.writeText(`${draft.phone ?? ""}\n\n${body}`);
        setSendResult({ ok: true, message: "받는 번호와 문자 내용을 복사했습니다. 직접 보내 주세요." });
        return;
      }
      window.location.href = intakeSmsHref(draft.phone ?? "", body);
      smsOpenedAt.current = Date.now();
      setSendResult({ ok: true, message: "문자 앱을 열었습니다. 내용과 받는 번호를 확인하고 직접 보내 주세요." });
      void opts;
    } catch (e) {
      setSendResult({
        ok: false,
        error: e instanceof Error ? e.message : "문자 발송에 실패했습니다.",
      });
    } finally {
      setSending(false);
      (window as unknown as { __jimpickBusy?: boolean }).__jimpickBusy = false;
      // 서버에 기록된 실제 사용 건수를 다시 읽어 화면 숫자를 맞춥니다.
      void refreshEnt();
    }
  };

  /**
   * 「견적 완료 · 처음으로」
   * 서버에 실제로 저장된 견적인지 확인한 뒤에만 첫 화면으로 갑니다.
   * 저장된 고객정보·견적서·품목·발송내역은 지우지 않습니다.
   */
  /** 품목·차량이 하나도 없고 금액이 0원이면 견적 완료를 막습니다 */
  const emptyEstimateBlocked = () => {
    if ((draft.truck35t ?? 0) > 0 && draft.truck35Price == null && draft.transportOverride == null) {
      toast.error("3.5톤 차량의 운송료를 입력해 주세요."); return true;
    }
    const planError = storagePaymentPlanError(total, plannedDeposit(total, draft.depositOverride), usesStorage(draft) ? draft.plannedInterim ?? 0 : 0);
    if (planError) { toast.error(planError); return true; }
    const itemQty = (draft.rooms ?? []).reduce(
      (n, r) => n + Object.values(r.items ?? {}).reduce((m, q) => m + (Number(q) || 0), 0),
      0,
    );
    const trucks = (Number(draft.truck1t) || 0) + (Number(draft.truck35t) || 0) + (Number(draft.truck5t) || 0);
    if (itemQty === 0 && trucks === 0 && (Number(total) || 0) <= 0) {
      toast.error("품목과 차량이 없고 금액이 0원이라 견적을 완료할 수 없습니다. 4단계에서 품목을, 5단계에서 차량을 넣어 주세요.");
      return true;
    }
    return false;
  };

  const finishAndGoHome = async () => {
    if (finishing) return;
    if (emptyEstimateBlocked()) return;
    setFinishing(true);
    setFinishError(null);
    try {
      const r = await getTermsStatuses({ data: { estimateId: draft.id } });
      const saved = r.ok && (r.rows ?? []).some((row) => row.estimateId === draft.id);
      if (!saved) {
        setFinishError(
          r.ok
            ? "이 견적이 서버에 저장된 기록을 찾지 못했습니다. 「견적서 문자발송」으로 견적서를 올린 뒤 다시 눌러 주세요."
            : "서버 저장 상태를 확인하지 못했습니다. 인터넷 연결을 확인한 뒤 다시 눌러 주세요.",
        );
        return;
      }
      const final = await saveEstimateDraft({ data: { estimateId: draft.id, payload: JSON.stringify({ ...draft, total, ...(adjust ? { totalOverride: total } : {}) }), revision: nextRevision(), finalSave: true } });
      if (!final.ok || final.stale || !final.payload) throw new Error(final.error || "견적 완료 상태를 저장하지 못했습니다.");
      commitSavedSheet(JSON.parse(final.payload) as Estimate);
      await reloadIntakeRequests();
      window.dispatchEvent(new Event("jimpick:payment-updated"));
      setConfirmSheet(false);
      setSheetOpen(false);
      finishToHome();
    } catch (e) {
      setFinishError(e instanceof Error ? e.message : "서버 저장 상태를 확인하지 못했습니다.");
    } finally {
      setFinishing(false);
    }
  };

  /** 문자발송이 실패했을 때만 쓰는 버튼 — 기기에 저장한 뒤 첫 화면으로 */
  const saveAndGoHome = () => {
    if (finishing) return;
    setFinishing(true);
    saveDraft();
    setConfirmSheet(false);
    setSheetOpen(false);
    finishToHome();
  };

  /** 저장 중에는 버튼을 잠급니다 */
  const [exporting, setExporting] = useState<"pdf" | "png" | null>(null);

  /** A4 인쇄 — 대화상자에서 「PDF로 저장」을 고르면 파일이 됩니다 */
  const exportSheet = async () => {
    const el = printRef.current;
    if (!el) {
      toast.error("견적서를 먼저 열어 주세요");
      return;
    }
    if (exporting) return;
    if (entBlocked) {
      toast.error(TRIAL_EXPIRED_MESSAGE);
      return;
    }
    setExporting("pdf");
    try {
      // 설정에서 방금 바꾼 상호·대표자·도장도 반영되도록 인쇄 직전에 한 번 더 읽습니다(실패하면 화면 값 그대로).
      try {
        const r = await getCompanyDefaults();
        if (r.ok) {
          setSheetCompanyName(r.data.companyName.trim());
          setSheetOwnerName(r.data.ownerName.trim());
          setSheetStampUrl(r.data.stampPath ? await stampSignedUrl(r.data.stampPath, 3600) : null);
          await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
        }
      } catch { /* 화면에 있는 값으로 인쇄합니다 */ }
      await printSheet(el, { title: printFileName(sheetCompanyName, draft.customerName ?? "", draft.moveDate) });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "인쇄를 열지 못했습니다");
    } finally {
      setExporting(null);
    }
  };

  /** 견적서를 처음 열 때 견적번호를 붙입니다 (한 번 붙으면 바뀌지 않습니다) */
  const openSheet = () => {
    tap("soft");
    if (!draft.sheetNo) {
      updateDraft({
        sheetNo: makeSheetNo(estimates),
        sheetVersion: draft.sheetVersion ?? 1,
      });
    }
    setSheetOpen(true);
  };

  /**
   * 하단 「견적 완료」 — 현재 견적을 서버(Supabase estimate_drafts)에 실제로 저장한 뒤
   * 저장이 성공한 경우에만 완료 처리(로컬 저장)하고 견적 목록으로 이동합니다.
   *  · 저장/완료 처리 중에는 버튼을 잠가 중복 저장을 막습니다.
   *  · 저장에 실패하면 완료로 표시하지 않고, 입력 내용을 그대로 둔 채 오류를 한글로 보여 주고
   *    다시 시도할 수 있게 합니다.
   */
  const completeEstimate = async () => {
    if (completing) return;
    if (emptyEstimateBlocked()) return;
    setCompleting(true);
    try {
      // 저장 순번(revision)은 자동 임시저장과 같은 방식으로 올려, 최신 값이 반영되게 합니다.
      let rev = 0;
      try {
        rev = Number(localStorage.getItem("jimpick.draft.revision") || 0) || 0;
      } catch {
        /* 저장할 수 없는 브라우저는 시간값을 씁니다 */
      }
      const revision = Math.max(rev + 1, Math.floor(Date.now() / 1000));
      try {
        localStorage.setItem("jimpick.draft.revision", String(revision));
      } catch {
        /* 무시 */
      }

      const r = await saveEstimateDraft({
        data: { estimateId: draft.id, payload: JSON.stringify({ ...draft, total, ...(adjust ? { totalOverride: total } : {}), status: "완료" }), revision: nextRevision(), finalSave: true },
      });
      if (!r?.ok || r.stale || !r.payload) {
        throw new Error(r?.error || "서버 저장에 실패했습니다.");
      }

      // 서버 저장이 성공한 경우에만 완료 상태로 저장(로컬 목록에 반영)합니다.
      commitSavedSheet(JSON.parse(r.payload) as Estimate);
      await reloadIntakeRequests();
      window.dispatchEvent(new Event("jimpick:payment-updated"));
      tap("success");
      toast.success("견적이 저장되었습니다");
      setScreen("history");
    } catch (e) {
      // 실패 시: 완료로 표시하지 않고, 입력 내용은 그대로 두며, 실제 오류를 한글로 보여 줍니다.
      toast.error(
        e instanceof Error && e.message
          ? `저장에 실패했습니다: ${e.message}`
          : "저장에 실패했습니다. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.",
      );
    } finally {
      setCompleting(false);
    }
  };

  // 종이 견적서를 연 동안에는 휴대폰·브라우저 뒤로가기가 목록으로 바로 나가지 않고
  // 견적 요약 화면으로 먼저 돌아가도록, 기록을 하나 쌓고 뒤로가기를 소비해 시트만 닫습니다.
  useEffect(() => {
    if (!sheetOpen) return;
    try {
      window.history.pushState({ jpScreen: "result", jpSheet: true }, "");
    } catch {
      /* 기록을 못 쌓아도 화면 이동은 그대로 합니다 */
    }
    const onPop = () => {
      setSheetOpen(false);
      setSheetEdit(false);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [sheetOpen]);

  /** 공간별 품목 — 담긴 방만, 담긴 순서대로 */
  const sheetRooms: SheetRoom[] = sheetRoomsOf(draft);
  const persistSheetDraft = useServerFn(saveEditedSheet);
  const sheetSaveLock = useRef(false);
  const sheetDraftRef = useRef(draft);
  sheetDraftRef.current = draft;
  const saveInlineSheet = async (patch: Partial<Estimate>) => {
    if (sheetSaveLock.current) throw new Error('저장 중입니다. 잠시 후 다시 시도해 주세요.');
    sheetSaveLock.current = true;
    try {
      const routeEdited = "distanceKm" in patch || "durationMin" in patch;
      const merged = { ...sheetDraftRef.current, ...patch };
      const next = editedSheet(sheetDraftRef.current, routeEdited ? { ...patch, routeManualKey: routeCoordKey(merged) } : patch);
      const revision = nextRevision();
      const saved = await persistSheetDraft({ data: { estimateId: next.id, payload: JSON.stringify(next), revision } });
      const committed = JSON.parse(saved.payload) as Estimate;
      sheetDraftRef.current = committed;
      commitSavedSheet(committed);
      window.dispatchEvent(new Event('jimpick:payment-updated'));
    } finally { sheetSaveLock.current = false; }
  };

  const [adjust, setAdjust] = useState(0);
  const calc = calcEstimate(draft);
  const total = calc.total + adjust;
  const parts = adjust ? [...calc.parts, { label: "할인·조정", amount: adjust }] : calc.parts;
  const extraLabels = new Set((draft.extraCharges ?? []).map((x) => x.label || "추가 항목"));
  // 사다리차·옵션·보관료는 따로 더해지는 항목이라 「기본 운송료」에서 뺍니다
  const transportAuto = calc.parts
    .filter(
      (p) =>
        p.label !== "옵션 비용" &&
        p.label !== "부가세 별도" &&
        p.label !== "보관료" &&
        p.label !== "사다리차 비용" &&
        !extraLabels.has(p.label),
    )
    .reduce((s, p) => s + p.amount, 0);

  useEffect(() => {
    const dep = plannedDeposit(total, draft.depositOverride);
    if (draft.total !== total || draft.deposit !== dep) updateDraft({ total, deposit: dep });
  }, [total, draft.total, draft.deposit, draft.depositOverride, updateDraft]);

  // History and customer totals change only after an explicit successful save.
  /** 확인창에 보여 줄 문자 미리보기 (서버가 만드는 내용과 같은 형식입니다) */
  const smsPreview = [
    `${draft.customerName || "고객"} 고객님, 요청하신 이사 견적서가 도착했습니다.`,
    "아래 링크에서 견적서와 표준약관을 확인해 주세요.",
    ...(draft.staffPhone?.trim() ? ["", `문의: ${draft.staffPhone.trim()}`] : []),
  ].join("\n");

  /**
   * 고객용 보안 토큰.
   * 견적번호를 그대로 쓰면 다른 사람이 주소를 바꿔 볼 수 있으므로
   * 무작위 값을 한 번 만들어 두고 계속 씁니다.
   * 견적서를 고쳐 차수가 올라가면 새 토큰을 만듭니다.
   */
  const shareToken = () => {
    const v = draft.sheetVersion ?? 1;
    if (draft.shareToken && draft.shareTokenVersion === v) return draft.shareToken;
    const buf = new Uint8Array(16);
    if (typeof crypto !== "undefined" && crypto.getRandomValues) crypto.getRandomValues(buf);
    const token = Array.from(buf, (b) => b.toString(16).padStart(2, "0")).join("");
    updateDraft({ shareToken: token, shareTokenVersion: v });
    return token;
  };
  /** 고객이 열어 볼 견적서·약관 주소 */
  const shareUrl = () =>
    false
      ? ""
      : publicUrl(`/share/${draft.id}?t=${encodeURIComponent(shareToken())}`);

  /** 고객에게 보낼 견적 문자 — 화면의 「이사 정보」와 같은 내용으로 채웁니다 */
  const estimateMessage = () =>
    buildEstimateMessage({
      shareUrl: shareUrl(),
      customerName: draft.customerName,
      phone: draft.phone,
      moveDateText: formatMoveDateTime(draft.moveDate, draft.moveTime),
      moveType: draft.moveType,
      fromAddress: `${draft.fromAddress} ${draft.fromDetail || ""}`.trim(),
      toAddress: `${draft.toAddress} ${draft.toDetail || ""}`.trim(),
      distanceKm: routeDistance(draft),
      durationMin: routeDuration(draft),
      workEnv: String(draft.workEnv),
      fromEnvText: sideConditionText(draft, "from"),
      toEnvText: sideConditionText(draft, "to"),
      fromFloor: draft.fromFloor,
      toFloor: draft.toFloor,
      truck1t: draft.truck1t,
      truck35t: draft.truck35t ?? 0,
      truck5t: draft.truck5t,
      ladder: draft.ladder,
      ladderWhere:
        draft.ladderFrom || draft.ladderTo
          ? `${[draft.ladderFrom && "출발지", draft.ladderTo && "도착지"]
              .filter(Boolean)
              .join("·")}${
              isLadderSeparate(draft, "from") || isLadderSeparate(draft, "to")
                ? ` · 별도(${[isLadderSeparate(draft, "from") && "출발지", isLadderSeparate(draft, "to") && "도착지"].filter(Boolean).join("·")} 견적금액 미포함)`
                : ""
            }`
          : undefined,
      workers: draft.workers,
      kitchenStaff: draft.kitchenStaff,
      storageText: usesStorage(draft)
        ? `보관: ${draft.storageStart || "-"} ~ ${draft.storageEnd || "-"} (${Math.max(
            0,
            storageDays(draft.storageStart, draft.storageEnd),
          )}일 · 하루 ${won(draft.storageDaily)})`
        : undefined,
      options: draft.options
        .filter((o) => o.enabled)
        .map((o) => `${o.name} · ${o.separate ? "별도" : won(roundUpOptionPrice(o.price))}`),

      memo: draft.memo || undefined,
      totalText: won(total),
    });

  /** 직원용 업무 지시서 내용 (금액·계좌·약관 없음) */
  const staffSnapshot = (): StaffSheetSnapshot => ({
    sheetNo: draft.sheetNo ?? "",
    customerName: draft.customerName ?? "",
    customerPhone: draft.phone ?? "",
    moveDate: draft.moveDate ?? "",
    moveTime: draft.moveTime ?? "",
    moveType: String(draft.moveType ?? ""),
    sizeTab: draft.sizeTab ?? "",
    toSizeTab: draft.toSizeTab ?? "",
    companyName: sheetCompanyName,
    fromAddress: draft.fromAddress ?? "",
    fromDetail: draft.fromDetail ?? "",
    toAddress: draft.toAddress ?? "",
    toDetail: draft.toDetail ?? "",
    fromX: draft.fromX ?? null,
    fromY: draft.fromY ?? null,
    toX: draft.toX ?? null,
    toY: draft.toY ?? null,
    fromFloor: draft.fromFloor ?? 0,
    toFloor: draft.toFloor ?? 0,
    workEnv: String(draft.workEnv ?? ""),
    fromEnv: sideConditionText(draft, "from"),
    toEnv: sideConditionText(draft, "to"),
    specialTerms: draft.specialTerms ?? "",
    truckText: [
      draft.truck5t > 0 ? `5톤 트럭 ${draft.truck5t}대` : "",
      (draft.truck35t ?? 0) > 0 ? `3.5톤 트럭 ${draft.truck35t}대` : "",
      draft.truck1t > 0 ? `1톤 트럭 ${draft.truck1t}대` : "",
      draft.ladder > 0 ? `사다리차 ${draft.ladder}대` : "",
    ]
      .filter(Boolean)
      .join(" · "),
    distanceKm: draft.distanceKm ?? 0,
    durationMin: draft.durationMin ?? 0,
    routeManualKey: draft.routeManualKey ?? null,
    ...staffSheetDetails(draft, sheetRooms),
    note: [draft.memo, draft.sheetNote].filter(Boolean).join("\n"),
    staffName: draft.staffName ?? "",
    staffPhone: draft.staffPhone ?? "",
  });

  /** 공유 버튼을 누른 시점의 실제 견적정보로 만든 카카오톡 본문 (금액·계좌·약관 제외) */
  const staffKakaoLines = (url?: string): string[] =>
    buildStaffKakaoLines({
      customerName: draft.customerName ?? "",
      customerPhone: draft.phone ?? "",
      moveDateText: formatMoveDateTime(draft.moveDate, draft.moveTime),
      moveType: String(draft.moveType ?? ""),
      sizeTab: draft.sizeTab ?? "",
      fromAddress: `${draft.fromAddress ?? ""} ${draft.fromDetail ?? ""}`.trim(),
      fromEnv: sideConditionText(draft, "from"),
      toAddress: `${draft.toAddress ?? ""} ${draft.toDetail ?? ""}`.trim(),
      toEnv: sideConditionText(draft, "to"),
      distanceKm: routeDistance(draft) ?? undefined,
      durationMin: routeDuration(draft) ?? undefined,
      truckText: [
        draft.truck5t > 0 ? `5톤 트럭 ${draft.truck5t}대` : "",
      (draft.truck35t ?? 0) > 0 ? `3.5톤 트럭 ${draft.truck35t}대` : "",
        draft.truck1t > 0 ? `1톤 트럭 ${draft.truck1t}대` : "",
      ]
        .filter(Boolean)
        .join(" · "),
      ladderText:
        draft.ladder > 0 || draft.ladderFrom || draft.ladderTo
          ? `${Math.max(1, draft.ladder || 0)}대${
              draft.ladderFrom || draft.ladderTo
                ? `(${[
                    draft.ladderFrom && `출발지 ${ladderFeeText(draft, "from")}`,
                    draft.ladderTo && `도착지 ${ladderFeeText(draft, "to")}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")})`
                : ""
            }`
          : "",
      workers: draft.workers ?? 0,
      kitchenStaff: draft.kitchenStaff ?? 0,
      extraItems: draft.options
        .filter((o) => o.enabled)
        .map((o) => `${o.name} · ${o.separate ? "별도" : won(roundUpOptionPrice(o.price))}`),
      memo: draft.memo ?? "",
      url,
    });

  /** 확인창을 보는 동안 보안 링크와 카카오 SDK를 준비합니다. */
  const prepareStaffShare = async () => {
    setStaffSharing(true);
    setStaffPreparedUrl(null);
    setStaffPrepareError(null);
    try {
      const [made] = await Promise.all([
        createStaffShare({
          data: {
            estimateId: draft.id,
            staffName: shareContacts.filter((c) => draft.assignedWorkerIds?.includes(c.id)).map((c) => c.name).join(" · ") || draft.staffName || undefined,
            moveDate: draft.moveDate || undefined,
            shareMethod: "kakao",
            snapshot: JSON.stringify({ ...staffSnapshot(), assignedWorkers: shareContacts.filter((c) => draft.assignedWorkerIds?.includes(c.id)).map((c) => ({ id: c.id, name: c.name, role: c.role, phone: c.phone })) }),
          },
        }),
        loadKakaoShareSdk(),
      ]);
      if (!made.ok || !made.token) {
        const message = made.error ?? "직원용 링크를 만들지 못했습니다";
        setStaffPrepareError(message);
        toast.error(message);
        return;
      }
      setStaffExpires(made.expiresAt ?? null);
      setStaffPreparedUrl(publicUrl(`/staff/estimate/${made.token}`));
    } catch (err) {
      console.error("[staffSharePrepare]", err);
      setStaffPrepareError("카카오톡 공유를 준비하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setStaffSharing(false);
    }
  };

  /** 준비된 링크로 사용자 클릭 순간 카카오톡 공유창을 엽니다. */
  const doStaffShare = async () => {
    if (!staffPreparedUrl || staffSharing) return;
    setStaffSharing(true);
    try {
      const r = await shareToKakao({
        sheetNo: draft.sheetNo ?? "",
        moveDate: draft.moveDate ?? "",
        maskedCustomer: maskName(draft.customerName ?? ""),
        fromArea: areaOf(draft.fromAddress ?? ""),
        toArea: areaOf(draft.toAddress ?? ""),
        truckText: staffSnapshot().truckText,
        moveType: String(draft.moveType ?? ""),
        staffName: draft.staffName ?? "",
        url: staffPreparedUrl,
        lines: staffKakaoLines(staffPreparedUrl),
      });
      if (!r.ok) {
        toast.error(r.error ?? "공유하지 못했습니다");
        return;
      }
      // 실제 전송 여부는 알 수 없으므로 「공유 화면 열림」으로만 기록합니다.
      await markStaffShareShared({ data: { estimateId: draft.id, shareMethod: r.method } });
      setStaffShareOpen(false);
      toast.success(
        r.method === "kakao"
          ? "카카오톡 공유 화면 열림"
          : r.method === "web_share"
            ? "공유창을 열었습니다"
            : "직원용 링크를 복사했습니다",
        { description: "전달 여부는 카카오톡에서 확인해 주세요 (금액 미공개)" },
      );
    } catch (err) {
      console.error("[staffShare]", err);
      toast.error("직원 공유 중 오류가 발생했습니다");
    } finally {
      setStaffSharing(false);
    }
  };


  /**
   * 문자 앱을 내용이 채워진 채로 엽니다. 보내기는 사장님이 직접 누릅니다.
   * 컴퓨터처럼 문자 앱이 없는 기기에서는 내용을 복사해 드립니다.
   */

  const sendSMS = () => {
    tap("soft");
    const body = estimateMessage();
    if (!isSendablePhone(draft.phone)) {
      void navigator.clipboard?.writeText(body).catch(() => {});
      toast.error("고객 연락처가 올바르지 않습니다", {
        description: "1단계에서 휴대폰 번호를 확인해 주세요. 견적 내용은 복사해 두었습니다.",
      });
      return;
    }
    if (!hasSmsApp()) {
      void navigator.clipboard?.writeText(body).catch(() => {});
      toast("이 기기에는 문자 앱이 없습니다", {
        description: "견적 내용을 복사했습니다. 휴대폰에서 열면 문자 앱이 바로 열립니다.",
      });
      return;
    }
    window.location.href = smsHref(draft.phone, body);
  };

  return (
    <MobileShell className="jp-estimate-flow jp-redesign">
      <ResultHero
        title={backTo === "options" ? "견적 결과" : "견적 상세"}
        onBack={() => {
          // 견적 상세에서 뒤로가기는 6단계(옵션)로 돌아갑니다.
           // 이후 옵션→5단계(차량)→4단계(공간별 품목)→3단계→2단계→1단계→홈
          // 순으로 각 화면의 뒤로가기가 이어집니다.
          setScreen("options");
        }}
      />
      <div className="px-4 pt-1 space-y-4 flex-1 overflow-auto pb-24">
        <div
          className="rounded-2xl p-6 text-white text-center"
          style={{ background: "linear-gradient(135deg, #0A2A6C 0%, #3578C8 100%)" }}
        >
          <div className="text-sm opacity-90">예상 견적 금액</div>
          <div className="text-4xl font-black my-3">{won(total)}</div>
          <div className="flex gap-2 justify-center">
            <button
              onClick={() => setDetail((v) => !v)}
              className="text-sm bg-white/20 rounded-full px-4 py-2 font-semibold"
            >
              {detail ? "간단히 보기" : "상세 내역 보기"}
            </button>
          </div>
        </div>
        {detail && (
          <Card className="space-y-3">
            <div className="flex items-center justify-between mb-1">
              <div className="font-bold text-base">상세 내역</div>
              <button
                onClick={async () => {
                  tap("soft");
                  if (detailEdit) {
                    try { await saveInlineSheet({}); }
                    catch (error) { toast.error(error instanceof Error ? error.message : '견적서를 저장하지 못했습니다.'); return; }
                  }
                  setDetailEdit((v) => !v);
                }}
                className="text-xs font-bold px-3 py-1.5 rounded-full bg-[#F7F8F5] text-[#25282D] flex items-center gap-1"
              >
                <Edit3 className="w-3.5 h-3.5" /> {detailEdit ? "수정 완료" : "내역 수정"}
              </button>
            </div>

            {detailEdit ? (
              <div className="space-y-3">
                <Field label="기본 운송료">
                  <MoneyInput
                    value={draft.transportOverride ?? transportAuto}
                    onChange={(n) => updateDraft({ transportOverride: n })}
                    step={10000}
                  />
                </Field>
                {usesStorage(draft) && (
                  <Field label="중도금 금액">
                    <MoneyInput value={draft.plannedInterim ?? 0} step={10000} onChange={(n) => updateDraft({ plannedInterim: Math.max(0, Math.floor(n)) })} />
                    <p className="text-xs text-muted-foreground">{draft.plannedInterim == null ? "중도금: 미설정 · " : ""}합계에는 더해지지 않아요</p>
                  </Field>
                )}
                {calc.parts
                  .filter((p) => ["사다리차 비용", "옵션 비용", "보관료"].includes(p.label))
                  .map((p) => (
                    <div key={p.label} className="flex justify-between text-sm">
                      <span className="text-[#6B7280]">{p.label}</span>
                      <span className="font-semibold">{won(p.amount)}</span>
                    </div>
                  ))}
                <div className="border-t border-[#E5E7EB] pt-3 space-y-3">
                  {(draft.extraCharges ?? []).map((x) => (
                    <div key={x.id} className="space-y-2">
                      <div className="flex items-center gap-2">
                        <TextInput
                          value={x.label}
                          placeholder="항목명 (예: 보양 작업비)"
                          onChange={(e) =>
                            updateDraft({
                              extraCharges: (draft.extraCharges ?? []).map((y) =>
                                y.id === x.id ? { ...y, label: e.target.value } : y,
                              ),
                            })
                          }
                        />
                        <button
                          onClick={() => {
                            tap("soft");
                            updateDraft({
                              extraCharges: (draft.extraCharges ?? []).filter((y) => y.id !== x.id),
                            });
                          }}
                          className="shrink-0 w-10 h-10 rounded-xl border border-[#F3C7C7] text-[#D95C5C] flex items-center justify-center"
                          aria-label="항목 삭제"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <MoneyInput
                        value={x.amount}
                        step={10000}
                        onChange={(n) =>
                          updateDraft({
                            extraCharges: (draft.extraCharges ?? []).map((y) =>
                              y.id === x.id ? { ...y, amount: n } : y,
                            ),
                          })
                        }
                      />
                    </div>
                  ))}
                  <button
                    onClick={() => {
                      tap("soft");
                      updateDraft({
                        extraCharges: [
                          ...(draft.extraCharges ?? []),
                          { id: `x_${Date.now()}`, label: "", amount: 0 },
                        ],
                      });
                    }}
                    className="w-full py-3 rounded-xl border-2 border-dashed border-[#BFD4FF] text-[#25282D] font-bold text-sm"
                  >
                    + 항목 추가
                  </button>
                </div>
                {draft.transportOverride !== null && draft.transportOverride !== undefined && (
                  <button
                    onClick={() => {
                      tap("soft");
                      updateDraft({ transportOverride: null });
                    }}
                    className="text-xs text-[#6B7280] underline"
                  >
                    기본 운송료 자동 계산으로 되돌리기
                  </button>
                )}
              </div>
            ) : (
              parts.map((p, i) => {
                const storageRow = usesStorage(draft) && p.label.startsWith("차 증차비용");
                // 차량이 여러 종류여도 중도금 줄은 마지막 이사 비용 줄 아래에 한 번만 둡니다.
                const truckRows = parts.filter(x => x.label.startsWith("차 증차비용")).length;
                const lastTruckRow = storageRow && !parts.slice(i + 1).some(x => x.label.startsWith("차 증차비용"));
                const interimAfter = usesStorage(draft) && (lastTruckRow || (i === 0 && truckRows === 0));
                const storageLabel = truckRows > 1 ? p.label.replace("차 증차비용", "이사 비용") : "이사 비용";
                return (
                  <Fragment key={`${p.label}_${i}`}>
                    <div className="flex justify-between text-sm">
                      <span className="text-[#6B7280]">{storageRow ? storageLabel : p.label}</span>
                      <span className="font-semibold">{won(p.amount)}</span>
                    </div>
                    {/* 중도금은 전체 대금 중 미리 받는 금액이라 합계에 더하지 않습니다 */}
                    {interimAfter && (
                      <div className="flex justify-between text-sm">
                        <span className="text-[#6B7280]">중도금 금액</span>
                        <span className="font-semibold">{draft.plannedInterim == null ? "미설정" : won(draft.plannedInterim)}</span>
                      </div>
                    )}
                  </Fragment>
                );
              })
            )}
            <div className="border-t border-[#E5E7EB] pt-2 mt-2 flex justify-between font-bold">
              <span>합계</span>
              <span className="text-[#25282D]">{won(total)}</span>
            </div>
          </Card>
        )}

        <Card className="space-y-2 text-sm">
          <div className="flex items-center justify-between mb-2">
            <div className="font-bold text-base">이사 정보</div>
            <button
              onClick={() => {
                tap("soft");
                setEdit((v) => !v);
              }}
              className="text-xs font-bold px-3 py-1.5 rounded-full bg-[#F7F8F5] text-[#25282D] flex items-center gap-1"
            >
              <Edit3 className="w-3.5 h-3.5" /> {edit ? "수정 완료" : "견적 수정"}
            </button>
          </div>
          {edit ? (
            <div className="space-y-3 pt-1">
              <Field label="고객명">
                <TextInput
                  value={draft.customerName}
                  onChange={(e) => updateDraft({ customerName: e.target.value })}
                  onBlur={(e) => syncContractName(draft.id, e.target.value)}
                />
              </Field>
              <Field label="연락처">
                <TextInput
                  value={formatTel(draft.phone)}
                  onChange={(e) => onFormatted(e, formatTel, (v) => updateDraft({ phone: v }))}
                />
              </Field>
              <Field label="이사일">
                <TextInput
                  type="date"
                  value={draft.moveDate}
                  onChange={(e) => updateDraft({ moveDate: e.target.value })}
                  onBlur={(e) => syncContractMoveDate(draft.id, e.target.value)}
                />
              </Field>
              <Field label="출발지">
                <TextInput
                  value={draft.fromAddress}
                  onChange={(e) => updateDraft({ fromAddress: e.target.value })}
                />
              </Field>
              <Field label="도착지">
                <TextInput
                  value={draft.toAddress}
                  onChange={(e) => updateDraft({ toAddress: e.target.value })}
                />
              </Field>
              <Field label="거리 (km)">
                <TextInput
                  type="number"
                  value={draft.distanceKm}
                  onChange={(e) => updateDraft({ distanceKm: Math.max(0, Number(e.target.value) || 0), routeManualKey: routeCoordKey(draft) })}
                />
              </Field>
              <div className="grid grid-cols-3 gap-2">
                <Field label="1톤">
                  <TextInput
                    type="number"
                    value={draft.truck1t}
                    onChange={(e) => updateDraft({ truck1t: Number(e.target.value) || 0 })}
                  />
                </Field>
                <Field label="3.5톤">
                  <TextInput type="number" value={draft.truck35t ?? 0} onChange={e => updateDraft({ truck35t: Math.max(0, Number(e.target.value) || 0) })} />
                </Field>
                <Field label="5톤">
                  <TextInput
                    type="number"
                    value={draft.truck5t}
                    onChange={(e) => updateDraft({ truck5t: Number(e.target.value) || 0 })}
                  />
                </Field>
                <Field label="사다리">
                  <TextInput
                    inputMode="numeric"
                    value={formatThousands(String(draft.ladder ?? ""))}
                    onChange={(e) => onFormatted(e, formatThousands, (v) => updateDraft({ ladder: Number(parseThousands(v)) || 0 }))}
                  />
                </Field>
              </div>
              <Field label="할인·조정 금액 (1만원 단위 · 음수 가능)">
                <MoneyInput value={adjust} step={10000} allowNegative onChange={setAdjust} />
              </Field>
            </div>
          ) : (
            <>
              <div>
                👤 {draft.customerName || "이름 미입력"} · {formatTel(draft.phone) || "연락처 미입력"}
              </div>
              <div>📅 {formatMoveDateTime(draft.moveDate, draft.moveTime)}</div>
              <div>🚚 {draft.moveType}</div>
              <TmapAddress label="출발지" address={draft.fromAddress} x={draft.fromX} y={draft.fromY} className="text-[#6B7280]">
                출발: {draft.fromAddress} {draft.fromDetail}
              </TmapAddress>
              {draft.toAddress?.trim() ? (
                <>
                  <TmapAddress label="도착지" address={draft.toAddress} x={draft.toX} y={draft.toY} className="text-[#6B7280]">
                    도착: {draft.toAddress} {draft.toDetail}
                  </TmapAddress>
                  <div>
                    실거리 {routeDistanceText(draft)}
                    {routeDuration(draft) != null ? ` · 약 ${routeDuration(draft)}분` : ""} ·{" "}
                    {workConditionSummary(draft)}
                  </div>
                </>
              ) : (
                <div>출발 {sideConditionText(draft, "from") || "-"}</div>
              )}
              <div>
                1톤 {draft.truck1t} · 3.5톤 {draft.truck35t ?? 0} · 5톤 {draft.truck5t} · 사다리 {draft.ladder}
                {(draft.ladderFrom || draft.ladderTo) &&
                  ` (${[draft.ladderFrom && "출발지", draft.ladderTo && "도착지"].filter(Boolean).join("·")}${
                    draft.ladderSeparate ? " · 별도" : ""
                  })`}
              </div>
              <div>
                작업 인원: 남자 {draft.workers}명 · 주방 {draft.kitchenStaff}명
              </div>
              {usesStorage(draft) && (
                <div>
                  보관: {draft.storageStart || "-"} ~ {draft.storageEnd || "-"} (
                  {Math.max(0, storageDays(draft.storageStart, draft.storageEnd))}일 · 하루{" "}
                  {won(draft.storageDaily)})
                </div>
              )}
              {draft.options
                .filter((o) => o.enabled)
                .map((o) => (
                  <div key={o.id}>
                    ➕ {o.name} · {o.separate ? "별도" : won(roundUpOptionPrice(o.price))}
                  </div>
                ))}
              {draft.memo && <div className="text-[#6B7280]">메모: {draft.memo}</div>}
            </>
          )}
        </Card>
        {/* DB에 저장된 결제상태가 입금 확인·결제 완료인 계약에만 표시합니다 */}
        {depositConfirmed && (
          <Button variant="staff" className="h-auto min-h-14 w-full whitespace-normal py-3 text-base font-bold"
            onClick={() => { setStaffPreparedUrl(null); setStaffPrepareError(null); setStaffShareOpen(true); }}>
            <Users />작업자 배정·작업지시서 보내기
          </Button>
        )}
        <button
          onClick={openSheet}
          className="w-full py-4 rounded-2xl font-black text-[16px] text-white flex items-center justify-center gap-2 shadow-[0_5px_0_#285C99,0_12px_24px_-10px_rgba(7,81,216,0.5)] active:translate-y-[3px] active:shadow-[0_2px_0_#285C99]"
          style={{ background: "linear-gradient(180deg,#5B93D6 0%,#3578C8 100%)" }}
        >
          <FileText className="w-5 h-5" /> 견적서 확인
        </button>
        {staffShareOpen && (
          <StaffSendScreen
            date={formatMoveDateTime(draft.moveDate, draft.moveTime)}
            preview={{ moveDate: draft.moveDate, moveTime: draft.moveTime, distance: routeDistanceText(draft), duration: routeDurationText(draft) }}
            link={staffPreparedUrl}
            customer={draft.customerName}
            from={`${draft.fromAddress} ${draft.fromDetail}`.trim()}
            to={`${draft.toAddress} ${draft.toDetail}`.trim()}
            selected={draft.assignedWorkerIds ?? []}
            onSelect={(assignedWorkerIds) => updateDraft({ assignedWorkerIds })}
            onContacts={(contacts, changed) => {
              setShareContacts(contacts);
              if (changed?.legacy) {
                updateDraft({ staffPhone: changed.phone });
              }
              if (changed) setStaffPreparedUrl(null);
            }}
            onClose={() => setStaffShareOpen(false)}
            prepare={prepareStaffShare}
            busy={staffSharing}
            ready={!!staffPreparedUrl}
            error={staffPrepareError}
            onKakao={doStaffShare}
            onSms={(contacts) => {
              if (!staffPreparedUrl) return;
              try {
                // 본문에는 작업자용 보안 링크 한 줄만 넣습니다
                const text = staffPreparedUrl;
                const href = workerSmsHref(contacts, text, /iPad|iPhone|iPod/.test(navigator.userAgent));
                if (!hasSmsApp()) {
                  toast.error("이 기기에서는 휴대폰 문자 앱을 열 수 없습니다. 휴대폰에서 이용해 주세요.");
                  return;
                }
                window.location.href = href;
                toast.info("문자 앱에서 수신번호를 확인하고 직접 보내 주세요.");
              } catch (e) { toast.error(e instanceof Error ? e.message : "연락처를 확인해 주세요."); }
            }}
          />
        )}

        {backTo !== "options" && (
          <button
            onClick={() => {
              tap("soft");
              setScreen(backTo);
            }}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-[#E5E7EB] bg-gradient-to-b from-white to-[#F7F8F5] px-4 py-3 text-base font-bold text-[#25282D] shadow-[0_3px_0_#E5E7EB,inset_0_1px_0_#fff] transition-transform active:translate-y-[2px] active:shadow-none"
          >
            <ChevronLeft className="h-5 w-5" strokeWidth={2.4} />
            {backTo === "customers" ? "고객 목록으로" : backTo === "home" ? "이전 목록으로" : "견적 내역으로"}
          </button>
        )}
      </div>

      <BottomButtonBar>
        <PrimaryButton onClick={() => void completeEstimate()} disabled={completing}>
          {completing ? "저장 중…" : "견적 완료"}
        </PrimaryButton>
      </BottomButtonBar>

      {/* 고객용 첫 화면 (견적서 표지 · 표준약관) */}

      {/* 종이 견적서 */}
      {sheetOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#E9EFF8]">
          <div className="flex items-center gap-2 border-b border-[#E5E7EB] bg-white px-4 py-3">
            <button
              onClick={() => {
                setSheetOpen(false);
                setSheetEdit(false);
                // 시트를 열 때 쌓아 둔 뒤로가기 기록을 정리합니다 (스택이 어긋나지 않게)
                try {
                  window.history.back();
                } catch {
                  /* 기록 정리에 실패해도 화면은 이미 닫혔습니다 */
                }
              }}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E7EB] bg-white shadow-[0_3px_0_#F7F8F5]"
              aria-label="닫기"
            >
              <ChevronLeft className="h-5 w-5 text-[#6B7280]" />
            </button>
            <div className="text-[16px] font-black text-[#25282D]">
              {sheetEdit ? "견적서 수정" : "이사 견적서"}
            </div>
            {draft.sheetConfirmedAt && (
              <span className="rounded-full bg-[#E7F3EE] px-2 py-0.5 text-[11px] font-black text-[#3E9B78]">
                확정
              </span>
            )}
            <span className="ml-auto text-[12px] font-bold text-[#6B7280]">{draft.sheetNo}</span>
          </div>

          <div className="flex-1 overflow-auto pb-4">
            {sheetEdit ? (
              <div className="space-y-3 p-4">
                <Field label="고객명">
                  <TextInput
                    value={draft.customerName}
                    onChange={(e) => updateDraft({ customerName: e.target.value })}
                    onBlur={(e) => syncContractName(draft.id, e.target.value)}
                  />
                </Field>
                <Field label="이사 날짜">
                  <TextInput
                    type="date"
                    value={draft.moveDate}
                    onChange={(e) => updateDraft({ moveDate: e.target.value })}
                    onBlur={(e) => syncContractMoveDate(draft.id, e.target.value)}
                  />
                </Field>
                <Field label="출발지">
                  <TextInput
                    value={draft.fromAddress}
                    onChange={(e) => updateDraft({ fromAddress: e.target.value })}
                  />
                </Field>
                <Field label="도착지">
                  <TextInput
                    value={draft.toAddress}
                    onChange={(e) => updateDraft({ toAddress: e.target.value })}
                  />
                </Field>
                <Field label="할인 금액">
                  <MoneyInput
                    value={draft.discount ?? 0}
                    step={10000}
                    onChange={(n) => updateDraft({ discount: n })}
                  />
                </Field>
                <Field label="부가세 별도 금액">
                  <MoneyInput value={draft.vatAmount ?? 0} step={10000} onChange={n => updateDraft({ vatAmount: Math.max(0, n) })} />
                  <p className="text-xs text-muted-foreground">입력한 부가세는 총 견적금액에 한 번 포함됩니다.</p>
                </Field>
                <Field label="예정 예약금"><div className="py-2 font-bold tabular-nums">{won(plannedDeposit(total))}</div></Field>
                {usesStorage(draft) && <Field label="중도금 금액"><MoneyInput value={draft.plannedInterim ?? 0} step={10000} onChange={n => updateDraft({ plannedInterim: Math.max(0, Math.floor(n)) })} />{draft.plannedInterim == null && <p className="text-sm text-muted-foreground">중도금: 미설정</p>}</Field>}
                {usesStorage(draft) && storagePaymentPlanError(total, plannedDeposit(total, draft.depositOverride), draft.plannedInterim ?? 0) && <p role="alert" className="text-sm text-destructive">{storagePaymentPlanError(total, plannedDeposit(total, draft.depositOverride), draft.plannedInterim ?? 0)}</p>}
                <div className="flex items-center justify-between rounded-2xl bg-muted px-4 py-3">
                  <span className="text-sm font-bold text-muted-foreground">{usesStorage(draft) ? "예정 최종 잔금" : "잔금 (총액 − 예약금)"}</span>
                  <span className="text-[17px] font-black text-[#25282D]">
                    {won(storagePaymentPlan({ total, plannedDeposit: plannedDeposit(total, draft.depositOverride), plannedInterim: usesStorage(draft) ? draft.plannedInterim ?? 0 : 0, depositPaid: termsStatus?.depositPaid ?? 0 }).plannedFinal)}
                  </span>
                </div>
                <Field label="담당자 이름">
                  <TextInput
                    value={draft.staffName ?? ""}
                    placeholder="예: 김용달"
                    onChange={(e) => updateDraft({ staffName: e.target.value })}
                  />
                </Field>
                <Field label="담당자 연락처">
                  <TextInput
                    value={formatTel(draft.staffPhone ?? "")}
                    placeholder="예: 010-7566-2542"
                    inputMode="tel"
                    onChange={(e) => onFormatted(e, formatTel, (v) => updateDraft({ staffPhone: v }))}
                  />
                </Field>
                <Field label="입금 은행">
                  <TextInput
                    value={draft.bankName ?? ""}
                    placeholder="예: 국민은행"
                    onChange={(e) => updateDraft({ bankName: e.target.value })}
                  />
                </Field>
                <Field label="계좌번호">
                  <TextInput
                    value={draft.bankAccount ?? ""}
                    placeholder="예: 123456-01-234567"
                    inputMode="tel"
                    onChange={(e) =>
                      onFormatted(e, (v) => formatAccount(v, draft.bankName ?? ""), (v) => updateDraft({ bankAccount: v }))
                    }
                  />
                </Field>
                <Field label="예금주">
                  <TextInput
                    value={draft.bankHolder ?? ""}
                    placeholder="예: 믿음이사"
                    onChange={(e) => updateDraft({ bankHolder: e.target.value })}
                  />
                </Field>
                <Field label="안내 문구">
                  <TextInput
                    value={draft.sheetNote ?? ""}
                    placeholder="위 내용으로 정성껏 이사해 드리겠습니다."
                    onChange={(e) => updateDraft({ sheetNote: e.target.value })}
                  />
                </Field>
                <p className="text-[12.5px] font-semibold leading-relaxed text-[#6B7280]">
                   품목과 수량은 4단계 「공간별 품목」에서, 차량은 5단계에서 고치면 견적서에
                  바로 반영됩니다. 고객이 처음 넣은 신청 정보는 그대로 남습니다.
                </p>
              </div>
            ) : (
              <EstimateSheet
                ref={sheetRef}
                onSave={saveInlineSheet}
                draft={draft}
                rooms={sheetRooms}
                parts={parts}
                total={total}
                companyName={sheetCompanyName}
                companyPhone={draft.staffPhone ?? ""}
                reservationPaymentChoice={termsStatus?.reservationPaymentChoice}
                cardRequestedAt={termsStatus?.cardRequestedAt}
                cardConfirmedAt={termsStatus?.cardConfirmedAt}
                acceptedAt={termsStatus?.acceptedAt ?? null}
                paymentStatus={termsStatus?.paymentStatus ?? null}
                paidDeposit={termsStatus?.depositPaid ?? 0}
                paidBalance={termsStatus?.balancePaid ?? 0}
                paidInterim={termsStatus?.interimPaid ?? 0}
                acceptedSheetVersion={termsStatus?.acceptedSheetVersion ?? null}
                acceptedTermsVersion={termsStatus?.acceptedTermsVersion ?? null}
              />
            )}
          </div>

          {/* A4 인쇄 · PDF 전용 양식 — 화면 밖에 그려 두고 인쇄할 때만 씁니다 */}
          <PrintSheetPortal
            ref={printRef}
            draft={draft}
            rooms={sheetRooms}
            parts={parts}
            total={total}
            companyName={sheetCompanyName}
            companyPhone={draft.staffPhone ?? ""}
            ownerName={sheetOwnerName}
            stampUrl={sheetStampUrl}
            hideBank={termsStatus?.reservationPaymentChoice === "onsite_card"}
          />

          <div className="border-t border-[#E5E7EB] bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={async () => {
                  tap("soft");
                  if (sheetEdit) {
                    // 수정을 끝내면 이력을 남기고 차수를 올립니다
                    const before = draft.sheetSnapshot?.total ?? total;
                    try {
                    await saveInlineSheet({
                      sheetVersion: (draft.sheetVersion ?? 1) + (draft.sheetConfirmedAt ? 1 : 0),
                      sheetHistory: [
                        ...(draft.sheetHistory ?? []),
                        {
                          version: draft.sheetVersion ?? 1,
                          at: Date.now(),
                          staff: draft.staffName || "담당자",
                          beforeTotal: before,
                          afterTotal: total,
                        },
                      ],
                    });
                    void persistCompanyDefaults();
                    } catch (error) {
                      toast.error(error instanceof Error ? error.message : "견적서를 저장하지 못했습니다.");
                      return;
                    }
                  }
                  setSheetEdit((v) => !v);
                }}
                disabled={savingDefaults}
                className="rounded-2xl border border-[#E5E7EB] bg-white py-3 text-[13.5px] font-black text-[#25282D] shadow-[0_3px_0_#F7F8F5] disabled:opacity-60"
              >
                {sheetEdit ? (savingDefaults ? "저장 중…" : "수정 완료") : "견적서 수정"}
              </button>
              <button
                onClick={() => void exportSheet()}
                disabled={!!exporting || sheetEdit}
                className="col-span-2 rounded-2xl border border-[#E5E7EB] bg-white py-3 text-[13.5px] font-black text-[#25282D] shadow-[0_3px_0_#F7F8F5] disabled:opacity-50"
              >
                {exporting ? "여는 중…" : "A4 인쇄 · PDF 저장"}
              </button>
            </div>
            {smsBlocked ? (
              <div className="mt-2 rounded-2xl border border-[#FCA5A5] bg-[#FBEAEA] p-4">
                <div className="text-[13px] font-black text-[#D95C5C] break-keep">
                  {smsBlockMessage}
                </div>
                <button
                  onClick={() => setScreen("subscription")}
                  className="mt-3 w-full rounded-xl bg-[#3578C8] py-3 text-[14px] font-black text-white"
                >
                  구독하기
                </button>
              </div>
            ) : (
              <>
                <button
                  onClick={() => {
                    tap("soft");
                    setConfirmSheet(true);
                  }}
                  disabled={!!exporting}
                  className="mt-2 w-full rounded-2xl bg-gradient-to-b from-[#5B93D6] to-[#3578C8] py-4 text-[15px] font-black text-white shadow-[0_4px_0_#285C99] disabled:opacity-50"
                >
                  <span className="inline-flex items-center gap-2">
                    <MessageSquare className="h-5 w-5" /> 견적서 문자발송
                  </span>
                </button>
                {sendEnt?.isSuperAdmin && sendEnt?.freeSmsLimited && (
                  <div className="mt-2 text-center text-[12px] font-bold text-[#6B7280] break-keep">
                    문자 발송 {sendEnt.freeSmsUsed}/{sendEnt.freeSmsLimit}건 사용 ·{" "}
                    {sendEnt.freeSmsRemaining}건 남음
                  </div>
                )}
              </>
            )}
          </div>

          {/* 발송 전 확인 */}
          {confirmSheet && (
            <div className="absolute inset-0 z-10 flex items-center justify-center px-6">
              <div
                className="absolute inset-0 bg-[#25282D]/45"
                onClick={() => setConfirmSheet(false)}
              />
              <div className="relative max-h-[86vh] w-full max-w-[340px] overflow-y-auto rounded-3xl bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.3)]">
                <div className="text-center text-[17px] font-black text-[#25282D]">
                  문자 내용을 확인하셨습니까?
                </div>
                {/* 무엇이 나가는지 그대로 보여 줍니다 */}
                <div className="mt-3 space-y-1.5 rounded-2xl bg-[#F7F8F5] p-3 text-left">
                  <div className="flex items-start justify-between gap-3">
                    <span className="shrink-0 text-[13px] text-[#6B7280]">받는 고객</span>
                    <span className="min-w-0 break-words text-right text-[13px] font-bold text-[#25282D]">
                      {draft.customerName || "고객"}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="shrink-0 text-[13px] text-[#6B7280]">받는 번호</span>
                    <span className="min-w-0 break-words text-right text-[13px] font-bold text-[#25282D]">
                      {formatTel(draft.phone) || "번호 없음"}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="shrink-0 text-[13px] text-[#6B7280]">문자 방식</span>
                    <span className="min-w-0 text-right text-[13px] font-bold text-[#25282D]">
                      링크 문자 (LMS)
                    </span>
                  </div>
                  <div>
                    <div className="text-[13px] text-[#6B7280]">문자 내용</div>
                    <div className="mt-1 whitespace-pre-wrap break-words rounded-xl bg-white p-2.5 text-[12.5px] font-medium leading-relaxed text-[#25282D]">
                      {smsPreview}
                    </div>
                  </div>
                  <div>
                    <div className="text-[13px] text-[#6B7280]">보안 링크</div>
                    <div className="mt-1 break-all rounded-xl bg-white p-2.5 text-[12px] font-medium text-[#25282D]">
                      {shareUrl()}
                    </div>
                  </div>
                  <div className="flex items-start justify-between gap-3">
                    <span className="shrink-0 text-[13px] text-[#6B7280]">견적 금액</span>
                    <span className="min-w-0 text-right text-[13px] font-bold text-[#25282D]">
                      {won(total)}
                    </span>
                  </div>
                  {Number(draft.workers) > 0 && (
                    <div className="flex items-start justify-between gap-3">
                      <span className="shrink-0 text-[13px] text-[#6B7280]">남자 작업자</span>
                      <span className="min-w-0 text-right text-[13px] font-bold text-[#25282D]">
                        {Math.floor(Number(draft.workers))}명
                      </span>
                    </div>
                  )}
                  {Number(draft.kitchenStaff) > 0 && (
                    <div className="flex items-start justify-between gap-3">
                      <span className="shrink-0 text-[13px] text-[#6B7280]">주방 작업자</span>
                      <span className="min-w-0 text-right text-[13px] font-bold text-[#25282D]">
                        {Math.floor(Number(draft.kitchenStaff))}명
                      </span>
                    </div>
                  )}
                </div>

                <p className="mt-2.5 rounded-xl bg-[#FFF7ED] p-2.5 text-center text-[12.5px] font-bold text-[#B45309]">
                  휴대전화 기본 문자 앱이 열립니다. 보내기는 직접 눌러 주세요.
                </p>

                {/* 고객이 실제로 받게 될 화면을 지금 견적서 그대로 보여 줍니다 */}
                <button
                  onClick={() => setCustomerPreview(true)}
                  className="mt-2.5 w-full rounded-2xl border border-[#E5E7EB] bg-white py-3 text-[13.5px] font-black text-[#25282D] shadow-[0_3px_0_#F7F8F5]"
                >
                  고객 화면 미리보기
                </button>

                {/* 빠진 필수 항목 — 있으면 발송하지 않습니다 */}
                {missingFields.length > 0 && (
                  <div className="mt-3 rounded-2xl bg-[#FBEAEA] px-3 py-2.5 text-left text-[12.5px] font-bold leading-relaxed text-[#D95C5C]">
                    발송에 필요한 정보가 부족합니다.
                    <ul className="mt-1.5 list-disc space-y-0.5 pl-4">
                      {missingFields.map((m) => (
                        <li key={m.label}>{m.label}</li>
                      ))}
                    </ul>
                    <div className="mt-2 space-y-1.5">
                      {Array.from(new Map(missingFields.map((m) => [m.screen, m])).values()).map(
                        (m) => (
                          <button
                            key={m.screen}
                            onClick={() => {
                              setConfirmSheet(false);
                              setSheetOpen(false);
                              if (m.screen !== "result") setScreen(m.screen);
                            }}
                            className="block w-full rounded-xl bg-[#3578C8] py-2.5 text-[13px] font-black text-white"
                          >
                            {m.screenLabel} 화면으로 이동
                          </button>
                        ),
                      )}
                    </div>
                  </div>
                )}

                {/* 이미 보낸 견적서 — 사장님이 직접 확인해야 다시 나갑니다 */}
                {askResend && (
                  <div className="mt-3 rounded-2xl bg-[#FFF7ED] px-3 py-2.5 text-left text-[12.5px] font-bold leading-relaxed text-[#B45309]">
                    이미 발송한 견적서입니다. 다시 발송하시겠습니까?
                    <button
                      onClick={() => void doSendSms({ resend: true })}
                      disabled={sending}
                      className="mt-2 block w-full rounded-xl bg-[#B45309] py-2.5 text-[13px] font-black text-white disabled:opacity-60"
                    >
                      {sending ? "보내는 중…" : "네, 다시 발송합니다"}
                    </button>
                  </div>
                )}

                {/* 발송 결과 */}
                {sendResult && (
                  <div
                    className={`mt-3 rounded-2xl px-3 py-2.5 text-left text-[12.5px] font-bold leading-relaxed ${
                      sendResult.ok ? "bg-[#E7F3EE] text-[#3E9B78]" : "bg-[#FBEAEA] text-[#D95C5C]"
                    }`}
                  >
                    {sendResult.ok ? (
                      <>
                        문자 앱을 열었습니다 ({`****${digitsTail(draft.phone)}`}).
                        <br />
                        받는 번호와 내용을 확인하고 문자 앱에서 직접 보내 주세요.
                      </>
                    ) : (
                      <>
                        발송 실패 — {sendResult.error}
                        {sendResult.needLogin && (
                          <button
                            onClick={() => {
                              setConfirmSheet(false);
                              setScreen("login");
                            }}
                            className="mt-2 block w-full rounded-xl bg-[#3578C8] py-2.5 text-[13px] font-black text-white"
                          >
                            로그인 화면으로 가기
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}

                {/* 저장 확인에 실패했을 때 실제 이유를 보여 줍니다 */}
                {finishError && (
                  <div className="mt-3 rounded-2xl bg-[#FBEAEA] px-3 py-2.5 text-left text-[12.5px] font-bold leading-relaxed text-[#D95C5C]">
                    {finishError}
                  </div>
                )}

                <div className="mt-4 space-y-2">
                  {sendResult?.ok && draft.intakeRequestId && (
                    <Button type="button" variant="outline" className="w-full" disabled={finishing} onClick={() => {
                      if (window.confirm("문자 앱에서 견적서를 정상 발송하셨나요? 발송 실패·취소라면 취소를 눌러 주세요.")) void finishAndGoHome();
                    }}>문자 정상 발송 확인</Button>
                  )}
                  {/* 발송이 성공한 뒤에만 첫 화면으로 가는 큰 버튼을 보여 줍니다 */}
                  {sendResult?.ok && (
                    <button
                      onClick={() => void finishAndGoHome()}
                      disabled={finishing}
                      className="w-full rounded-2xl bg-[#3578C8] py-4 text-[16px] font-black text-white shadow-[0_4px_0_#064AA6] disabled:opacity-60"
                    >
                      {finishing ? "확인 중…" : "견적 완료 · 처음으로"}
                    </button>
                  )}
                  {/* 발송 실패 — 임시 데이터를 지우거나 자동으로 이동하지 않습니다 */}
                  {sendResult && !sendResult.ok && (
                    <button
                      onClick={saveAndGoHome}
                      disabled={sending || finishing}
                      className="w-full rounded-2xl border border-[#E5E7EB] bg-white py-3.5 text-[14px] font-black text-[#6B7280] shadow-[0_3px_0_#F7F8F5] disabled:opacity-50"
                    >
                      저장 후 처음으로
                    </button>
                  )}
                  <PrimaryButton
                    onClick={() => {
                      // 확정: 지금 금액·품목을 그대로 얼려 둡니다
                      // 견적서 원본(금액·항목·방)은 서버 공유 저장이 성공한 뒤 같은 값으로 기록합니다 (doSendSmsInner)
                      void doSendSms();
                    }}
                    disabled={sending}
                  >
                    {sending
                      ? "보내는 중…"
                      : sendResult && !sendResult.ok
                        ? "다시 발송"
                        : "실제 문자발송"}
                  </PrimaryButton>
                  <button
                    onClick={() => {
                      setConfirmSheet(false);
                      setSendResult(null);
                    }}
                    disabled={sending}
                    className="w-full rounded-2xl border border-[#E5E7EB] bg-white py-3.5 font-black text-[14px] text-[#6B7280] shadow-[0_3px_0_#F7F8F5] disabled:opacity-50"
                  >
                    {sendResult?.ok ? "닫기" : "취소"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 고객 화면 미리보기 — 지금 발송할 견적서 그대로 (관리자 안내는 감춥니다) */}
          {customerPreview && (
            <div className="absolute inset-0 z-20 flex flex-col bg-white">
              <div className="flex items-center justify-between gap-2 border-b border-[#E5EAF2] px-4 py-3">
                <div className="min-w-0">
                  <div className="text-[14px] font-black text-[#25282D]">고객 화면 미리보기</div>
                  <div className="text-[12px] text-[#6B7280]">
                    {draft.sheetNo || draft.id} · {draft.sheetVersion ?? 1}차 · 약관 {TERMS_VERSION}
                  </div>
                </div>
                <button
                  onClick={() => setCustomerPreview(false)}
                  className="shrink-0 rounded-xl border border-[#E5E7EB] px-3 py-2 text-[13px] font-black text-[#6B7280]"
                >
                  닫기
                </button>
              </div>
              <div className="flex-1 overflow-y-auto bg-white px-3 py-3">
                <EstimateSheet
                  draft={draft}
                  rooms={sheetRooms}
                  parts={parts}
                  total={total}
                  companyName={sheetCompanyName}
                  companyPhone={draft.staffPhone ?? ""}
                  reservationPaymentChoice={termsStatus?.reservationPaymentChoice}
                cardRequestedAt={termsStatus?.cardRequestedAt}
                cardConfirmedAt={termsStatus?.cardConfirmedAt}
                acceptedAt={termsStatus?.acceptedAt ?? null}
                paymentStatus={termsStatus?.paymentStatus ?? null}
                paidDeposit={termsStatus?.depositPaid ?? 0}
                paidBalance={termsStatus?.balancePaid ?? 0}
                paidInterim={termsStatus?.interimPaid ?? 0}
                  acceptedSheetVersion={termsStatus?.acceptedSheetVersion ?? null}
                  acceptedTermsVersion={termsStatus?.acceptedTermsVersion ?? null}
                  forCustomer
                  showTerms
                />
              </div>
            </div>
          )}
        </div>
      )}
    </MobileShell>
  );
}

// ============ History ============
type HistoryKind = "normal" | "intake" | "visit";

export function History() {
  const { estimates, setScreen, loadEstimateToStep1, deleteEstimate, draft, resetDraft, patchDraft } = useApp();
  // 다른 기기·재로그인으로 이 기기에 없는 보낸 견적도 서버에서 받아와 함께 보여 줍니다
  useServerEstimateRestore();
  const [waitingTargetId, setWaitingTargetId] = useState<string | null>(null);
  const [termsReady, setTermsReady] = useState(false);
  const historyCards = useRef(new Map<string, HTMLDivElement>());
  const scrolledTarget = useRef<string | null>(null);
  useEffect(() => {
    try { setWaitingTargetId(sessionStorage.getItem("jp_waiting_history_target")); } catch { /* 저장소 제한 */ }
  }, []);
  const [q, setQ] = useState("");
  const [histTab, setHistTab] = useState<"all" | "intake" | "visit">("all");
  const intakeHistoryRows = useIntakeRequests();
  const intakeById = useMemo(() => new Map(intakeHistoryRows.map((r) => [r.id, r])), [intakeHistoryRows]);
  const [termsRows, setTermsRows] = useState<TermsStatusRow[]>([]);
  /** 사장님 예약확정 알림 문자 발송 기록 */
  const [noticeRows, setNoticeRows] = useState<ManagerNoticeRow[]>([]);
  const [resending, setResending] = useState<string | null>(null);
  /** 업체 계약완료 저장 중인 견적 id */
  /** 카드별 '기록 보기' 펼침 상태 (기본은 접힘 → 목록이 짧게 보입니다) */
  const [openLog, setOpenLog] = useState<Record<string, boolean>>({});
  const toggleLog = (id: string) => setOpenLog((p) => ({ ...p, [id]: !p[id] }));
  /** 카드 전체 펼침 상태 (기본 접힘 → 금액까지만 보임, 누르면 펼쳐짐) */
  const [openCard, setOpenCard] = useState<Record<string, boolean>>({});
  const [openMonths, setOpenMonths] = useState<Record<string, boolean>>({});
  const toggleCard = (id: string) => setOpenCard((p) => ({ ...p, [id]: !p[id] }));
  /** 완료 보관함 — 달력에서 정리한 결제완료 계약 (자료는 그대로 남아 있습니다) */
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [archived, setArchived] = useState<ArchivedContractRow[]>([]);
  const loadArchived = () => {
    listArchivedContracts()
      .then((rows) => setArchived(rows))
      .catch(() => {});
  };
  const loadNotices = () => {
    getManagerNotices()
      .then((r) => {
        if (r.ok) setNoticeRows(r.rows);
      })
      .catch(() => {});
  };
  /** 견적 작성은 1단계부터 열어 고객이 입력한 값을 단계별로 확인하게 합니다 */
  const startVisitWrite = (e: Estimate) => {
    patchDraft(() => e);
    setScreen("step1");
    window.scrollTo(0, 0);
  };
  const historyReadGeneration = useRef(0);
  const loadTerms = () => {
    const generation = ++historyReadGeneration.current;
    getTermsStatuses({ data: {} })
      .then((r) => {
        if (generation === historyReadGeneration.current && r.ok) {
          setTermsRows(r.rows);
        }
      })
      .catch((error) => toast.error("입금 상태를 불러오지 못했습니다", { description: error instanceof Error ? error.message : "다시 확인해 주세요" }));
  };

  useEffect(() => {
    let alive = true;
    // 완료 보관함은 접혀 있어도 미리 읽습니다 (홈 견적 현황과 건수를 맞추기 위해)
    const load = () => {
      const generation = ++historyReadGeneration.current;
      getTermsStatuses({ data: {} })
        .then((r) => {
          if (alive && generation === historyReadGeneration.current && r.ok) {
            setTermsRows(r.rows);
            setTermsReady(true);
          }
        })
        .catch(() => {});
      listArchivedContracts()
        .then((rows) => {
          if (alive) setArchived(rows);
        })
        .catch(() => {});
    };
    load();
    getManagerNotices()
      .then((r) => {
        if (alive && r.ok) setNoticeRows(r.rows);
      })
      .catch(() => {});
    // 다른 기기(또는 달력)에서 삭제한 계약은 이 목록에서도 감춥니다.
    listDeletedEstimateIds()
      .then((r) => {
        if (!alive || !r?.ok) return;
        for (const id of r.ids) deleteEstimate(id);
      })
      .catch(() => {});
    window.addEventListener("jimpick:payment-updated", load);
    const paymentRefresh = window.setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 15000);
    // 화면으로 돌아올 때마다 서버에서 자동 정리된 견적을 다시 확인해 카드를 바로 숨깁니다.
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      listDeletedEstimateIds()
        .then((r) => {
          if (!alive || !r?.ok) return;
          for (const id of r.ids) deleteEstimate(id);
        })
        .catch(() => {});
      load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("jimpick:payment-updated", load);
      window.clearInterval(paymentRefresh);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** 견적 내역에서 삭제 → 달력 일정도 함께 삭제됩니다(서버에서 한 번에 처리) */
  const contractDelete = useDeleteContract({
    source: "history",
    onDeleted: (estimateId, intakeIds, info) => {
      deleteEstimate(estimateId);
      setArchived((rows) => rows.filter((row) => row.estimateId !== estimateId));
      loadArchived();
      // 같은 견적 ID·요청 ID로 연결된 「이어서 작성하기」 임시 초안도 지웁니다
      if (draft.id === estimateId || (draft.intakeRequestId && intakeIds.includes(draft.intakeRequestId))) resetDraft();
      void reloadIntakeRequests();
      loadTerms();
      loadNotices();
      if (info?.absent) toast.success("목록에서 정리했습니다", { description: "서버에는 이미 없는 항목이라 이 기기에 남은 기록만 지웠습니다." });
      else toast.success("삭제했습니다", {
        description: "달력 일정과 견적 내역에서 함께 삭제되었습니다.",
      });
    },
  });
  /** 이 견적의 사장님 알림 기록 (가장 최근) */
  const noticeOf = (id: string) => noticeRows.find((n) => n.estimateId === id) ?? null;
  const doResend = async (id: string) => {
    if (resending) return;
    setResending(id);
    try {
      const r = await resendManagerNotice(id);
      if (r.ok) toast.success("사장님 알림 문자를 발송했습니다");
      else toast.error("사장님 알림 발송 실패", { description: r.error ?? "알 수 없는 오류" });
    } finally {
      setResending(null);
      loadNotices();
    }
  };
  // 홈 견적 현황과 같은 공통 집계 함수를 씁니다 (총 견적 = 현재 견적 전체).
  // 잔금까지 전액 받은 계약만 완료 보관함으로 옮깁니다 (예약금만 받은 건은 목록에 남습니다)
  const stats = buildEstimateStats({ estimates, termsRows, archived });
  const qDigits = q.replace(/[^0-9]/g, "");
  const kindOf = (e: Estimate): HistoryKind => {
    if (!e.intakeRequestId) return "normal";
    const r = intakeById.get(e.intakeRequestId);
    return r?.visit_status === "scheduled" && r.visit_date ? "visit" : "intake";
  };
  const historyTerms = latestTermsByEstimate(termsRows);
  const reviewIds = new Set(historyTerms.filter(r => homeReviewStages(r).length > 0).map(r => r.estimateId));
  const allCurrent = [...new Map(estimates.filter((e) => !stats.excludedIds.has(e.id) && (stats.currentIds.has(e.id) || reviewIds.has(e.id))).map(e => [e.id, e])).values()];
  const kindCount = {
    all: allCurrent.length,
    intake: allCurrent.filter((e) => kindOf(e) === "intake").length,
    visit: allCurrent.filter((e) => kindOf(e) === "visit").length,
  };
  const list = allCurrent.filter(
    (e) =>
      (histTab === "all" || kindOf(e) === histTab) &&
      (!q ||
        e.customerName.includes(q) ||
        e.phone.includes(q) ||
        (qDigits.length >= 3 && e.phone.replace(/[^0-9]/g, "").includes(qDigits)) ||
        e.moveDate.includes(q) ||
        shortMoveDate(e.moveDate).includes(q)),
  );
  // 이사 날짜(move_date) ASC → 시작시간 ASC → 작성일 ASC, 월별 묶음 + 맨 아래 "이사 날짜 미정"
  const groups = groupByMoveMonth(list);
  const defaultOpen = defaultOpenMonths(groups);
  useEffect(() => {
    if (!waitingTargetId || !termsReady) return;
    const row = historyTerms.find((r) => r.estimateId === waitingTargetId);
    const stage = homeReservationStageOf({
      reservationPaymentChoice: row?.reservationPaymentChoice, cardRequestedAt: row?.cardRequestedAt, cardConfirmedAt: row?.cardConfirmedAt,
      paymentStatus: row?.paymentStatus, depositPaid: row?.depositPaid,
      balancePaid: row?.balancePaid, acceptedAt: row?.acceptedAt,
      reservationStatus: row?.reservationStatus, depositClaimPending: Boolean(row?.depositClaimId),
      paymentReceipts: row?.paymentReceipts,
    });
    if (!isWaitingHistoryTarget(waitingTargetId, waitingTargetId, homeReviewStages(row ?? {})[0] ?? stage)) {
      setWaitingTargetId(null);
      try { sessionStorage.removeItem("jp_waiting_history_target"); } catch { /* 저장소 제한 */ }
      return;
    }
    const group = groups.find((g) => g.items.some((e) => e.id === waitingTargetId));
    if (!group || scrolledTarget.current === waitingTargetId) return;
    if (!(openMonths[group.key] ?? defaultOpen.has(group.key))) {
      setOpenMonths((m) => ({ ...m, [group.key]: true }));
      return;
    }
    const frame = requestAnimationFrame(() => {
      const card = historyCards.current.get(waitingTargetId);
      if (!card) return;
      setOpenCard((cards) => ({ ...cards, [waitingTargetId]: true }));
      card.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
      scrolledTarget.current = waitingTargetId;
    });
    return () => cancelAnimationFrame(frame);
  }, [waitingTargetId, termsReady, termsRows, groups, openMonths, defaultOpen]);
  // 완료 보관함: 이사 날짜 DESC → 완료(보관) 시각 DESC
  const archivedSorted = [...archived].sort((a, b) => {
    const da = parseMoveDate(a.moveDate) ?? -Infinity;
    const db = parseMoveDate(b.moveDate) ?? -Infinity;
    if (da !== db) return db - da;
    return (Date.parse(b.archivedAt ?? "") || 0) - (Date.parse(a.archivedAt ?? "") || 0);
  });
  /** 약관 진행 상태 — 발송 성공과 고객 열람·동의는 서로 다른 상태로 표시합니다 */
  const termsState = (id: string) => {
    const r = historyTerms.find((t) => t.estimateId === id);
    if (!r)
      return {
        text: "약관 미발송",
        tone: "bg-[#F3F4F6] text-[#6B7280]",
        row: null as TermsStatusRow | null,
      };
    if (r.acceptedAt)
      return { text: "고객 동의 완료 · 예약 요청", tone: "bg-[#EAF2FC] text-[#1D4ED8]", row: r };
    if (r.termsViewedAt)
      return { text: "고객 약관 확인", tone: "bg-[#FEF3C7] text-[#B45309]", row: r };
    if (r.firstViewedAt || r.viewedAt)
      return { text: "고객 열람", tone: "bg-[#FEF3C7] text-[#B45309]", row: r };
    return { text: "약관 발송 완료", tone: "bg-[#F7F8F5] text-[#25282D]", row: r };
  };

  return (
    <MobileShell>
      <TopBar title="견적 내역" onBack={() => setScreen("home")} />
      <div className="p-4 space-y-3 flex-1 overflow-auto pb-24">
        <TextInput
          placeholder="고객명·연락처·날짜 검색"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />

        {/* 분류 — 고객 사전정보로 들어온 요청과 방문 견적을 일반 견적과 구분합니다 */}
        <div role="tablist" className="grid grid-cols-3 gap-1.5">
          {([["all", "전체", kindCount.all], ["intake", "사전 견적요청", kindCount.intake], ["visit", "방문 견적", kindCount.visit]] as const).map(([k, label, n]) => (
            <button key={k} type="button" role="tab" aria-selected={histTab === k} onClick={() => setHistTab(k)}
              className={`rounded-xl py-2 text-[13px] font-bold ${histTab === k ? "bg-[#3578C8] text-white" : "bg-white text-[#4B5563] ring-1 ring-[#E5E7EB]"}`}>
              {label} {n}
            </button>
          ))}
        </div>

        {/* 건수 요약 — 홈 견적 현황과 같은 공통 집계 결과입니다 */}
        <div className="rounded-2xl border border-[#E5E7EB] bg-white px-3 py-2 text-[13px] font-semibold text-[#25282D]">
          총 견적 {stats.total}건 · 진행 중 {stats.inProgress}건 · 완료 {stats.completed}건 · 완료율{" "}
          {stats.pct}%
        </div>

        {/* 완료 보관함 — 달력에서 정리한 결제완료 계약(자료는 그대로 남아 있습니다) */}
        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-3">
          <button
            type="button"
            onClick={() => {
              const next = !archiveOpen;
              setArchiveOpen(next);
              if (next) loadArchived();
            }}
            className="flex w-full items-center justify-between text-[14px] font-bold text-[#25282D]"
          >
            <span>완료 보관함 {archived.length}건</span>
            <span className="text-[13px] font-semibold text-[#6B7280]">
              {archiveOpen ? "닫기 ▲" : "열기 ▾"}
            </span>
          </button>
          {archiveOpen && (
            <div className="mt-2 space-y-2">
              {archived.length === 0 && (
                <div className="py-4 text-center text-[13px] text-[#6B7280]">
                  보관한 일정이 없습니다.
                </div>
              )}
              {archivedSorted.map((a) => (
                <div key={a.termsId} className="rounded-xl border border-[#E5E7EB] p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-[14px] font-bold text-[#25282D]">
                        {a.customerName || "이름 없음"}
                      </div>
                      <div className="text-[12.5px] font-semibold text-[#6B7280]">
                        {a.moveDate || "날짜 미정"}
                        {a.sizeTab ? ` · ${a.sizeTab}` : ""}
                      </div>
                      <div className="text-[12.5px] font-bold text-[#25282D] tabular-nums">
                        {won(a.total)}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                    <span
                      className={`shrink-0 rounded-full px-2 py-1 text-[11.5px] font-bold ${PAYMENT_STATUS_CLASS[a.paymentStatus]}`}
                    >
                      {a.paymentStatus === "completed" ? completedPaymentLabel(a.paymentMethod) : PAYMENT_STATUS_LABEL[a.paymentStatus]}
                    </span>
                    <Button variant="ghost" size="icon" className="text-destructive" aria-label={`${a.customerName || "이름 없음"} 보관 견적 삭제`} title="삭제" disabled={contractDelete.busy} onClick={() => contractDelete.ask(a.estimateId)}><Trash2 /></Button>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!a.accessToken) {
                        toast.error("보관된 견적서 링크를 찾지 못했습니다");
                        return;
                      }
                      window.open(
                        `/share/${encodeURIComponent(a.estimateId)}?t=${encodeURIComponent(a.accessToken)}&view=owner`,
                        "_blank",
                      );
                    }}
                    className="mt-2 w-full rounded-lg border border-[#D9E7FA] bg-white py-2 text-[12.5px] font-bold text-[#1D4ED8]"
                  >
                    견적서 보기
                  </button>
                  <PaymentSmsButton estimateId={a.estimateId} />
                </div>
              ))}
            </div>
          )}
        </div>

        {list.length === 0 && (
          <div className="text-center text-[#6B7280] py-16">저장된 견적이 없습니다.</div>
        )}
        {groups.map((g) => {
          const depositCount = g.items.filter(e => homeReviewStages(historyTerms.find(t => t.estimateId === e.id) ?? {}).includes("deposit_waiting")).length;
          const balanceCount = g.items.filter(e => homeReviewStages(historyTerms.find(t => t.estimateId === e.id) ?? {}).includes("balance_waiting")).length;
          const interimCount = g.items.filter(e => homeReviewStages(historyTerms.find(t => t.estimateId === e.id) ?? {}).includes("interim_waiting")).length;
          const pendingCount = depositCount + balanceCount + interimCount;
          const gOpen = q.trim() ? true : (openMonths[g.key] ?? (pendingCount > 0 || defaultOpen.has(g.key)));
          return (
            <div key={g.key} className="space-y-3">
              <button
                type="button"
                onClick={() => setOpenMonths((m) => ({ ...m, [g.key]: !gOpen }))}
                className="flex w-full items-center justify-between rounded-xl bg-[#F3F4F6] px-3 py-2 text-[14.5px] font-black text-[#25282D]"
              >
                <span className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-left">
                  {g.title} · {g.items.length}건
                  {depositCount > 0 && <span className="text-payment-review">입금 확인 {depositCount}건</span>}
                  {balanceCount > 0 && <span className="text-payment-review-balance">잔금 확인 {balanceCount}건</span>}
                  {interimCount > 0 && <span className="text-payment-review-balance">중도금 확인 {interimCount}건</span>}
                </span>
                <span className="ml-2 shrink-0 text-[13px] font-semibold text-[#6B7280]">{gOpen ? "접기 ▲" : "펼치기 ▾"}</span>
              </button>
              {gOpen && g.items.map((e) => {
          const ts = termsState(e.id);
          const review = paymentReview(ts.row?.paymentReceipts ?? [], ts.row?.paymentStatus ?? "unpaid", ts.row?.depositPaid ?? 0, ts.row?.balancePaid ?? 0, ts.row?.total ?? e.total, ts.row?.contractCancelled);
          const waitingSelected = termsReady && isWaitingHistoryTarget(waitingTargetId, e.id, homeReviewStages(ts.row ?? {})[0] ?? homeReservationStageOf({
            reservationPaymentChoice: ts.row?.reservationPaymentChoice, cardRequestedAt: ts.row?.cardRequestedAt, cardConfirmedAt: ts.row?.cardConfirmedAt,
            paymentStatus: ts.row?.paymentStatus, depositPaid: ts.row?.depositPaid,
            balancePaid: ts.row?.balancePaid, acceptedAt: ts.row?.acceptedAt,
            reservationStatus: ts.row?.reservationStatus, depositClaimPending: Boolean(ts.row?.depositClaimId),
            paymentReceipts: ts.row?.paymentReceipts,
          }));
          return (
            <div key={e.id} data-history-estimate-id={e.id} data-waiting-selected={waitingSelected}
              ref={(node) => { if (node) historyCards.current.set(e.id, node); else historyCards.current.delete(e.id); }}>
            <Card className={waitingSelected && !review ? "jp-waiting-history-card" : ""} borderOverride={review ? PAYMENT_REVIEW_BORDER[review.kind] : undefined} data-payment-review={review?.kind}>
              {(() => {
                const open = !!openCard[e.id];
                return (
                  <>
                    <button
                      type="button"
                      onClick={() => toggleCard(e.id)}
                      className="w-full text-left"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-nowrap min-w-0">
                            <span className="font-bold truncate">{e.customerName || "이름 없음"}</span>
                            {e.intakeRequestId && (() => {
                              const visit = intakeById.get(e.intakeRequestId);
                              return visit?.visit_status === "scheduled" && visit.visit_date
                                ? <span className="shrink-0 whitespace-nowrap rounded-full bg-[#F3E8FF] px-2 py-0.5 text-xs font-bold text-[#6B21A8]">방문 예정 {Number(visit.visit_date.slice(5, 7))}/{Number(visit.visit_date.slice(8, 10))}</span>
                                : <span className="shrink-0 whitespace-nowrap rounded-full bg-[#DCFCE7] px-2 py-0.5 text-xs font-bold text-[#166534]">사전 견적요청</span>;
                            })()}
                            {MOVE_TYPE_BADGE[String(e.moveType ?? "").trim()] && (
                              <span className={`shrink-0 whitespace-nowrap text-xs px-2 py-0.5 rounded-full font-bold ${MOVE_TYPE_BADGE[String(e.moveType).trim()]}`}>
                                {String(e.moveType).trim()}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[#6B7280]">{formatTel(e.phone)}</div>
                          {review && (
                            <div className="mt-1 text-sm font-bold text-foreground" data-payment-review-text>
                              계좌이체 확인 필요 · {review.amount.toLocaleString("ko-KR")}원
                              {review.receipts.map((r, i) => <div key={r.id ?? i} className="break-words text-sm font-semibold">{r.paymentKind === "balance" ? "잔금" : r.paymentKind === "deposit" ? "예약금" : r.paymentKind === "interim" ? "중도금" : "계좌 입금"} 입금 · 입금자 {r.depositorName || "이름 미확인"} · {r.amount.toLocaleString("ko-KR")}원 · 확인 필요</div>)}
                              {(() => {
                                if (!ts.row) return null;
                                const expected = review.kind === "deposit"
                                  ? plannedDeposit(e.total)
                                  : review.kind === "interim" ? Math.max(0, (ts.row.plannedInterim ?? 0) - (ts.row.interimPaid ?? 0)) : remainingPayment(ts.row.total, ts.row.depositPaid, ts.row.balancePaid, ts.row.interimPaid);
                                if (expected === undefined) return null;
                                const actual = review.receipts.filter(r => r.paymentKind === review.kind).reduce((sum, r) => sum + r.amount, 0);
                                const note = paymentDiffNote(review.kind, expected, actual);
                                return note ? <div className="break-words text-sm font-semibold text-foreground" data-payment-diff>{note}</div> : null;
                              })()}
                            </div>
                          )}
                        </div>
                        {/* 결제상태만 한 개 표시합니다 (독립적인 '완료' 문구는 쓰지 않습니다) */}
                        {(() => {
                          const stage = reservationStageOf({
                            reservationPaymentChoice: ts.row?.reservationPaymentChoice, cardRequestedAt: ts.row?.cardRequestedAt, cardConfirmedAt: ts.row?.cardConfirmedAt,
            paymentStatus: ts.row?.paymentStatus,
                            depositPaid: ts.row?.depositPaid,
                            balancePaid: ts.row?.balancePaid,
                            acceptedAt: ts.row?.acceptedAt,
                            reservationStatus: ts.row?.reservationStatus,
                            depositClaimPending: homeReviewStages(ts.row ?? {}).includes("deposit_waiting"),
                          });
                          return (
                            <span className={`shrink-0 text-xs px-2 py-1 rounded-full font-semibold ${review ? review.kind !== "deposit" ? "bg-payment-review-balance-soft text-payment-review-balance" : "bg-payment-review-soft text-payment-review" : RESERVATION_STAGE_CLASS[stage]}`}>
                              {review ? review.kind === "balance" ? "잔금 확인" : review.kind === "interim" ? "중도금 확인" : "입금 확인" : RESERVATION_STAGE_LABEL[stage]}
                            </span>
                          );
                        })()}
                      </div>
                      <div className="text-sm text-[#6B7280] mt-2">
                        {e.moveDate || "-"} · {e.fromAddress || "?"} → {e.toAddress || "?"}
                      </div>
                      <div className="text-sm text-[#6B7280]">
                        출발지 평수{" "}
                        <b className={e.sizeTab?.trim() ? "text-[#25282D]" : "text-[#D95C5C]"}>
                          {e.sizeTab?.trim() || "미입력"}
                        </b>
                      </div>
                      <div className="text-sm text-[#6B7280]">
                        도착지 평수{" "}
                        <b className={e.toSizeTab?.trim() ? "text-[#25282D]" : "text-[#D95C5C]"}>
                          {e.toSizeTab?.trim() || "미입력"}
                        </b>
                      </div>
                      <div className="mt-1 flex items-center justify-between">
                        <span className="text-lg font-black text-[#25282D]">{won(e.total)}</span>
                        <span className="text-[13px] font-bold text-[#94A3B8]">
                          {open ? "닫기 ▲" : "자세히 ▾"}
                        </span>
                      </div>
                    </button>
                    {open && (
                      <>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <span
                            className={`text-[13px] px-2 py-1 rounded-full font-semibold ${ts.tone}`}
                          >
                            {ts.text}
                          </span>
                          {ts.row && (
                            <span className="text-xs text-[#6B7280]">
                              약관 {ts.row.termsVersion}
                              {ts.row.acceptedAt
                                ? ` · 동의 ${new Date(ts.row.acceptedAt).toLocaleString("ko-KR")}`
                                : ""}
                            </span>
                          )}
                        </div>
                        {ts.row?.acceptedAt && (
                          <div className="mt-2 rounded-xl bg-[#EAF2FC] px-3 py-2 text-[12.5px] font-bold text-[#1D4ED8]">
                            {ts.row.paymentStatus === "completed" ? "결제가 완료되었습니다" : ts.row.depositPaid > 0 || ts.row.cardConfirmedAt ? "예약이 확정되었습니다 · 계약 달력에 표시됩니다" : "예약 요청이 접수되었습니다 · 예약금 확인 후 달력에 표시됩니다"}
                          </div>
                        )}
                        {ts.row &&
                          (() => {
                            const n = noticeOf(e.id);
                            const sent = ["sent", "success", "accepted", "delivered"].includes(String(n?.status ?? ""));
                            const open = !!openLog[e.id];
                            const summary = [
                              ts.row.viewCount
                                ? `열람 ${ts.row.viewCount}회`
                                : ts.row.firstViewedAt
                                  ? "열람함"
                                  : "미열람",
                              ts.row.acceptedAt ? "예약 요청" : null,
                              ts.row.acceptedAt
                                ? sent
                                  ? "알림 발송"
                                  : n
                                    ? "알림 실패"
                                    : null
                                : null,
                            ]
                              .filter(Boolean)
                              .join(" · ");
                            return (
                              <div className="mt-2">
                                <button
                                  onClick={() => toggleLog(e.id)}
                                  className="flex w-full items-center justify-between rounded-xl bg-[#F7F8F5] px-3 py-2 text-[12.5px] font-bold text-[#6B7280]"
                                >
                                  <span className="truncate">{summary}</span>
                                  <span className="ml-2 shrink-0 text-[#6B7280]">
                                    {open ? "닫기" : "기록 보기"}
                                  </span>
                                </button>
                                {open && (
                                  <div className="mt-2 space-y-2">
                                    {ts.row.acceptedAt && (
                                      <div className="rounded-xl bg-[#F7F8F5] p-2.5">
                                        <div className="text-[12.5px] font-bold text-[#6B7280]">
                                          사장님 알림 문자{" "}
                                          {sent ? (
                                            <span className="text-[#3E9B78]">
                                              발송 완료 {n?.toMasked ? `(${n.toMasked})` : ""}
                                              {n?.sentAt
                                                ? ` · ${new Date(n.sentAt).toLocaleString("ko-KR")}`
                                                : ""}
                                            </span>
                                          ) : n ? (
                                            <span className="text-[#D95C5C]">발송 실패</span>
                                          ) : (
                                            <span className="text-[#6B7280]">기록 없음</span>
                                          )}
                                        </div>
                                        {!sent && n?.errorMessage && (
                                          <div className="mt-1 text-[12px] font-semibold text-[#D95C5C]">
                                            {n.errorMessage}
                                          </div>
                                        )}
                                        {!sent && (
                                          <button
                                            onClick={() => doResend(e.id)}
                                            disabled={resending === e.id}
                                            className="mt-2 w-full rounded-xl bg-[#F7F8F5] py-2 text-[13px] font-bold text-[#25282D] disabled:opacity-50"
                                          >
                                            {resending === e.id
                                              ? "발송 중…"
                                              : "사장님 알림 다시 보내기"}
                                          </button>
                                        )}
                                      </div>
                                    )}
                                    <div className="rounded-xl bg-[#F7F8F5] p-2.5 text-[12.5px] text-[#6B7280]">
                                      <div className="font-bold">고객 열람 기록</div>
                                      <div className="mt-0.5 text-[#6B7280]">
                                        {ts.row.firstViewedAt
                                          ? `최초 열람 ${new Date(ts.row.firstViewedAt).toLocaleString("ko-KR")}`
                                          : "아직 열지 않았습니다"}
                                      </div>
                                      {ts.row.lastViewedAt && (
                                        <div className="text-[#6B7280]">
                                          최근 열람{" "}
                                          {new Date(ts.row.lastViewedAt).toLocaleString("ko-KR")} ·
                                          열람 {ts.row.viewCount}회
                                        </div>
                                      )}
                                      {ts.row.termsViewedAt && (
                                        <div className="text-[#6B7280]">
                                          약관 확인{" "}
                                          {new Date(ts.row.termsViewedAt).toLocaleString("ko-KR")}
                                        </div>
                                      )}
                                      {ts.row.acceptedAt && (
                                        <div className="font-semibold text-[#3E9B78]">
                                          예약 요청{" "}
                                          {new Date(ts.row.acceptedAt).toLocaleString("ko-KR")}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })()}
                        {ts.row?.reservationPaymentChoice === "onsite_card" ? <CardReservationPanel row={ts.row} onSaved={loadTerms} /> : ts.row && <DepositPanel estimateId={e.id} storage={e.moveType === "보관이사" || e.storageEnabled === true} onSaved={loadTerms} />}
                        {ts.row && ts.row.reservationPaymentChoice !== "onsite_card" && (
                          <PaymentPanel
                            estimateId={e.id}
                            total={ts.row.total}
                            quotedDeposit={plannedDeposit(ts.row.total)}
                            storage={usesStorage(e)}
                            row={ts.row}
                            onSaved={loadTerms}
                          />
                        )}
                        {ts.row && <ReminderPanel estimateId={e.id} />}

                        {e.intakeRequestId && intakeById.get(e.intakeRequestId) && (
                          <VisitScheduleBox row={intakeById.get(e.intakeRequestId)!} onWrite={() => startVisitWrite(e)} />
                        )}
                        <div className="flex gap-2 mt-3">
                          <button
                            onClick={() => loadEstimateToStep1(e.id)}
                            className="flex-1 py-2 rounded-xl bg-[#F7F8F5] text-[#25282D] text-sm font-semibold"
                          >
                            상세 보기
                          </button>
                          <button
                            onClick={() => {
                              contractDelete.ask(e.id);
                            }}
                            aria-label={`${e.customerName || "이름 없음"} 견적 삭제`}
                            className="px-3 py-2 rounded-xl bg-[#FBEAEA] text-[#D95C5C]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleCard(e.id)}
                          className="mt-2 w-full py-2 text-[13px] font-bold text-[#94A3B8]"
                        >
                          닫기 ▲
                        </button>
                      </>
                    )}
                  </>
                );
              })()}
            </Card>
            </div>
          );
        })}
            </div>
          );
        })}
      </div>
      <BottomNav />
      <DeleteContractDialog
        open={contractDelete.open}
        busy={contractDelete.busy}
        error={contractDelete.error}
        disabled={contractDelete.forbidden}
        onCancel={contractDelete.cancel}
        onConfirm={contractDelete.confirm}
        archiveItem={(() => {
          const item = archived.find((row) => row.estimateId === contractDelete.target);
          return item ? { customerName: item.customerName, estimateId: item.estimateId, moveDate: item.moveDate, total: won(item.total) } : undefined;
        })()}
      />
    </MobileShell>
  );
}

// ============ Customers ============
export function Customers() {
  const { estimates: allEstimates, setScreen, loadEstimate } = useApp();
  const intakeRows = useIntakeRequests();
  const [q, setQ] = useState("");
  const [custOpen, setCustOpen] = useState<Record<string, boolean>>({});
  /** 자동 정리·삭제된 견적은 고객 관리에서도 숨깁니다 (자료는 서버에 보존) */
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());
  useEffect(() => {
    listDeletedEstimateIds().then((r) => { if (r?.ok) setHiddenIds(new Set(r.ids)); }).catch(() => {});
  }, []);
  const estimates = allEstimates.filter((e) => !hiddenIds.has(e.id));
  /** 고객별 최신 실제 예약 단계를 표시합니다. */
  const [termsRows, setTermsRows] = useState<TermsStatusRow[]>([]);
  const [archivedRows, setArchivedRows] = useState<ArchivedContractRow[]>([]);
  useEffect(() => {
    let alive = true;
    const load = () => {
      getTermsStatuses({ data: {} })
        .then((r) => {
          if (alive && r.ok) setTermsRows(r.rows);
        })
        .catch(() => {});
      listArchivedContracts()
        .then((rows) => {
          if (alive) setArchivedRows(rows);
        })
        .catch(() => {});
    };
    load();
    // 결제완료 저장 후 바로 다시 불러옵니다
    window.addEventListener("jimpick:payment-updated", load);
    return () => {
      alive = false;
      window.removeEventListener("jimpick:payment-updated", load);
    };
  }, []);
  const contractOf = (estimateId: string) => {
    const r = termsRows.find((t) => t.estimateId === estimateId);
    if (!r) return null;
    return reservationStageOf({
      reservationPaymentChoice: r.reservationPaymentChoice, cardRequestedAt: r.cardRequestedAt, cardConfirmedAt: r.cardConfirmedAt,
      paymentStatus: r.paymentStatus,
      depositPaid: r.depositPaid,
      balancePaid: r.balancePaid,
      acceptedAt: r.acceptedAt,
      reservationStatus: r.reservationStatus,
      depositClaimPending: Boolean(r.depositClaimId),
    });
  };
  const map = new Map<
    string,
    {
      id: string;
      name: string;
      phone: string;
      last: number;
      count: number;
      lastAmount: number;
      ids: string[];
      moveDate?: string;
    }
  >();
  // 홈 고객 현황과 같은 공통 기준: 현재 견적(보관·삭제·취소 제외)의 고객만 셉니다
  const stats = buildEstimateStats({ estimates, termsRows, archived: archivedRows });
  const currentEstimates = estimates.filter((e) => stats.currentIds.has(e.id) && !stats.archivedIds.has(e.id));
  for (const e of currentEstimates) {
    const k = customerKeyOf(e);
    if (!k) continue;
    const cur = map.get(k);
    if (!cur || e.createdAt > cur.last) {
      map.set(k, {
        id: e.id,
        name: e.customerName,
        phone: e.phone,
        last: e.createdAt,
        count: (cur?.count || 0) + 1,
        lastAmount: e.total,
        ids: [...(cur?.ids ?? []), e.id],
        moveDate: e.moveDate,
      });
    } else {
      cur.count += 1;
      cur.ids.push(e.id);
    }
  }
  // 완료 보관함으로 옮긴 고객은 고객 관리(활성 고객)에서 빠지고 완료 보관함에서만 보입니다
  void archivedRows;
  const list = Array.from(map.values()).filter(
    (c) => !q || c.name.includes(q) || c.phone.includes(q),
  );
  return (
    <MobileShell>
      <TopBar title="고객 관리" onBack={() => setScreen("home")} />
      <div className="p-4 space-y-3 flex-1 overflow-auto pb-24">
        <TextInput placeholder="고객 검색" value={q} onChange={(e) => setQ(e.target.value)} />
        {list.length === 0 && (
          <div className="text-center text-[#6B7280] py-16">고객 정보가 없습니다.</div>
        )}
        {(() => {
          const gm = new Map<string, typeof list>();
          for (const c of list) {
            const t = parseMoveDate(c.moveDate);
            const k = t === null ? "undated" : new Date(t).toISOString().slice(0, 7);
            gm.set(k, [...(gm.get(k) ?? []), c]);
          }
          const keys = [...gm.keys()].filter((k) => k !== "undated").sort().reverse();
          if (gm.has("undated")) keys.push("undated");
          // 기본 펼침은 이번 달(한국시간). 이번 달 고객이 없으면 가장 가까운 다음 달, 그것도 없으면 첫 묶음.
          const curMonth = seoulMonthKey();
          const defKey = gm.has(curMonth)
            ? curMonth
            : (keys.find((k) => k !== "undated" && k > curMonth) ?? keys[0]);
          return keys.map((k) => {
            const open = q ? true : (custOpen[k] ?? k === defKey);
            const rows = [...gm.get(k)!].sort((a, b) => (parseMoveDate(a.moveDate) ?? 0) - (parseMoveDate(b.moveDate) ?? 0));
            const title = k === "undated" ? "이사 날짜 미정" : `${Number(k.slice(0, 4))}년 ${Number(k.slice(5))}월`;
            return (
              <div key={k} className="space-y-3">
                <button type="button" onClick={() => setCustOpen((p) => ({ ...p, [k]: !open }))}
                  className="w-full flex items-center justify-between rounded-2xl bg-[#EEF1F5] px-4 py-2.5 font-black text-[#25282D]">
                  <span>{title} · {rows.length}명</span>
                  <span className="text-sm font-bold text-[#6B7280]">{open ? "접기 ▲" : "펼치기 ▼"}</span>
                </button>
                {open && rows.map(renderCustomer)}
              </div>
            );
          });
        })()}
        {false && list.map(renderCustomer)}
      </div>
      <BottomNav />
    </MobileShell>
  );
  function renderCustomer(c: (typeof list)[number]) {
          const stages = c.ids.map((id) => contractOf(id)).filter((stage): stage is NonNullable<typeof stage> => Boolean(stage));
          const rank = ["estimate_notice", "card_waiting", "reservation_request", "deposit_waiting", "reservation_confirmed", "payment_completed"] as const;
          const customerStage = stages.reduce(
            (best, stage) => rank.indexOf(stage) > rank.indexOf(best) ? stage : best,
            "estimate_notice" as (typeof rank)[number],
          );
          return (
          // 카드를 누르면 이 고객의 최근 견적서를 바로 엽니다
          <Card
            key={c.id}
            onClick={() => {
              tap("soft");
              loadEstimate(c.id);
            }}
            className="cursor-pointer active:scale-[0.99]"
          >
            <div className="flex justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-bold">{c.name}</span>
                  <span className={`rounded-full px-1.5 py-[1px] text-[10.5px] font-black ${RESERVATION_STAGE_CLASS[customerStage]}`}>
                    {RESERVATION_STAGE_LABEL[customerStage]}
                  </span>
                </div>
                <div className="text-xs text-[#6B7280]">{formatTel(c.phone)}</div>
                <div className="text-xs text-[#6B7280] mt-1">
                  최근: {new Date(c.last).toLocaleDateString("ko-KR")} · {c.count}회
                </div>
                <div className="text-[11px] font-bold text-[#25282D] mt-1">눌러서 견적서 보기</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-bold text-[#25282D]">{won(c.lastAmount)}</div>
                <div className="flex gap-1 mt-2">
                  {/* 전화·문자는 카드 열기와 겹치지 않게 클릭 전파를 막습니다 */}
                  <a
                    href={`tel:${c.phone}`}
                    onClick={(e) => e.stopPropagation()}
                    className="p-2 bg-[#F7F8F5] rounded-lg"
                  >
                    <Phone className="w-4 h-4 text-[#25282D]" />
                  </a>
                  <a
                    href={`sms:${c.phone}`}
                    onClick={(e) => e.stopPropagation()}
                    className="p-2 bg-[#F7F8F5] rounded-lg"
                  >
                    <MessageSquare className="w-4 h-4 text-[#25282D]" />
                  </a>
                </div>
                {(() => { const ir = findIntakeFor(intakeRows, c.ids, c.phone); return ir ? <div className="mt-1"><IntakeStatusChip row={ir} /></div> : null; })()}
              </div>
            </div>
          </Card>
          );
  }
}

// ============ Settings ============
/**
 * 사업자 정보 수정·저장 카드.
 * 로그인한 사장님의 Supabase 프로필(profiles)에 저장하며,
 * 사업자등록증은 비공개 Storage 버킷에 올립니다.
 */
export function BusinessInfoCard({ onNeedLogin, onSavedPhone }: { onNeedLogin: () => void; onSavedPhone?: (phone: string) => void }) {
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [companyName, setCompanyName] = useState("");
  const updateBlocked = useRef(false);
  updateBlocked.current = editing || saving;
  useEffect(() => protectAppUpdate(() => updateBlocked.current), []);
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const [bizNo, setBizNo] = useState(""); // 숫자만 보관
  const [certPath, setCertPath] = useState("");
  // 업체 도장 — 견적서 인쇄·PDF 서명란에 찍힙니다(본인 업체 폴더에만 저장).
  const [stampPath, setStampPath] = useState("");
  const [stampPreview, setStampPreview] = useState<string | null>(null);
  const [pickedStamp, setPickedStamp] = useState<File | null>(null);
  const [pickedStampUrl, setPickedStampUrl] = useState<string | null>(null);
  const [stampRemoved, setStampRemoved] = useState(false);
  const [stampError, setStampError] = useState("");
  const stampRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (!pickedStamp) { setPickedStampUrl(null); return; }
    const url = URL.createObjectURL(pickedStamp);
    setPickedStampUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [pickedStamp]);
  const resetStampPick = () => {
    setPickedStamp(null); setStampRemoved(false); setStampError("");
    if (stampRef.current) stampRef.current.value = "";
  };

  // 새로 고른 파일(저장 시 업로드) — 취소 시 버려집니다.
  const [pickedFile, setPickedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  const load = async () => {
    try {
      const r = await getCompanyDefaults();
      if (r.ok) {
        setCompanyName(r.data.companyName);
        setOwnerName(r.data.ownerName);
        setPhone(r.data.phone);
        onSavedPhone?.(r.data.phone);
        setBizNo((r.data.businessNumber || "").replace(/[^0-9]/g, ""));
        setCertPath(r.data.certPath);
        const stamp = r.data.stampPath ?? "";
        setStampPath(stamp);
        setStampPreview(stamp ? await stampSignedUrl(stamp) : null);
      }
    } catch {
      /* 세션 준비 전 — 편집 시작할 때 다시 시도됩니다 */
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    void load();
  }, []);

  const startEdit = () => {
    setFileError("");
    setPickedFile(null);
    resetStampPick();
    setEditing(true);
  };
  const cancelEdit = () => {
    setEditing(false);
    setPickedFile(null);
    setFileError("");
    resetStampPick();
    if (fileRef.current) fileRef.current.value = "";
    void load(); // 저장하지 않은 입력은 되돌립니다
  };

  const pickFile = (e: ReactChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    setFileError("");
    if (!f) {
      setPickedFile(null);
      return;
    }
    const invalid = validateCertFile(f);
    if (invalid) {
      setFileError(invalid);
      setPickedFile(null);
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    setPickedFile(f);
  };

  const viewCert = async () => {
    const url = await certSignedUrl(certPath);
    if (!url) {
      toast.error("사업자등록증을 여는 데 실패했습니다. 다시 로그인했는지 확인해 주세요.");
      return;
    }
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const save = async () => {
    if (saving) return; // 중복 저장 방지
    if (bizNo && !isValidBusinessNumber(bizNo)) {
      toast.error("사업자등록번호는 숫자 10자리로 입력해 주세요.");
      return;
    }
    setSaving(true);
    try {
      // 1) 새 파일이 있으면 먼저 비공개 버킷에 업로드하고 경로를 받습니다.
      let nextCertPath = certPath;
      if (pickedFile) {
        const up = await uploadCert(pickedFile, certPath || null);
        if (!up.ok || !up.path) {
          if (/로그인/.test(up.error ?? "")) onNeedLogin();
          toast.error("사업자등록증 업로드에 실패했습니다", {
            description: up.error ?? "알 수 없는 오류",
          });
          return; // 실패 시 성공으로 표시하지 않습니다
        }
        nextCertPath = up.path;
      }
      // 도장도 새로 고른 경우에만 올립니다. 삭제를 고르면 연결만 끊고, 저장이 끝난 뒤 파일을 정리합니다.
      let nextStampPath = stampRemoved ? "" : stampPath;
      if (pickedStamp) {
        const up = await uploadStamp(pickedStamp);
        if (!up.ok || !up.path) {
          if (/로그인/.test(up.error ?? "")) onNeedLogin();
          toast.error("도장 이미지 업로드에 실패했습니다", { description: up.error ?? "알 수 없는 오류" });
          return;
        }
        nextStampPath = up.path;
      }

      // 2) 프로필(profiles)에 저장 — 넘긴 항목만 갱신됩니다.
      const r = await saveCompanyDefaults({
        data: {
          companyName,
          ownerName,
          phone,
          businessNumber: bizNo,
          certPath: nextCertPath,
          stampPath: nextStampPath,
        },
      });
      if (!r.ok) {
        // 연결되지 못한 새 도장 파일은 남기지 않습니다.
        if (pickedStamp && nextStampPath !== stampPath) void removeStampFile(nextStampPath);
        toast.error("사업자 정보를 저장하지 못했습니다", {
          description: r.error ?? "알 수 없는 오류",
        });
        return;
      }
      if (nextStampPath !== stampPath) {
        if (stampPath) void removeStampFile(stampPath);
        setStampPath(nextStampPath);
        setStampPreview(nextStampPath ? await stampSignedUrl(nextStampPath) : null);
      }
      resetStampPick();

      setCertPath(nextCertPath);
      onSavedPhone?.(phone);
      setPickedFile(null);
      if (fileRef.current) fileRef.current.value = "";
      setEditing(false);
      toast.success("사업자 정보를 저장했습니다");
    } catch (err) {
      toast.error("저장 중 오류가 발생했습니다", {
        description: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="font-bold">사업자 정보</div>
        {!editing && (
          <button
            onClick={startEdit}
            disabled={loading}
            className="text-sm font-bold text-[#25282D] disabled:opacity-50"
          >
            사업자 정보 수정
          </button>
        )}
      </div>

      <Field label="상호명">
        <TextInput
          value={companyName}
          onChange={(e) => setCompanyName(e.target.value)}
          disabled={!editing}
          placeholder="예: 믿음 이사"
        />
      </Field>
      <Field label="대표자명">
        <TextInput
          value={ownerName}
          onChange={(e) => setOwnerName(e.target.value)}
          disabled={!editing}
          placeholder="예: 홍길동"
        />
      </Field>
      <Field label="연락처">
        <TextInput
          value={formatTel(phone)}
          inputMode="tel"
          onChange={(e) => onFormatted(e, formatTel, setPhone)}
          disabled={!editing}
          placeholder="010-0000-0000"
        />
      </Field>
      <Field label="사업자등록번호">
        {editing ? (
          <TextInput
            value={formatBizNo(bizNo)}
            inputMode="numeric"
            onChange={(e) => onFormatted(e, formatBizNo, (v) => setBizNo(digitsOnly(v).slice(0, 10)))}
            placeholder="123-45-67890"
          />
        ) : (
          <TextInput
            value={bizNo ? formatBusinessNumber(bizNo) : ""}
            disabled
            placeholder="미입력"
          />
        )}
      </Field>

      <div className="space-y-1.5">
        <div className="text-sm font-semibold text-[#6B7280]">사업자등록증</div>
        {certPath ? (
          <button onClick={viewCert} className="text-sm font-bold text-[#25282D] underline">
            등록된 사업자등록증 보기
          </button>
        ) : (
          <div className="text-sm text-[#9AA3AF]">등록된 파일 없음</div>
        )}
        {editing && (
          <>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,application/pdf"
              onChange={pickFile}
              className="block w-full text-sm text-[#6B7280] file:mr-3 file:rounded-lg file:border-0 file:bg-[#F7F8F5] file:px-3 file:py-2 file:text-[#25282D] file:font-bold"
            />
            <div className="text-xs text-[#9AA3AF]">JPG · PNG · PDF, 10MB 이하 · 비공개 저장</div>
            {pickedFile && <div className="text-xs text-[#3E9B78]">선택됨: {pickedFile.name}</div>}
            {fileError && <div className="text-xs font-bold text-[#D95C5C]">{fileError}</div>}
          </>
        )}
      </div>

      <div className="space-y-1.5">
        <div className="text-sm font-semibold text-[#6B7280]">업체 도장</div>
        <div className="flex items-center gap-3">
          {(pickedStampUrl || (stampPreview && !stampRemoved)) ? (
            <img
              src={pickedStampUrl ?? stampPreview ?? ""}
              alt="업체 도장"
              className="h-16 w-16 shrink-0 rounded-lg border border-[#E5E7EB] bg-white object-contain"
            />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-[#E5E7EB] text-sm text-[#9AA3AF]">(인)</div>
          )}
          <div className="min-w-0 text-xs text-[#6B7280]">
            {pickedStamp ? "저장을 누르면 이 도장으로 바뀝니다." : stampPath && !stampRemoved ? "견적서 인쇄·PDF의 대표자명 옆에 찍힙니다." : "등록된 도장 없음 · 견적서에는 (인)으로 표시됩니다."}
          </div>
        </div>
        {editing && (
          <>
            <input
              ref={stampRef}
              type="file"
              accept={STAMP_ACCEPT}
              aria-label="업체 도장 이미지"
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                setStampError("");
                if (!f) { setPickedStamp(null); return; }
                const invalid = validateStampFile(f);
                if (invalid) { setStampError(invalid); setPickedStamp(null); e.target.value = ""; return; }
                setStampRemoved(false);
                setPickedStamp(f);
              }}
              className="block w-full text-sm text-[#6B7280] file:mr-3 file:rounded-lg file:border-0 file:bg-[#F7F8F5] file:px-3 file:py-2 file:text-[#25282D] file:font-bold"
            />
            <div className="text-xs text-[#9AA3AF]">투명 배경 PNG 권장 · PNG · JPG, 2MB 이하 · 비공개 저장</div>
            {stampPath && !stampRemoved && !pickedStamp && (
              <button type="button" onClick={() => setStampRemoved(true)} className="text-xs font-bold text-[#D95C5C] underline">
                등록된 도장 삭제
              </button>
            )}
            {stampRemoved && !pickedStamp && <div className="text-xs text-[#D95C5C]">저장을 누르면 도장이 삭제됩니다.</div>}
            {stampError && <div className="text-xs font-bold text-[#D95C5C]">{stampError}</div>}
          </>
        )}
      </div>

      {editing && (
        <div className="flex gap-2 pt-1">
          <button
            onClick={cancelEdit}
            disabled={saving}
            className="flex-1 py-2.5 rounded-xl bg-white border border-[#E5E7EB] font-bold disabled:opacity-50"
          >
            취소
          </button>
          <button
            onClick={save}
            disabled={saving}
            className="flex-1 py-2.5 rounded-xl bg-[#3578C8] text-white font-bold disabled:opacity-60"
          >
            {saving ? "저장 중…" : "저장"}
          </button>
        </div>
      )}
    </Card>
  );
}

/** 문자 기본 문구 — 업체(company_id)별로 저장하고 견적서·예약금·전날 문자에 실제로 넣습니다 */
function SmsTemplateCard() {
  const [text, setText] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => {
    let alive = true;
    getCompanyDefaults()
      .then((r) => {
        if (!alive) return;
        if (!r.ok) setLoadError(r.error ?? "저장된 문구를 불러오지 못했습니다.");
        else setText(r.data.smsTemplate);
        setLoaded(true);
      })
      .catch((e) => {
        if (!alive) return;
        setLoadError(e instanceof Error ? e.message : "저장된 문구를 불러오지 못했습니다.");
        setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, []);
  const save = async () => {
    if (saving) return;
    setSaving(true);
    setMsg(null);
    try {
      const r = await saveCompanyDefaults({ data: { smsTemplate: text } });
      if (!r.ok) setMsg({ ok: false, text: `저장하지 못했습니다: ${r.error ?? "알 수 없는 오류"}` });
      else {
        setMsg({ ok: true, text: "문자 기본 문구가 저장되었습니다" });
        toast.success("문자 기본 문구가 저장되었습니다");
      }
    } catch (e) {
      setMsg({ ok: false, text: `저장하지 못했습니다: ${e instanceof Error ? e.message : String(e)}` });
    } finally {
      setSaving(false);
    }
  };
  return (
    <Card className="space-y-3">
      <div className="font-bold">문자 기본 문구</div>
      <textarea
        value={text}
        maxLength={500}
        disabled={!loaded}
        onChange={(e) => setText(e.target.value)}
        placeholder="예: 안녕하세요, 믿음이사입니다. 요청하신 이사 견적을 안내드립니다."
        className="w-full px-4 py-3 rounded-xl border border-[#E5E7EB] bg-white text-sm min-h-24"
        aria-label="문자 기본 문구"
      />
      <div className="text-xs text-[#6B7280]">
        견적서·예약금·이사 전날 문자 맨 위에 들어갑니다. 링크는 넣지 마세요(자동으로 빠집니다).
      </div>
      {loadError && <div className="text-xs font-bold text-[#D95C5C]">{loadError}</div>}
      <button
        type="button"
        onClick={() => void save()}
        disabled={saving || !loaded}
        className="w-full py-2.5 rounded-xl bg-[#3578C8] text-white font-bold disabled:opacity-60"
      >
        {saving ? "저장 중…" : "문구 저장"}
      </button>
      {msg && (
        <div role="status" className={`text-sm font-bold ${msg.ok ? "text-[#3E9B78]" : "text-[#D95C5C]"}`}>
          {msg.text}
        </div>
      )}
    </Card>
  );
}

export function SettingsScreen() {
  const { logout, setScreen, draft, aiScanEnabled, setAiScanEnabled } = useApp();
  const { entitlement: settingsEnt } = useEntitlement();
  const [pricing, setPricing] = useState<Pricing>(DEFAULT_PRICING);
  const [savedPhone, setSavedPhone] = useState<string | null>(null);
  const [truck35Price, setTruck35Price] = useState<number | null>(null);
  const [vehicleLoaded, setVehicleLoaded] = useState(false);
  const [vehicleMessage, setVehicleMessage] = useState<string | null>(null);
  const readVehicleDefaults = useServerFn(getCompanyDefaults);
  const saveVehicleDefaults = useServerFn(saveCompanyDefaults);
  const queryClient = useQueryClient();
  useEffect(() => {
    let alive = true;
    void readVehicleDefaults().then(r => {
      if (!alive) return;
      if (!r.ok) { setVehicleMessage("3.5톤 단가를 읽지 못했습니다. 설정을 다시 열어 주세요."); return; }
      setTruck35Price(r.data.truck35Price ?? null); setVehicleLoaded(true);
    }).catch(() => { if (alive) setVehicleMessage("3.5톤 단가를 읽지 못했습니다. 설정을 다시 열어 주세요."); });
    return () => { alive = false; };
  }, [readVehicleDefaults]);
  const vehicleSave = useMutation({
    mutationFn: async () => {
      const result = await saveVehicleDefaults({ data: { truck35Price } });
      if (!result.ok) throw new Error("3.5톤 단가를 저장하지 못했습니다. 다시 시도해 주세요.");
    },
    onSuccess: () => { setVehicleMessage("3.5톤 단가를 저장했습니다. 다음 차량 선택부터 적용됩니다."); void queryClient.invalidateQueries({ queryKey: ["company-defaults"] }); },
    onError: error => setVehicleMessage(error.message),
  });
  useEffect(() => setPricing(getPricing()), []);
  const setP = (patch: Partial<Pricing>) => {
    const next = { ...pricing, ...patch };
    setPricing(next);
    savePricing(next);
  };
  return (
    <MobileShell>
      <TopBar title="설정" onBack={() => setScreen("home")} />
      <div className="p-4 space-y-3 flex-1 overflow-auto pb-24">
        <div className="flex items-center justify-between gap-4 border-b border-border px-1 py-4">
          <label htmlFor="ai-scan-enabled" className="font-bold text-foreground">AI 촬영 사용</label>
          <Switch id="ai-scan-enabled" checked={aiScanEnabled} onCheckedChange={(enabled) => {
            if (!setAiScanEnabled(enabled)) toast.error("설정을 저장하지 못했습니다. 다시 시도해 주세요.");
          }} />
        </div>
        {/* 서비스 최고관리자 전용 메뉴 — 서버에서 확인한 권한만 사용합니다 */}
        {settingsEnt?.isSuperAdmin && (
          <button
            onClick={() => {
              tap();
              setScreen("adminAccounts");
            }}
            className="w-full rounded-2xl border border-[#BFE3D3] bg-[#E7F3EE] p-4 text-left"
          >
            <div className="text-base font-bold text-[#3E9B78]">업체 계정 관리</div>
            <div className="mt-1 text-xs font-medium text-[#3E9B78]">
              업체별 가입일 · 무료체험 · 구독 · 결제 · 문자 사용량 확인
            </div>
          </button>
        )}
        <button
          onClick={() => {
            tap();
            setScreen("subscription");
          }}
          className="w-full text-left rounded-2xl p-4 text-white font-bold shadow-[0_6px_0_#285C99]"
          style={{ background: "linear-gradient(135deg, #3578C8 0%, #3578C8 100%)" }}
        >
          <div className="text-base">구독 · 결제 관리</div>
          <div className="text-xs font-medium opacity-90 mt-1">요금제 변경, 결제 내역 확인</div>
        </button>
        {/* 업체 화면에는 문자 사용 가능 여부와 내 업체 발송 현황만 보여 줍니다 */}
        {!settingsEnt?.isSuperAdmin && savedPhone !== null && !hasSavedNoticePhone(savedPhone) && <SmsNoticeCard />}
        <BusinessInfoCard onNeedLogin={() => setScreen("login")} onSavedPhone={setSavedPhone} />
        {/* 문자발송 설정·시험 발송은 서비스 관리자 전용입니다 */}
        {settingsEnt?.isSuperAdmin && (
          <SmsConnectionCard
            ownerPhone={draft.staffPhone ?? ""}
            onNeedLogin={() => setScreen("login")}
          />
        )}

        <WorkerContacts />
        <SmsTemplateCard />
        <Card className="space-y-3">
          <div className="font-bold">견적 단가 설정</div>
          <div className="text-xs text-[#6B7280]">
            여기서 저장한 단가로 모든 견적 금액이 자동 계산됩니다.
          </div>
          <div className="space-y-3">
            <Field label="1톤 차량">
              <MoneyInput
                value={pricing.truck1t}
                step={10000}
                onChange={(n) => setP({ truck1t: n })}
                inputClassName="h-14 py-0 leading-[3.5rem] text-[18px] font-bold text-[#25282D]"
              />
            </Field>
            <Field label="3.5톤 차량">
              <MoneyInput disabled={!vehicleLoaded || vehicleSave.isPending} value={truck35Price ?? 0} step={10000} onChange={n => { setTruck35Price(Math.max(0, Math.round(n))); setVehicleMessage(null); }} inputClassName="h-14 py-0 leading-[3.5rem] text-[18px] font-bold text-[#25282D]" />
              {truck35Price == null && <p className="text-sm text-muted-foreground">단가 미설정 · 1대 기준 금액을 입력해 주세요.</p>}
              <button type="button" disabled={!vehicleLoaded || vehicleSave.isPending || truck35Price == null} onClick={() => vehicleSave.mutate()} className="mt-2 w-full rounded-xl bg-primary py-3 font-bold text-primary-foreground disabled:opacity-50">{vehicleSave.isPending ? "저장 중…" : "3.5톤 단가 저장"}</button>
              {vehicleMessage && <p role="status" className="mt-2 text-sm font-bold">{vehicleMessage}</p>}
            </Field>
            <Field label="5톤 차량">
              <MoneyInput
                value={pricing.truck5t}
                step={10000}
                onChange={(n) => setP({ truck5t: n })}
                inputClassName="h-14 py-0 leading-[3.5rem] text-[18px] font-bold text-[#25282D]"
              />
            </Field>
          </div>
          <button
            onClick={() => {
              tap("soft");
              setPricing(DEFAULT_PRICING);
              savePricing(DEFAULT_PRICING);
              toast.success("기본 단가로 되돌렸습니다");
            }}
            className="text-xs text-[#6B7280] underline"
          >
            기본 단가로 되돌리기
          </button>
        </Card>
        <Card className="space-y-2 text-sm">
          <div className="font-bold text-base">구독 안내</div>
          <div>· 가입 후 10일 무료 체험</div>
          <div>· 이후 월 30,000원</div>
          <div>· 약정 없이 언제든 해지 가능</div>
          <div>· 재구독 시 기존 데이터 복원</div>
        </Card>
        <button
          onClick={() => {
            void logout().catch(() => toast.error("로그아웃하지 못했습니다. 다시 시도해 주세요."));
          }}
          className="w-full py-4 rounded-2xl bg-white border border-[#D95C5C] text-[#D95C5C] font-bold flex items-center justify-center gap-2"
        >
          <LogOut className="w-5 h-5" /> 로그아웃
        </button>
      </div>
      <BottomNav />
    </MobileShell>
  );
}

// ============ Stats ============
export function StatsScreen() {
  const { estimates, setScreen } = useApp();
  const [month, setMonth] = useState(() => seoulMonthKey());
  const [ms, setMs] = useState<{ count: number; revenue: number } | null>(null);
  useEffect(() => {
    let alive = true;
    setMs(null);
    getMonthlyStats({ data: { month } })
      .then((r) => { if (alive && r.ok) setMs({ count: r.count, revenue: r.revenue }); })
      .catch(() => {});
    return () => { alive = false; };
  }, [month]);
  const byType = Array.from(
    estimates.reduce(
      (m, e) => m.set(e.moveType, (m.get(e.moveType) ?? 0) + 1),
      new Map<string, number>(),
    ),
  ).sort((a, b) => b[1] - a[1]);
  const maxType = byType[0]?.[1] ?? 1;
  const [yy, mm] = month.split("-").map(Number);
  const navBtn = "w-12 h-11 rounded-2xl bg-white shadow flex items-center justify-center";

  return (
    <MobileShell>
      <TopBar title="통계 확인" onBack={() => setScreen("home")} />
      <div className="p-5 space-y-4 flex-1 overflow-auto pb-24">
        <div className="flex items-center justify-between">
          <button type="button" aria-label="이전 달" className={navBtn} onClick={() => setMonth((k) => shiftMonth(k, -1))}>
            <ChevronLeft className="w-5 h-5 text-[#25282D]" />
          </button>
          <div className="text-lg font-black text-[#25282D]">{yy}년 {mm}월</div>
          <button type="button" aria-label="다음 달" className={navBtn} onClick={() => setMonth((k) => shiftMonth(k, 1))}>
            <ChevronRight className="w-5 h-5 text-[#25282D]" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Card className="py-4">
            <div className="text-xs text-[#6B7280]">전체 견적</div>
            <div className="text-lg font-black text-[#25282D] mt-1">{estimates.length}건</div>
          </Card>
          <Card className="py-4">
            <div className="text-xs text-[#6B7280]">이번 달 견적</div>
            <div className="text-lg font-black text-[#25282D] mt-1">{ms ? `${ms.count}건` : "…"}</div>
          </Card>
        </div>
        <Card className="py-4">
          <div className="text-xs text-[#6B7280]">이번 달 매출</div>
          <div className="text-2xl font-black text-[#25282D] mt-1">{ms ? won(ms.revenue) : "…"}</div>
          <div className="text-xs text-[#6B7280] mt-1">예약금 입금 확인 건만 합산</div>
        </Card>
        <Card className="space-y-3">
          <div className="font-bold">이사 유형별 건수</div>
          {byType.length === 0 && (
            <div className="text-sm text-[#6B7280]">저장된 견적이 없습니다.</div>
          )}
          {byType.map(([name, count]) => (
            <div key={name} className="space-y-1">
              <div className="flex justify-between text-sm">
                <span>{name}</span>
                <span className="font-semibold">{count}건</span>
              </div>
              <div className="h-2 rounded-full bg-[#F7F8F5] overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${(count / maxType) * 100}%`,
                    background: "linear-gradient(90deg, #5B93D6 0%, #3578C8 100%)",
                  }}
                />
              </div>
            </div>
          ))}
        </Card>
      </div>
    </MobileShell>
  );
}

/** 사전 견적요청 카드 안: 방문 견적 일정 저장 + 견적 작성으로 이동 */
function VisitScheduleBox({ row, onWrite }: { row: IntakeRow; onWrite: () => void }) {
  const [date, setDate] = useState(row.visit_date ?? "");
  const [time, setTime] = useState(row.visit_time ?? "");
  const [busy, setBusy] = useState(false);
  useEffect(() => { setDate(row.visit_date ?? ""); setTime(row.visit_time ?? ""); }, [row.visit_date, row.visit_time]);
  const save = async (clear = false) => {
    if (busy) return;
    if (!clear && !date) { toast.error("방문 날짜를 골라 주세요"); return; }
    setBusy(true);
    try {
      const r = await setIntakeVisit({ data: { id: row.id, date: clear ? null : date, time: clear ? null : time || null } });
      if (!r.ok) { toast.error(r.error ?? "방문 일정을 저장하지 못했습니다"); return; }
      toast.success(clear ? "방문 일정을 지웠습니다" : "방문 일정을 저장했습니다");
      await reloadIntakeRequests();
    } catch (err) {
      toast.error("방문 일정을 저장하지 못했습니다", { description: err instanceof Error ? err.message : "" });
    } finally { setBusy(false); }
  };
  const scheduled = row.visit_status === "scheduled" && !!row.visit_date;
  return (
    <div className="mt-3 rounded-xl bg-[#F5F0FF] p-3 space-y-2" data-visit-box>
      <div className="text-[13px] font-black text-[#6B21A8]">{scheduled ? `방문 예정 · ${row.visit_date} ${row.visit_time ?? ""}` : "방문 견적 일정"}</div>
      <div className="grid grid-cols-2 gap-2">
        <input type="date" aria-label="방문 날짜" value={date} onChange={(ev) => setDate(ev.target.value)} className="rounded-lg border border-[#E5E7EB] bg-white px-2 py-2 text-[13px]" />
        <select aria-label="방문 시간" value={time} onChange={(ev) => setTime(ev.target.value)} className="rounded-lg border border-[#E5E7EB] bg-white px-2 py-2 text-[13px]">
          <option value="">시간 미정</option>
          {["9~10시", "10~11시", "11~12시", "12~1시", "1~2시", "2~3시", "3~4시", "4~5시", "5~6시"].map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div className="flex gap-2">
        <button type="button" disabled={busy} onClick={() => save()} className="flex-1 rounded-lg bg-[#7C3AED] py-2 text-[13px] font-bold text-white disabled:opacity-50">{busy ? "저장 중…" : "방문 일정 저장"}</button>
        {scheduled && <button type="button" disabled={busy} onClick={() => save(true)} className="rounded-lg bg-white px-3 py-2 text-[13px] font-bold text-[#6B7280] ring-1 ring-[#E5E7EB]">일정 지우기</button>}
        <button type="button" onClick={onWrite} className="flex-1 rounded-lg bg-[#3578C8] py-2 text-[13px] font-bold text-white">견적 작성</button>
      </div>
    </div>
  );
}

/** 홈 「고객 요청」 — 고객 사전정보 요청·방문 일정 */
export function RequestsScreen() {
  const { setScreen } = useApp();
  return (
    <MobileShell>
      <TopBar title="고객 요청" onBack={() => setScreen("home")} />
      <div className="p-4 flex-1 overflow-auto pb-24"><RequestsScreenBody /></div>
    </MobileShell>
  );
}
