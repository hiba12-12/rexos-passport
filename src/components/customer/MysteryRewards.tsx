"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { MysterySession } from "@/types/mystery";
import type { PassportData, PassportReward } from "@/types/passport";
import {
  Gift, LockKeyhole, Sparkles, CircleCheck, X,
  ArrowRight, ArrowLeft, CreditCard, LoaderCircle,
} from "lucide-react";

type Props = {
  language: "en" | "ar";
  passport: PassportData;
};

const translations = {
  en: {
    nextReward: "Next Reward",
    mysteryReward: "Mystery Reward",
    collectMore: "Collect {count} more stamps to reveal your surprise.",
    reveal: "Reveal Your Reward",
    ready: "Your mystery reward is waiting for you!",
    rewardTime: "It's Reward Time!",
    completed: "You've collected all {count} stamps.",
    chooseCard: "Choose one card to discover your mystery reward.",
    mystery: "MYSTERY REWARD",
    card: "Card",
    yourReward: "YOUR REWARD",
    congratulations: "Congratulations!",
    readyToClaim: "Ready to Claim",
    claimDescription: "Show your reward to the cashier on your next visit.",
    lockedSelection: "Your selection is confirmed and cannot be changed.",
    close: "Close",
    viewReward: "View Your Reward",
    loading: "Loading your reward…",
    revealing: "Revealing your reward…",
    loadError: "Unable to load your cards. Please try again or contact the cashier.",
    revealError: "Unable to confirm the selection. Reload your cards before trying again.",
    reload: "Reload Cards",
    cycleChanged: "Your passport has changed. Please reload your passport.",
  },
  ar: {
    nextReward: "المكافأة القادمة",
    mysteryReward: "مكافأة مفاجئة",
    collectMore: "اجمع {count} أختام إضافية لاكتشاف مكافأتك.",
    reveal: "اكتشف مكافأتك",
    ready: "مكافأتك المفاجئة بانتظارك!",
    rewardTime: "حان وقت مكافأتك!",
    completed: "لقد أكملت جمع {count} أختام.",
    chooseCard: "اختر بطاقة واحدة واكتشف مكافأتك المفاجئة.",
    mystery: "مكافأة مفاجئة",
    card: "بطاقة",
    yourReward: "مكافأتك",
    congratulations: "مبارك!",
    readyToClaim: "جاهزة للاستلام",
    claimDescription: "أظهر مكافأتك للكاشير عند زيارتك القادمة.",
    lockedSelection: "تم تثبيت اختيارك ولا يمكن تغييره.",
    close: "إغلاق",
    viewReward: "عرض مكافأتك",
    loading: "جاري تحميل مكافأتك…",
    revealing: "جاري كشف مكافأتك…",
    loadError: "تعذر تحميل البطاقات. يرجى المحاولة مجدداً أو التواصل مع الكاشير.",
    revealError: "تعذر تأكيد الاختيار. أعد تحميل البطاقات قبل المحاولة مجدداً.",
    reload: "إعادة تحميل البطاقات",
    cycleChanged: "تغيرت بيانات جوازك. يرجى إعادة تحميل الصفحة.",
  },
};

type ErrorKind = "loadError" | "revealError" | "cycleChanged";

export default function MysteryRewards({ language, passport }: Props) {
  const router = useRouter();
  const isArabic = language === "ar";
  const t = translations[language];
  const Arrow = isArabic ? ArrowLeft : ArrowRight;
  const [showCards, setShowCards] = useState(false);
  const [session, setSession] = useState<MysterySession | null>(null);
  const [pending, setPending] = useState<"load" | "reveal" | null>(null);
  const [error, setError] = useState<ErrorKind | null>(null);
  const busy = useRef(false);

  const remaining = Math.max(0, passport.requiredStamps - passport.stamps);
  const rewardAvailable = passport.status === "available" || passport.status === "revealed";
  const selectedReward = session?.status === "revealed"
    ? session.selectedReward
    : passport.selectedReward;
  const cards = session?.cards ?? [];
  const selectedCardId = session?.selectedCardId ?? null;
  const canSelect = session?.status === "available" && !pending && !error && !selectedReward;

  function rewardName(reward: PassportReward) {
    return isArabic ? reward.nameAr : reward.nameEn;
  }
  function rewardDescription(reward: PassportReward) {
    return isArabic ? reward.descriptionAr : reward.descriptionEn;
  }
  function closeCards() {
    if (!busy.current) setShowCards(false);
  }

  async function openMysteryCards() {
    if (!rewardAvailable || busy.current) return;
    busy.current = true;
    setShowCards(true);
    setPending("load");
    setError(null);
    setSession(null);
    try {
      const { data, error: rpcError } = await createClient().rpc("customer_get_mystery_session");
      if (rpcError || !data) throw new Error(rpcError?.message ?? "No session data");
      const result = data as MysterySession;
      if (result.cycleId !== passport.cycleId || result.status === "locked") {
        setError("cycleChanged");
        router.refresh();
        return;
      }
      if (!result.sessionId || result.cards.length !== 4) throw new Error("Invalid session");
      setSession(result);
      if (result.status === "revealed") router.refresh();
    } catch (err) {
      console.error("Mystery session loading failed", err);
      setError("loadError");
    } finally {
      busy.current = false;
      setPending(null);
    }
  }

  async function revealCard(cardId: string) {
    if (busy.current || !canSelect || !session?.sessionId || !cards.some(card => card.id === cardId)) return;
    busy.current = true;
    setPending("reveal");
    setError(null);
    try {
      const { data, error: rpcError } = await createClient().rpc("customer_reveal_card", {
        p_session_id: session.sessionId,
        p_card_id: cardId,
      });
      if (rpcError || !data) throw new Error(rpcError?.message ?? "No reveal data");
      const result = data as MysterySession;
      if (result.cycleId !== passport.cycleId || result.sessionId !== session.sessionId || result.status !== "revealed" || !result.selectedReward || result.selectedCardId !== cardId) {
        throw new Error("Unexpected reveal result");
      }
      setSession(result);
      router.refresh();
    } catch (err) {
      console.error("Mystery card reveal failed", err);
      // A request can succeed on the server even if its response is lost.
      // Do not allow another choice before reloading the authoritative session.
      setError("revealError");
    } finally {
      busy.current = false;
      setPending(null);
    }
  }

  return (
    <div className="customer-mystery-rewards">
      <section className="reward-card mystery-reward-summary">
        <div className="mystery-summary-content">
          <div className="mystery-summary-art">
            {selectedReward ? <Gift size={40} strokeWidth={1.3} /> : (
              <div className="mystery-mini-stack">
                <div className="mystery-mini-card mystery-mini-left" />
                <div className="mystery-mini-card mystery-mini-right" />
                <div className="mystery-mini-card mystery-mini-front">
                  <span>?</span><small dir="ltr">REXOS</small>
                </div>
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted">{selectedReward ? t.yourReward : t.nextReward}</p>
            <h3 className="reward-title mt-1">{selectedReward ? rewardName(selectedReward) : t.mysteryReward}</h3>
            <p className="mystery-summary-description">
              {selectedReward ? rewardDescription(selectedReward) : rewardAvailable ? t.ready : t.collectMore.replace("{count}", String(remaining))}
            </p>
          </div>
          {selectedReward ? <CircleCheck size={22} className="shrink-0 text-[#a5bd91]" /> : rewardAvailable ? <Sparkles size={22} className="shrink-0 text-gold-light" /> : <LockKeyhole size={20} className="shrink-0 text-gold-dark" />}
        </div>
        <button type="button" disabled={!rewardAvailable || !!pending} onClick={openMysteryCards}
          className={`mystery-reveal-button ${rewardAvailable ? "gold-button" : "outline-button mystery-reveal-locked"}`}>
          {selectedReward ? <><Gift size={17} strokeWidth={1.5} />{t.viewReward}</> : rewardAvailable ? <><Sparkles size={17} strokeWidth={1.5} />{t.reveal}<Arrow size={16} /></> : <><LockKeyhole size={16} strokeWidth={1.5} />{t.reveal}</>}
        </button>
      </section>

      {showCards && (
        <div className="passport-modal-overlay" onClick={closeCards} onKeyDown={event => { if (event.key === "Escape") closeCards(); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="mystery-modal-title" aria-busy={!!pending}
            className="passport-modal customer-mystery-modal" onClick={event => event.stopPropagation()}>
            <button type="button" autoFocus aria-label={t.close} disabled={!!pending} onClick={closeCards} className="modal-close">
              <X size={22} strokeWidth={1.5} />
            </button>
            <div className="mystery-modal-heading">
              <div className="mystery-heading-icon"><Sparkles size={30} strokeWidth={1.3} /></div>
              <h2 id="mystery-modal-title" className="mystery-modal-title">{selectedReward ? t.congratulations : t.rewardTime}</h2>
              <p className="mt-2 text-sm text-muted">{t.completed.replace("{count}", String(passport.requiredStamps))}</p>
              {canSelect && <p className="mt-2 text-xs text-muted">{t.chooseCard}</p>}
            </div>
            <div className="mystery-completed-progress">
              <div className="passport-progress flex-1"><div className="passport-progress-fill" style={{ width: "100%" }} /></div>
              <span dir="ltr">{passport.stamps} / {passport.requiredStamps}</span>
            </div>
            {pending && <p role="status" className="my-4 flex items-center justify-center gap-2 text-sm text-gold-light"><LoaderCircle size={18} className="animate-spin" />{pending === "load" ? t.loading : t.revealing}</p>}
            {error && <div role="alert" className="my-4 flex flex-col gap-3 text-center"><p className="text-sm text-[#e3a49a]">{t[error]}</p><button type="button" className="outline-button w-full" disabled={!!pending} onClick={error === "cycleChanged" ? () => window.location.reload() : openMysteryCards}>{t.reload}</button></div>}
            <div className="customer-mystery-grid">
              {cards.map(card => {
                const flipped = selectedCardId === card.id && !!selectedReward;
                const unavailable = selectedCardId !== null && !flipped;
                return (
                  <button key={card.id} type="button" disabled={!canSelect}
                    aria-label={flipped && selectedReward ? rewardName(selectedReward) : `${t.card} ${card.position}`}
                    onClick={() => revealCard(card.id)}
                    className={`mystery-flip-card ${flipped ? "mystery-flipped" : ""} ${unavailable ? "mystery-card-unavailable" : ""}`}>
                    <div className="mystery-flip-inner">
                      <div className="mystery-flip-back" aria-hidden={flipped}>
                        <div className="mystery-card-inner">
                          <span className="mystery-question">?</span>
                          <span dir="ltr" className="mystery-brand">REXOS</span>
                          <span className="mystery-card-caption">{t.mystery}</span>
                          <span dir="ltr" className="mystery-card-number">{String(card.position).padStart(2, "0")}</span>
                        </div>
                      </div>
                      <div className="mystery-flip-front" aria-hidden={!flipped}>
                        {flipped && selectedReward && (
                          <div className="mystery-revealed-inner">
                            <Sparkles size={19} strokeWidth={1.4} className="text-gold-light" />
                            <Gift size={35} strokeWidth={1.3} className="text-gold-light" />
                            <span className="mystery-revealed-name">{rewardName(selectedReward)}</span>
                            <span className="mystery-revealed-label">{t.yourReward}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            {session?.status === "revealed" && selectedReward && (
              <div role="status" className="mystery-result">
                <CircleCheck size={28} strokeWidth={1.5} className="text-[#a5bd91]" />
                <h3 className="reward-title">{rewardName(selectedReward)}</h3>
                <p className="text-sm text-muted">{rewardDescription(selectedReward)}</p>
                <div className="mystery-claim-status"><CreditCard size={16} />{t.readyToClaim}</div>
                <p className="text-xs leading-6 text-muted">{t.claimDescription}</p>
                <p className="mystery-selection-note"><LockKeyhole size={13} />{t.lockedSelection}</p>
                <button type="button" onClick={closeCards} className="outline-button w-full">{t.close}</button>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
