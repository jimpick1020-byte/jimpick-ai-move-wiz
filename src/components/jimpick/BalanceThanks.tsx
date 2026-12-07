import { useEffect, useState } from "react";
import { CharacterImg } from "./CharacterGuide";

/**
 * 잔금 입금 알림이 저장된 뒤에만 보이는 전체 감사 화면.
 * 준비된 캐릭터 그림만 다시 쓰며(생성 API 호출 없음), 약 5초 뒤 창 닫기를 시도합니다.
 * 브라우저가 닫기를 막으면 안내 문구만 남기고 견적서로 되돌아가지 않습니다.
 */
export function BalanceThanks() {
  const [closeBlocked, setCloseBlocked] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => {
      try { window.close(); } catch { /* 닫기 미지원 */ }
      // 닫히지 않았으면(일반 브라우저) 안내만 표시합니다.
      window.setTimeout(() => setCloseBlocked(true), 300);
    }, 5000);
    return () => window.clearTimeout(t);
  }, []);
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-5 bg-background px-6 text-center" data-balance-thanks role="status">
      <style>{`
        @keyframes jp-thanks-bow { 0%,100% { transform: rotate(0deg) translateY(0); } 40%,60% { transform: rotate(-8deg) translateY(6px); } }
        @keyframes jp-thanks-wave { 0%,100% { transform: rotate(0deg); } 25% { transform: rotate(14deg); } 75% { transform: rotate(-10deg); } }
        @keyframes jp-thanks-pop { from { opacity: 0; transform: scale(.9); } to { opacity: 1; transform: scale(1); } }
        @media (prefers-reduced-motion: reduce) { [data-thanks-anim] { animation: none !important; } }
      `}</style>
      <div className="relative" data-thanks-anim style={{ animation: "jp-thanks-bow 1.6s ease-in-out infinite", transformOrigin: "50% 90%" }}>
        <CharacterImg pose="thumbsup" size={200} priority />
        <span aria-hidden data-thanks-anim className="absolute -right-3 top-6 text-5xl" style={{ animation: "jp-thanks-wave .8s ease-in-out infinite", transformOrigin: "20% 90%" }}>👋</span>
      </div>
      <div data-thanks-anim className="relative max-w-sm rounded-3xl bg-primary/10 px-6 py-5 text-[22px] font-black leading-snug text-foreground" style={{ animation: "jp-thanks-pop .4s ease-out" }}>
        감사합니다!
        <br />
        좋은 하루 보내시고, 늘 행복하세요!
      </div>
      <p className="text-[15px] font-semibold text-muted-foreground">잔금 입금 알림이 업체에 전달되었습니다.</p>
      {closeBlocked && <p className="text-[15px] font-bold text-foreground">이 창을 닫으면 받으신 문자로 돌아갈 수 있습니다.</p>}
    </div>
  );
}
