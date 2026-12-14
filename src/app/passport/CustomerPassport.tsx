"use client";

import { useLanguage } from "@/hooks/useLanguage";
import { useRouter } from "next/navigation";
import { useLoyaltyRealtime } from "@/hooks/useLoyaltyRealtime";
import MysteryRewards from "@/components/customer/MysteryRewards";
import CustomerAccountSettings from "@/components/customer/CustomerAccountSettings";
import { createClient } from "@/lib/supabase/client";
import type {
  PassportData,
  PassportActivity,
} from "@/types/passport";
import { useEffect, useState } from "react";
import Image from "next/image";
import { QRCodeSVG } from "qrcode.react";

import {
  Globe,
  UserRound,
  BookOpen,
  Gift,
  CalendarDays,
  Trophy,
  History,
  House,
  Stamp,
  LockKeyhole,
  QrCode,
  X,
  ChevronRight,
  ChevronLeft,
  CircleCheck,
  LogOut,
  Sparkles,
} from "lucide-react";

const translations = {
  en: {
    language: "العربية",
    hello: "Hello",
    welcome: "Your rewards journey continues.",
    passport: "Your Digital Passport",
    remaining: "more stamps to unlock your reward",
    completed: "Congratulations! Your reward is ready.",
    nextReward: "Next Reward",
    availableReward: "Available Reward",
    rewardName: "Rexos Reward",
    rewardDescription: "Reward selected by Rexos management.",
    visits: "Rewarded Visits",
    redeemed: "Rewards Redeemed",
    memberCode: "Your Member QR Code",
    codeDescription: "Show your code to the cashier.",
    showCode: "Show QR Code",
    activity: "Recent Activity",
    viewAll: "View All",
    stampAdded: "Stamp Added",
    rewardRedeemed: "Reward Redeemed",
    home: "Home",
    rewards: "Rewards",
    history: "History",
    profile: "My Profile",
    fullName: "Full Name",
    phone: "Phone Number",
    close: "Close",
    exitPreview: "Sign Out",
    noActivity: "No activity yet.",
noActivityDescription:
  "Your visits and rewards will appear here.",

mysteryReward: "Mystery Reward",
mysteryDescription:
  "Complete your passport to unlock a surprise reward.",

rewardSelectionPending:
  "Your reward is unlocked. Reward selection is temporarily unavailable.",

rewardRevealed: "Your Revealed Reward",

readyToClaim:
  "Show your membership code to the cashier to claim your reward.",
    terms: "One stamp for every eligible bill of 100 ₪ or more.",
    rewardLocked: "Keep collecting stamps to unlock your reward.",
    rewardReady: "Show your membership to the cashier.",
    noRewards: "No rewards redeemed yet.",
  },

  ar: {
    language: "English",
    hello: "أهلاً بك",
    welcome: "رحلتك نحو المكافآت مستمرة.",
    passport: "جواز سفرك الرقمي",
    remaining: "أختام متبقية للحصول على مكافأتك",
    completed: "تهانينا! مكافأتك جاهزة.",
    nextReward: "المكافأة القادمة",
    availableReward: "المكافأة المتاحة",
    rewardName: "مكافأة ريكسوس",
    rewardDescription: "تُحدد المكافأة من قبل إدارة المطعم.",
    visits: "الزيارات المحتسبة",
    redeemed: "المكافآت المستلمة",
    memberCode: "رمز العضوية",
    codeDescription: "أظهر الرمز للكاشير عند الدفع.",
    showCode: "عرض الرمز",
    activity: "آخر النشاطات",
    viewAll: "عرض الكل",
    stampAdded: "تمت إضافة ختم",
    rewardRedeemed: "تم استلام المكافأة",
    home: "الرئيسية",
    rewards: "المكافآت",
    history: "السجل",
    profile: "الملف الشخصي",
    fullName: "الاسم الكامل",
    phone: "رقم الهاتف",
    close: "إغلاق",
    exitPreview: "تسجيل الخروج",noActivity: "لا توجد نشاطات بعد.",
noActivityDescription:
  "ستظهر زياراتك ومكافآتك هنا.",

mysteryReward: "المكافأة الغامضة",
mysteryDescription:
  "أكمل جوازك الرقمي للحصول على مكافأة مفاجئة.",

rewardSelectionPending:
  "تم فتح مكافأتك. اختيار المكافأة غير متاح مؤقتاً.",

rewardRevealed: "مكافأتك المختارة",

readyToClaim:
  "أظهر رمز عضويتك للكاشير لاستلام مكافأتك.",
    terms: "ختم واحد لكل فاتورة مؤهلة بقيمة 100 شيقل فأكثر.",
    rewardLocked: "واصل جمع الأختام للحصول على مكافأتك.",
    rewardReady: "أظهر عضويتك للكاشير.",
    noRewards: "لم تستلم أي مكافآت بعد.",
  },
};

type Tab = "home" | "rewards" | "history";

type Props = {
  passport: PassportData;
};

export default function CustomerPassport({
  passport,
}: Props) {
  const router = useRouter();
  const [language, setLanguage] = useLanguage();

  const [activeTab, setActiveTab] =
    useState<Tab>("home");

  const [showQR, setShowQR] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [accountBusy, setAccountBusy] = useState(false);

  
const customer = passport;

const activities = passport.activities;

const isArabic = language === "ar";
const t = translations[language];

const Arrow = isArabic
  ? ChevronLeft
  : ChevronRight;

const customerName = customer.fullName;

const remaining = Math.max(
  0,
  customer.requiredStamps - customer.stamps
);

const progress = Math.min(
  100,
  (customer.stamps / customer.requiredStamps) * 100
);

const rewardReady =
  customer.status === "available" ||
  customer.status === "revealed";

useLoyaltyRealtime(
  "customer",
  accountBusy,
  () => router.refresh()
);


  

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir =
      language === "ar" ? "rtl" : "ltr";
  }, [language]);

  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setShowQR(false);
        if (!accountBusy) setShowProfile(false);
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () =>
      window.removeEventListener("keydown", handleEscape);
  }, [accountBusy]);

  function changeLanguage() {
    const next = isArabic ? "en" : "ar";
    setLanguage(next);
  }

  function formatDate(date: string) {
    return new Intl.DateTimeFormat(
      isArabic ? "ar-PS" : "en-GB",
      {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      }
    ).format(new Date(date));
  }

  const navigation = [
    { id: "home" as const, Icon: House, label: t.home },
    { id: "rewards" as const, Icon: Gift, label: t.rewards },
    { id: "history" as const, Icon: History, label: t.history },
  ];

  
function renderActivity(
  limit?: number,
  source: PassportActivity[] = activities
) {
  const items = limit
    ? source.slice(0, limit)
    : source;

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center py-7 text-center">

        <History
          size={30}
          strokeWidth={1.3}
          className="mb-3 text-gold-dark"
        />

        <p className="text-sm text-muted">
          {t.noActivity}
        </p>

        <p className="mt-2 text-xs leading-5 text-muted">
          {t.noActivityDescription}
        </p>

      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">

      {items.map((activity) => (
        <div
          key={`${activity.type}-${activity.id}`}
          className="activity-row flex items-center gap-3"
        >

          <div className="passport-icon">

            {activity.type === "stamp" ? (
              <Stamp
                size={19}
                strokeWidth={1.5}
              />
            ) : (
              <Gift
                size={19}
                strokeWidth={1.5}
              />
            )}

          </div>

          <div className="min-w-0 flex-1">

            <p className="text-sm font-medium text-foreground">
              {activity.type === "stamp"
                ? t.stampAdded
                : t.rewardRedeemed}
            </p>

            {activity.type === "reward" && (
              <p className="mt-1 text-xs text-gold-light">
                {isArabic
                  ? activity.rewardNameAr
                  : activity.rewardNameEn}
              </p>
            )}

            <p className="mt-1 text-xs text-muted">
              {formatDate(activity.date)}
            </p>

          </div>

          <div className="text-end">

            {activity.type === "stamp" ? (
              <>
                <p className="text-sm font-semibold text-gold-light">
                  +1
                </p>

                <p
                  dir="ltr"
                  className="text-[11px] text-muted"
                >
                  ₪{activity.amount.toFixed(2)}
                </p>
              </>
            ) : (
              <CircleCheck
                size={20}
                strokeWidth={1.5}
                className="text-gold-light"
              />
            )}

          </div>

        </div>
      ))}

    </div>
  );
}


  
function renderReward() {
  return (
    <MysteryRewards
      key={customer.cycleId}
      language={language}
      passport={customer}
    />
  );
}

  async function handleCustomerLogout() {
  try {
    const supabase = createClient();

    const { error } =
      await supabase.auth.signOut();

    if (error) throw error;

    window.location.replace("/login");

  } catch {
    window.alert(
      language === "ar"
        ? "تعذر تسجيل الخروج، يرجى المحاولة مرة أخرى."
        : "Unable to sign out. Please try again."
    );
  }
}

  return (
    <main
      dir={isArabic ? "rtl" : "ltr"}
      className="rexos-background min-h-dvh"
    >
      <div className="passport-shell">

        {/* Header */}
        <header className="passport-header">
          <button
  type="button"
  onClick={() => setActiveTab("home")}
  aria-label="Home"
  className="passport-header-logo cursor-pointer"
>
  <Image
    src="/branding/logo1.png"
    alt="Rexos Restaurant and Cafe"
    fill
    priority
    sizes="180px"
    className="object-contain scale-[2.4]"
  />
</button>

          {/* Desktop Navigation */}
          <nav
            className="passport-desktop-nav"
            aria-label={isArabic ? "القائمة الرئيسية" : "Main navigation"}
          >
            {navigation.map(({ id, Icon, label }) => (
              <button
                key={id}
                type="button"
                aria-current={activeTab === id ? "page" : undefined}
                onClick={() => setActiveTab(id)}
                className={`passport-desktop-nav-item ${
                  activeTab === id
                  ? "passport-desktop-nav-active"
                  : ""
             }`}
             >
              <Icon size={18} strokeWidth={1.5} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={changeLanguage}
              className="passport-language"
            >
              <Globe size={15} strokeWidth={1.5} />
              {t.language}
            </button>

            <button
              type="button"
              aria-label={t.profile}
              onClick={() => setShowProfile(true)}
              className="profile-button"
            >
              <UserRound size={22} strokeWidth={1.5} />
            </button>
          </div>
        </header>

        <div className="passport-content">

          {activeTab === "home" && (
            <>
              {/* Welcome */}
              <section className="mb-7">
                <div className="flex items-center gap-2">
                  <h1 className="customer-greeting">
                    {t.hello}, {customerName}
                  </h1>

                  <Sparkles
                    size={21}
                    strokeWidth={1.5}
                    className="text-gold"
                  />
                </div>

                <p className="mt-2 text-sm text-muted">
                  {t.welcome}
                </p>
              </section>

              <div className="passport-dashboard-grid">

                {/* Main Passport */}
                <div className="flex flex-col gap-5">
                  <section className="digital-passport-card">

                    <div className="mb-7 flex items-center justify-center gap-3">
                      <BookOpen
                        size={23}
                        strokeWidth={1.5}
                        className="text-gold-light"
                      />

                      <h2 className="passport-card-title">
                        {t.passport}
                      </h2>
                    </div>

                    {/* Ten stamps */}
                    <div className="stamps-grid">
                      {Array.from(
                        { length: customer.requiredStamps },
                        (_, index) => {
                          const collected =
                            index < customer.stamps;

                          return (
                            <div
                              key={index}
                              className={`digital-stamp ${
                                collected
                                  ? "stamp-collected"
                                  : "stamp-empty"
                              }`}
                              aria-label={`${index + 1}: ${
                                collected
                                  ? isArabic
                                    ? "تم جمعه"
                                    : "Collected"
                                  : isArabic
                                    ? "غير مكتمل"
                                    : "Not collected"
                              }`}
                            >
                              <div className="stamp-inner">
                                <span
                                  dir="ltr"
                                  className="stamp-brand"
                                >
                                  REXOS
                                </span>

                                <span className="stamp-line" />

                                <span
                                  dir="ltr"
                                  className="stamp-number"
                                >
                                  {String(index + 1).padStart(2, "0")}
                                </span>
                              </div>
                            </div>
                          );
                        }
                      )}
                    </div>

                    {/* Progress */}
                    <div className="mt-8 flex items-center gap-4">
                      <div
                        className="passport-progress flex-1"
                        role="progressbar"
                        aria-label={t.passport}
                        aria-valuenow={customer.stamps}
                        aria-valuemin={0}
                        aria-valuemax={customer.requiredStamps}
                      >
                        <div
                          className="passport-progress-fill"
                          style={{ width: `${progress}%` }}
                        />
                      </div>

                      <span
                        dir="ltr"
                        className="text-sm font-medium text-gold-light"
                      >
                        {customer.stamps} / {customer.requiredStamps}
                      </span>
                    </div>

                    <p className="mt-4 text-center text-sm text-gold-light">
                      {rewardReady
                        ? t.completed
                        : `${remaining} ${t.remaining}`}
                    </p>

                    <p className="mt-3 text-center text-xs leading-6 text-muted">

  {isArabic

    ? `ختم واحد لكل فاتورة مؤهلة بقيمة ${customer.minimumBill} شيقل فأكثر.`

    : `One stamp for every eligible bill of ${customer.minimumBill} ₪ or more.`}

</p>
                  </section>

                  {/* Next Reward */}
                  {renderReward()}

                  {/* Statistics */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="passport-stat-card">
                      <CalendarDays
                        size={25}
                        strokeWidth={1.4}
                        className="text-gold"
                      />

                      <div>
                        <p className="text-xs text-muted">
                          {t.visits}
                        </p>

                        <p className="passport-stat-number">
                          {customer.visits}
                        </p>
                      </div>
                    </div>

                    <div className="passport-stat-card">
                      <Trophy
                        size={25}
                        strokeWidth={1.4}
                        className="text-gold"
                      />

                      <div>
                        <p className="text-xs text-muted">
                          {t.redeemed}
                        </p>

                        <p className="passport-stat-number">
                          {customer.rewardsRedeemed}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Secondary Section */}
                <div className="flex flex-col gap-5">

                  {/* Member QR Card */}
                  <section className="luxury-card p-5">
                    <div className="flex items-center gap-3">
                      <div className="passport-icon">
                        <QrCode size={23} strokeWidth={1.5} />
                      </div>

                      <div>
                        <h2 className="text-lg text-gold-light">
                          {t.memberCode}
                        </h2>

                        <p className="mt-1 text-xs text-muted">
                          {t.codeDescription}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowQR(true)}
                      className="outline-button mt-5 flex w-full items-center justify-center gap-2"
                    >
                      <QrCode size={17} />
                      {t.showCode}
                    </button>
                  </section>

                  {/* Recent Activity */}
                  <section className="luxury-card p-5">
                    <div className="mb-5 flex items-center justify-between gap-2">
                      <h2 className="activity-title">
                        {t.activity}
                      </h2>

                      <button
                        type="button"
                        onClick={() => setActiveTab("history")}
                        className="flex items-center gap-1 text-xs text-gold-light"
                      >
                        {t.viewAll}
                        <Arrow size={14} />
                      </button>
                    </div>

                    {renderActivity(3)}
                  </section>
                </div>
              </div>
            </>
          )}

          {/* Rewards Tab */}
          {activeTab === "rewards" && (
            <section className="mx-auto max-w-xl">
              <h1 className="customer-greeting mb-6">
                {t.rewards}
              </h1>

              {renderReward()}

              <div className="luxury-card mt-5 p-6 text-center">
                {rewardReady ? (
                  <CircleCheck
                    size={36}
                    className="mx-auto mb-4 text-gold-light"
                  />
                ) : (
                  <LockKeyhole
                    size={36}
                    className="mx-auto mb-4 text-gold-dark"
                  />
                )}

                <p className="text-sm text-muted">
                  {customer.status === "revealed"
                    ? t.readyToClaim
                    : customer.status === "available"
                    ? t.mysteryDescription
                    : t.rewardLocked}
                </p>

                <p
                  dir="ltr"
                  className="mt-4 text-xl text-gold-light"
                >
                  {customer.stamps} / {customer.requiredStamps}
                </p>

                <div className="passport-progress mt-4">
                  <div
                    className="passport-progress-fill"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              <div className="luxury-card mt-5 p-5">

  <h2 className="activity-title">
    {t.redeemed}
  </h2>

  <div className="mt-4">

    {activities.some(
      (activity) => activity.type === "reward"
    ) ? (
      renderActivity(
        undefined,
        activities.filter(
          (activity) => activity.type === "reward"
        )
      )
    ) : (
      <p className="text-sm text-muted">
        {t.noRewards}
      </p>
    )}

  </div>

</div>
            </section>
          )}

          {/* History Tab */}
          {activeTab === "history" && (
            <section className="mx-auto max-w-xl">
              <h1 className="customer-greeting mb-6">
                {t.history}
              </h1>

              <div className="luxury-card p-5">
                {renderActivity()}
              </div>
            </section>
          )}
        </div>

        {/* Bottom Navigation */}
        <nav className="passport-navigation">
          {navigation.map(({ id, Icon, label }) => (
            <button
              key={id}
              type="button"
              aria-current={
                activeTab === id ? "page" : undefined
              }
              onClick={() => setActiveTab(id)}
              className={`passport-nav-item ${
                activeTab === id
                  ? "passport-nav-active"
                  : ""
              }`}
            >
              <Icon size={22} strokeWidth={1.6} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* QR Code Modal */}
      {showQR && (
        <div
          className="passport-modal-overlay"
          onClick={() => setShowQR(false)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label={t.memberCode}
            className="passport-modal text-center"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              autoFocus
              aria-label={t.close}
              onClick={() => setShowQR(false)}
              className="modal-close"
            >
              <X size={22} />
            </button>

            <h2 className="text-3xl text-gold-light">
              {t.memberCode}
            </h2>

            <p className="mt-3 text-sm text-muted">
              {t.codeDescription}
            </p>

            <div className="mx-auto my-6 flex w-fit rounded-xl bg-white p-4">
              <QRCodeSVG
                value={customer.memberCode}
                size={180}
                level="M"
              />
            </div>

            <p dir="ltr" className="break-all text-xs text-gold-light">
              {customer.memberCode}
            </p>

            <button
              type="button"
              onClick={() => setShowQR(false)}
              className="gold-button mt-6 w-full"
            >
              {t.close}
            </button>
          </section>
        </div>
      )}

      {/* Profile Modal */}
      {showProfile && (
        <div
          className="passport-modal-overlay"
          onClick={() => { if (!accountBusy) setShowProfile(false); }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label={t.profile}
            className="passport-modal max-h-[90dvh] overflow-y-auto"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              autoFocus
              aria-label={t.close}
              disabled={accountBusy}
              onClick={() => { if (!accountBusy) setShowProfile(false); }}
              className="modal-close"
            >
              <X size={22} />
            </button>

            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full border border-gold-dark bg-gold/5">
              <UserRound
                size={38}
                strokeWidth={1.2}
                className="text-gold-light"
              />
            </div>

            <h2 className="text-center text-3xl text-gold-light">
              {t.profile}
            </h2>

            <div className="mt-7 space-y-5">
              <div>
                <p className="text-xs text-muted">
                  {t.fullName}
                </p>

                <p className="mt-1 text-foreground">
                  {customerName}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted">
                  {t.phone}
                </p>

                <p dir="ltr" className="mt-1 text-start text-foreground">
                  {customer.phone}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCustomerLogout}
              disabled={accountBusy}
              className="outline-button mt-7 flex w-full items-center justify-center gap-2"
            >
              <LogOut size={18} />
              {t.exitPreview}
            </button>

            <CustomerAccountSettings
              language={language}
              fullName={customerName}
              phone={customer.phone}
              onNameSaved={() => router.refresh()}
              onBusyChange={setAccountBusy}
            />
          </section>
        </div>
      )}
    </main>
  );
}
