
"use client";

import { useLanguage } from "@/hooks/useLanguage";
import QRScanner from "@/components/cashier/QRScanner";
import StaffLogout from "@/components/shared/StaffLogout";
import { createClient } from "@/lib/supabase/client";
import { useLoyaltyRealtime } from "@/hooks/useLoyaltyRealtime";
import type { CashierCustomer } from "@/types/cashier";
import { useState, useEffect } from "react";
import Image from "next/image";

import {
  Globe,
  LoaderCircle,
  UsersRound,
  UserRound,
  Search,
  Phone,
  QrCode,
  Stamp,
  Gift,
  Receipt,
  CirclePlus,
  History,
  CircleCheck,
  AlertCircle,
  LockKeyhole,
  BookOpen,
  Sparkles,
} from "lucide-react";

const translations = {
  en: {
    language: "العربية",
    dashboard: "Cashier Dashboard",
    subtitle: "Manage customer stamps and rewards.",
    searchTitle: "Find a Customer",
    phone: "Phone number",
    search: "Search",
    memberId: "Membership ID",
    phoneSearch: "Phone Number",
    memberSearch: "Membership ID",
    customerDetails: "Customer Details",
    collected: "Stamps Collected",
    remaining: "Until Reward",
    redeemed: "Rewards Redeemed",
    passport: "Digital Passport",
    invoiceDetails: "Invoice Details",
    invoiceNumber: "Invoice number",
    invoicePlaceholder: "Enter invoice number",
    billAmount: "Bill amount (₪)",
    amountPlaceholder: "Enter bill amount",
    minimum: "Minimum eligible bill:",
    addStamp: "Add Stamp",
    redeemReward: "Redeem Reward",
    activity: "Recent Activity",
    stampAdded: "Stamp Added",
    rewardRedeemed: "Reward Redeemed",
    success: "Stamp added successfully.",
    redeemSuccess: "Reward redeemed successfully.",
    invalidAmount: "Enter a valid bill amount of at least",
    invalidInvoice: "Please enter the invoice number.",
    duplicateInvoice: "This invoice has already been used.",
    notFound: "No customer found. Check the details and try again.",
    noCustomer: "Search for a customer to view their digital passport.",
    rewardReady: "The customer has unlocked a reward.",
    confirmStamp: "Confirm Stamp",
    confirmReward: "Confirm Reward",
    confirm: "Confirm",
    cancel: "Cancel",
    stampMessage: "Add one stamp to this customer's passport?",
    rewardMessage: "Confirm that the customer has received the reward.",
    fullPassport: "Redeem the available reward before adding more stamps.",
    noActivity: "No recent activity.",
    exit: "Exit Preview",
    searching: "Searching...",
    processing: "Processing...",
    searchError: "Unable to search. Please try again.",
    stampError: "Unable to add stamp. Search again to confirm the current status before retrying.",
    inactive: "The loyalty program is inactive.",
    invalidPhone: "Enter a valid phone number.",
    historyError: "Unable to load activity. Search again to refresh.",
    redeemError: "Unable to confirm redemption. Refresh customer details before retrying.",
    alreadyRedeemed: "Reward already redeemed. Refresh customer details.",
    refresh: "Refresh customer",
    rewardName: "Rexos Reward",
    mysteryReward: "Mystery Reward",
    customerReward: "Customer Reward",
    rewardLocked:
    "The customer has not collected all stamps yet.",
    awaitingSelection: "Awaiting Card Selection",
    selectionRequired:
    "The customer must reveal their mystery reward first.",
    readyToClaim: "Ready to Claim",
  },

  ar: {
    language: "English",
    dashboard: "لوحة الكاشير",
    subtitle: "إدارة أختام العملاء ومكافآتهم.",
    searchTitle: "البحث عن عميل",
    phone: "رقم الهاتف",
    search: "بحث",
    memberId: "رقم العضوية",
    phoneSearch: "رقم الهاتف",
    memberSearch: "رقم العضوية",
    customerDetails: "بيانات العميل",
    collected: "الأختام المكتسبة",
    remaining: "الأختام المتبقية",
    redeemed: "المكافآت المستلمة",
    passport: "جواز السفر الرقمي",
    invoiceDetails: "بيانات الفاتورة",
    invoiceNumber: "رقم الفاتورة",
    invoicePlaceholder: "أدخل رقم الفاتورة",
    billAmount: "قيمة الفاتورة (شيقل)",
    amountPlaceholder: "أدخل قيمة الفاتورة",
    minimum: "الحد الأدنى للفاتورة:",
    addStamp: "إضافة ختم",
    redeemReward: "تسليم المكافأة",
    activity: "آخر النشاطات",
    stampAdded: "تمت إضافة ختم",
    rewardRedeemed: "تم تسليم المكافأة",
    success: "تمت إضافة الختم بنجاح.",
    redeemSuccess: "تم تسليم المكافأة بنجاح.",
    invalidAmount: "أدخل قيمة فاتورة صحيحة لا تقل عن",
    invalidInvoice: "يرجى إدخال رقم الفاتورة.",
    duplicateInvoice: "تم استخدام هذه الفاتورة سابقاً.",
    notFound: "لم يتم العثور على العميل. تحقق من البيانات وحاول مجدداً.",
    noCustomer: "ابحث عن عميل لعرض جواز سفره الرقمي.",
    rewardReady: "أصبحت مكافأة العميل متاحة.",
    confirmStamp: "تأكيد إضافة الختم",
    confirmReward: "تأكيد تسليم المكافأة",
    confirm: "تأكيد",
    cancel: "إلغاء",
    stampMessage: "هل تريد إضافة ختم إلى جواز سفر العميل؟",
    rewardMessage: "أكد أن العميل استلم مكافأته فعلياً.",
    fullPassport: "يجب تسليم المكافأة المتاحة قبل إضافة أختام جديدة.",
    noActivity: "لا توجد نشاطات حديثة.",
    exit: "الخروج من المعاينة",
    searching: "جارٍ البحث...",
    processing: "جارٍ التنفيذ...",
    searchError: "تعذر البحث، يرجى المحاولة مرة أخرى.",
    stampError: "تعذر تأكيد إضافة الختم. ابحث مجدداً للتحقق من الحالة قبل إعادة المحاولة.",
    inactive: "برنامج الولاء غير فعّال.",
    invalidPhone: "أدخل رقم هاتف صحيحاً.",
    historyError: "تعذر تحميل النشاطات. أعد البحث للتحديث.",
    redeemError: "تعذر تأكيد تسليم المكافأة. حدّث بيانات العميل قبل إعادة المحاولة.",
    alreadyRedeemed: "تم تسليم المكافأة سابقاً. حدّث بيانات العميل.",
    refresh: "تحديث بيانات العميل",
    rewardName: "مكافأة ريكسوس",
    mysteryReward: "مكافأة مفاجئة",
    customerReward: "مكافأة العميل",
    rewardLocked:
    "لم يكمل العميل جمع الأختام المطلوبة بعد.",
    awaitingSelection: "بانتظار اختيار البطاقة",
    selectionRequired:
    "يجب أن يكشف العميل عن مكافأته المفاجئة أولاً.",
    readyToClaim: "جاهزة للاستلام",
  },
};

type Activity = {
  id: string;
  type: "stamp" | "reward";
  date: string;
  invoice?: string;
  amount?: number;
};

type SearchType = "phone" | "member";
type ActionType = "stamp" | "reward";

export default function CashierDashboard() {
  const [language, setLanguage] = useLanguage();

  const [searchType, setSearchType] =
    useState<SearchType>("phone");

  const [countryCode, setCountryCode] =
    useState<"+970" | "+972">("+970");

  const [searchValue, setSearchValue] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [customer, setCustomer] = useState<CashierCustomer | null>(null);
  const customerFound = customer !== null;
  const [loading, setLoading] = useState(false);
  const [historyFailed, setHistoryFailed] = useState(false);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [billAmount, setBillAmount] = useState("");

  const [notice, setNotice] = useState("");
  const [noticeType, setNoticeType] =
    useState<"success" | "error">("success");

  const [confirmAction, setConfirmAction] =
    useState<ActionType | null>(null);

  const isArabic = language === "ar";
  const t = translations[language];

  const customerName = customer?.fullName ?? "";
  const stamps = customer?.stamps ?? 0;
  const redeemed = customer?.rewardsRedeemed ?? 0;
  const selectedReward = customer?.selectedReward ?? null;
  const requiredStamps = customer?.requiredStamps ?? 10;
  const minimumBill = customer?.minimumBill ?? 100;
  const remaining = Math.max(0, requiredStamps - stamps);
  const rewardReady = customer?.status === "available" || customer?.status === "revealed";
  const canRedeem = customer?.status === "revealed" && selectedReward !== null;
  const progress = Math.min(100, (stamps / requiredStamps) * 100);
  const busy = loading || confirmAction !== null;

  

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir =
      language === "ar" ? "rtl" : "ltr";
  }, [language]);

  function changeLanguage() {
    const next = isArabic ? "en" : "ar";

    setLanguage(next);
    setNotice("");

  }

  function showNotice(
    message: string,
    type: "success" | "error"
  ) {
    setNotice(message);
    setNoticeType(type);
  }

  async function loadActivity(customerId: string) {
    setHistoryFailed(false);
    try {
      const { data, error } = await createClient().rpc("cashier_customer_activity", {
        p_customer_id: customerId,
      });
      if (error || !Array.isArray(data)) throw new Error("Activity unavailable");
      setActivities(data as Activity[]);
    } catch {
      setActivities([]);
      setHistoryFailed(true);
    }
  }

  async function searchCustomer(memberCode?: string) {
    if (busy) return;
    setNotice("");
    setCustomer(null);
    setActivities([]);
    setHistoryFailed(false);
    setInvoiceNumber("");
    setBillAmount("");
    let query = memberCode ?? searchValue.trim();
    if (!memberCode && searchType === "phone") {
      query = query.replace(/[\s()-]/g, "");
      if (/^\+?(970|972)5\d{8}$/.test(query)) {
        query = "+" + query.replace(/^\+/, "");
      } else {
        query = countryCode + query.replace(/^0/, "");
      }
      if (!/^\+(970|972)5\d{8}$/.test(query)) {
        showNotice(t.invalidPhone, "error");
        return;
      }
    }
    if (!query || query.length > 100) {
      showNotice(t.notFound, "error");
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await createClient().rpc("cashier_find_customer", { p_query: query });
      if (error || !data) {
        showNotice(error?.message === "Customer not found" ? t.notFound : t.searchError, "error");
        return;
      }
      const found = data as CashierCustomer;
      setCustomer(found);
      await loadActivity(found.id);
    } catch {
      showNotice(t.searchError, "error");
    } finally {
      setLoading(false);
    }
  }

  // Refresh only the selected customer; preserve unsaved invoice fields.
  async function refreshSelectedCustomer() {
    if (!customer || busy) return;
    const memberCode = customer.memberCode;
    setLoading(true);
    try {
      const { data, error } = await createClient().rpc("cashier_find_customer", { p_query: memberCode });
      if (error || !data) {
        if (error?.message === "Customer not found" || error?.message === "Cashier access denied" || error?.message === "Authentication required") {
          setCustomer(null);
          setActivities([]);
          setInvoiceNumber("");
          setBillAmount("");
          showNotice(error.message === "Customer not found" ? t.notFound : t.searchError, "error");
        } else {
          showNotice(t.searchError, "error");
        }
        return;
      }
      const updated = data as CashierCustomer;
      setCustomer(updated);
      await loadActivity(updated.id);
    } catch {
      showNotice(t.searchError, "error");
    } finally {
      setLoading(false);
    }
  }

  useLoyaltyRealtime("cashier", busy || scannerOpen || !customer, refreshSelectedCustomer);

  function validateStamp() {
    if (!customer || loading) return false;
    if (!customer.programActive) {
      showNotice(t.inactive, "error");
      return false;
    }
    if (customer.status !== "collecting" || stamps >= requiredStamps) {
      showNotice(t.fullPassport, "error");
      return false;
    }
    if (!invoiceNumber.trim() || invoiceNumber.trim().length > 100) {
      showNotice(t.invalidInvoice, "error");
      return false;
    }
    const amount = Number(billAmount);
    if (!/^\d+(\.\d{1,2})?$/.test(billAmount.trim()) || !Number.isFinite(amount) || amount < minimumBill || amount > 99999999.99) {
      showNotice(`${t.invalidAmount} ₪${minimumBill}.`, "error");
      return false;
    }
    return true;
  }

  function requestStamp() {
    if (busy) return;
    setNotice("");
    if (validateStamp()) setConfirmAction("stamp");
  }

  async function addStamp() {
    if (loading || confirmAction !== "stamp" || !customer) return;
    if (!validateStamp()) {
      setConfirmAction(null);
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await createClient().rpc("cashier_add_stamp", {
        p_customer_id: customer.id,
        p_cycle_id: customer.cycleId,
        p_invoice_number: invoiceNumber.trim(),
        p_bill_amount: Number(billAmount),
      });
      if (error || !data) {
        const message = error?.message;
        showNotice(message === "Invoice already used" ? t.duplicateInvoice
          : message === "Bill amount is below the minimum required" ? `${t.invalidAmount} ₪${minimumBill}.`
          : message === "Customer must redeem the current reward first" ? t.fullPassport
          : message === "Loyalty program is inactive" ? t.inactive : t.stampError, "error");
        return;
      }
      const updated = data as CashierCustomer;
      setCustomer(updated);
      setInvoiceNumber("");
      setBillAmount("");
      showNotice(updated.status === "available" ? `${t.success} ${t.rewardReady}` : t.success, "success");
      await loadActivity(updated.id);
    } catch {
      showNotice(t.stampError, "error");
    } finally {
      setConfirmAction(null);
      setLoading(false);
    }
  }

  async function redeemReward() {
    if (loading || confirmAction !== "reward" || !customer || !canRedeem || !selectedReward) return;
    setLoading(true);
    setNotice("");
    try {
      const { data, error } = await createClient().rpc("cashier_redeem_reward", {
        p_customer_id: customer.id,
        p_cycle_id: customer.cycleId,
        p_reward_id: selectedReward.id,
      });
      if (error || !data) {
        showNotice(error?.message === "Reward already redeemed" ? t.alreadyRedeemed : t.redeemError, "error");
        return;
      }
      const updated = data as CashierCustomer;
      setCustomer(updated);
      setInvoiceNumber("");
      setBillAmount("");
      showNotice(t.redeemSuccess, "success");
      await loadActivity(updated.id);
    } catch {
      showNotice(t.redeemError, "error");
    } finally {
      setConfirmAction(null);
      setLoading(false);
    }
  }

  function formatDate(date: string) {
    return new Intl.DateTimeFormat(
      isArabic ? "ar-PS" : "en-GB",
      {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZone: "Asia/Hebron",
      }
    ).format(new Date(date));
  }

  return (
    <main
      dir={isArabic ? "rtl" : "ltr"}
      className="rexos-background min-h-dvh"
    >
      <div className="cashier-shell">

        {/* Header */}
        <header className="passport-header">
          <div className="passport-header-logo">
            <Image
              src="/branding/logo1.png"
              alt="Rexos Restaurant and Cafe"
              fill
              priority
              sizes="180px"
              className="object-contain scale-[2.4]"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={changeLanguage}
              disabled={busy}
              className="passport-language"
            >
              <Globe size={15} strokeWidth={1.5} />
              {t.language}
            </button>

            <StaffLogout
  language={language}
  className="outline-button flex items-center gap-2"
/>
          </div>
        </header>

        {/* Page Heading */}
        <section className="py-8">


          <div className="flex items-center gap-4">
            <div className="cashier-heading-icon">
              <UsersRound size={29} strokeWidth={1.4} />
            </div>

            <div>
              <h1 className="customer-greeting">
                {t.dashboard}
              </h1>

              <p className="mt-2 text-sm text-muted">
                {t.subtitle}
              </p>
            </div>
          </div>
        </section>

        {/* Customer Search */}
        <section className="luxury-card p-5 sm:p-6">

          <h2 className="cashier-section-title mb-4">
            {t.searchTitle}
          </h2>

          <div className="cashier-search-tabs">
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setSearchType("phone");
                setCustomer(null);
                setActivities([]);
                setSearchValue("");
                setNotice("");
              }}
              className={
                searchType === "phone"
                  ? "cashier-search-active"
                  : ""
              }
            >
              <Phone size={15} />
              {t.phoneSearch}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setSearchType("member");
                setCustomer(null);
                setActivities([]);
                setSearchValue("");
                setNotice("");
              }}
              className={
                searchType === "member"
                  ? "cashier-search-active"
                  : ""
              }
            >
              <QrCode size={15} />
              {t.memberSearch}
            </button>
          </div>

          <form
            className="cashier-search-form mt-5"
            onSubmit={(event) => {
              event.preventDefault();
              searchCustomer();
            }}
          >
            <div
              dir="ltr"
              className="luxury-input flex items-center gap-3 px-4"
            >
              {searchType === "phone" ? (
                <>
                  <Phone
                    size={18}
                    className="shrink-0 text-gold"
                  />

                  <div className="shrink-0 border-e border-border pe-3">
                    <select
                      aria-label={
                        isArabic ? "مفتاح الهاتف" : "Country code"
                      }
                      value={countryCode}
                      disabled={busy}
                      onChange={(event) => {
                        setCountryCode(event.target.value as "+970" | "+972");
                        setCustomer(null);
                        setActivities([]);
                        setNotice("");
                      }}
                      className="phone-code-select"
                    >
                      <option value="+970">+970</option>
                      <option value="+972">+972</option>
                    </select>
                  </div>
                </>
              ) : (
                <QrCode
                  size={20}
                  className="shrink-0 text-gold"
                />
              )}

              <input
                aria-label={
                  searchType === "phone" ? t.phone : t.memberId
                }
                type={searchType === "phone" ? "tel" : "text"}
                placeholder={
                  searchType === "phone"
                    ? "59 XXX XXXX"
                    : "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                }
                value={searchValue}
                disabled={busy}
                maxLength={100}
                onChange={(event) => {
                  setSearchValue(event.target.value);
                  setCustomer(null);
                  setActivities([]);
                  setNotice("");
                }}
                required
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="gold-button flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? <LoaderCircle size={18} className="animate-spin" /> : <Search size={18} strokeWidth={1.5} />}
              {loading ? t.searching : t.search}
            </button>
          </form>
          <button
            type="button"
            disabled={busy || scannerOpen}
            className="outline-button mt-4 flex w-full items-center justify-center gap-2 disabled:opacity-60"
            onClick={() => setScannerOpen(true)}
          >
            <QrCode size={18} />
            {isArabic ? "مسح رمز QR" : "Scan QR Code"}
          </button>
        </section>
        {scannerOpen && (
          <QRScanner
            language={language}
            onClose={() => setScannerOpen(false)}
            onScan={(code) => {
              setScannerOpen(false);
              setSearchType("member");
              setSearchValue(code);
              void searchCustomer(code);
            }}
          />
        )}

        {/* Status Messages */}
        {notice && (
          <div
            role="status"
            className={`cashier-notice ${
              noticeType === "success"
                ? "cashier-notice-success"
                : "cashier-notice-error"
            }`}
          >
            {noticeType === "success" ? (
              <CircleCheck size={19} />
            ) : (
              <AlertCircle size={19} />
            )}

            <span>{notice}</span>
          </div>
        )}

        {/* Empty Search State */}
        {!customerFound && (
          <section className="cashier-empty">
            <UsersRound size={46} strokeWidth={1.2} />

            <p className="mt-4 text-sm text-muted">
              {t.noCustomer}
            </p>
          </section>
        )}

        {/* Customer Dashboard */}
        {customer && (
          <div className="cashier-dashboard-grid">

            <div className="flex min-w-0 flex-col gap-5">

              {/* Customer Details */}
              <section className="luxury-card p-5 sm:p-6">

                <h2 className="cashier-section-title mb-5">
                  {t.customerDetails}
                </h2>

                <div className="flex items-center gap-4">

                  <div className="cashier-avatar">
                    <UserRound size={32} strokeWidth={1.3} />
                  </div>

                  <div>
                    <h3 className="cashier-customer-name">
                      {customerName}
                    </h3>

                    <p dir="ltr" className="mt-1 text-sm text-muted">
                      {customer.phone}
                    </p>

                    <p dir="ltr" className="mt-1 break-all text-xs text-gold-dark">
                      {customer.memberCode}
                    </p>
                  </div>
                </div>

                <div className="cashier-customer-stats">

                  <div>
                    <p className="text-xs text-muted">
                      {t.collected}
                    </p>

                    <p
                      dir="ltr"
                      className="passport-stat-number"
                    >
                      {stamps} / {requiredStamps}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-muted">
                      {t.remaining}
                    </p>

                    <p className="passport-stat-number">
                      {remaining}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-muted">
                      {t.redeemed}
                    </p>

                    <p className="passport-stat-number">
                      {redeemed}
                    </p>
                  </div>
                </div>
              </section>

              {/* Customer Digital Passport */}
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

                <div className="stamps-grid">
                  {Array.from(
                    { length: requiredStamps },
                    (_, index) => (
                      <div
                        key={index}
                        className={`digital-stamp ${
                          index < stamps
                            ? "stamp-collected"
                            : "stamp-empty"
                        }`}
                      >
                        <div className="stamp-inner">
                          <span dir="ltr" className="stamp-brand">
                            REXOS
                          </span>

                          <span className="stamp-line" />

                          <span dir="ltr" className="stamp-number">
                            {String(index + 1).padStart(2, "0")}
                          </span>
                        </div>
                      </div>
                    )
                  )}
                </div>

                <div className="mt-7 flex items-center gap-4">

                  <div
                    className="passport-progress flex-1"
                    role="progressbar"
                    aria-label={t.passport}
                    aria-valuenow={stamps}
                    aria-valuemin={0}
                    aria-valuemax={requiredStamps}
                  >
                    <div
                      className="passport-progress-fill"
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <span dir="ltr" className="text-sm text-gold-light">
                    {stamps} / {requiredStamps}
                  </span>

                </div>

                {rewardReady && (
                  <p className="mt-5 flex items-center justify-center gap-2 text-sm text-gold-light">
                    <Gift size={19} />
                    {t.rewardReady}
                  </p>
                )}

              </section>

              {/* Reward */}
              
{/* Customer Mystery Reward */}

<section className="reward-card cashier-mystery-reward">

  <div className="flex items-center gap-4">

    <div className="reward-art">

      {selectedReward ? (
        <Gift size={38} strokeWidth={1.3} />
      ) : rewardReady ? (
        <Sparkles size={36} strokeWidth={1.3} />
      ) : (
        <LockKeyhole size={32} strokeWidth={1.3} />
      )}

    </div>

    <div className="min-w-0 flex-1">

      <p className="text-xs text-muted">
        {t.customerReward}
      </p>

      <h3 className="reward-title mt-1">
        {selectedReward
          ? isArabic
            ? selectedReward.nameAr
            : selectedReward.nameEn
          : t.mysteryReward}
      </h3>

      <p className="mt-2 text-xs leading-6 text-muted">
        {selectedReward
          ? isArabic
            ? selectedReward.descriptionAr
            : selectedReward.descriptionEn
          : rewardReady
            ? t.selectionRequired
            : t.rewardLocked}
      </p>

    </div>

    {canRedeem && (
      <CircleCheck
        size={23}
        strokeWidth={1.5}
        className="shrink-0 text-[#a5bd91]"
      />
    )}

  </div>

  {canRedeem ? (
    <div className="cashier-reward-status cashier-reward-ready">
      <CircleCheck size={16} />
      {t.readyToClaim}
    </div>
  ) : rewardReady ? (
    <div className="cashier-reward-status cashier-reward-waiting">
      <Sparkles size={16} />
      {t.awaitingSelection}
    </div>
  ) : (
    <div className="cashier-reward-status">
      <LockKeyhole size={15} />
      <span dir="ltr">{stamps} / {requiredStamps}</span>
    </div>
  )}

</section>


            </div>

            <div className="flex min-w-0 flex-col gap-5">

              {/* Invoice Details */}
              <section className="luxury-card p-5 sm:p-6">

                <div className="mb-5 flex items-center gap-3">
                  <Receipt
                    size={22}
                    strokeWidth={1.5}
                    className="text-gold"
                  />

                  <h2 className="cashier-section-title">
                    {t.invoiceDetails}
                  </h2>
                </div>

                <form
                  className="flex flex-col gap-5"
                  onSubmit={(event) => {
                    event.preventDefault();
                    requestStamp();
                  }}
                >
                  <div>
                    <label
                      htmlFor="invoiceNumber"
                      className="cashier-field-label"
                    >
                      {t.invoiceNumber}
                    </label>

                    <div className="luxury-input flex items-center px-4">

                      <input
                        id="invoiceNumber"
                        type="text"
                        placeholder={t.invoicePlaceholder}
                        value={invoiceNumber}
                        disabled={busy}
                        maxLength={100}
                        onChange={(event) =>
                          setInvoiceNumber(event.target.value)
                        }
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="billAmount"
                      className="cashier-field-label"
                    >
                      {t.billAmount}
                    </label>

                    <div className="luxury-input flex items-center gap-3 px-4">

                      <span className="text-gold-light">
                        ₪
                      </span>

                      <input
                        id="billAmount"
                        type="number"
                        min="0.01"
                        step="0.01"
                        placeholder={t.amountPlaceholder}
                        value={billAmount}
                        disabled={busy}
                        onChange={(event) =>
                          setBillAmount(event.target.value)
                        }
                        required
                      />
                    </div>
                  </div>

                  <p className="text-xs text-muted">
                    {t.minimum} ₪{minimumBill}
                  </p>

                  <button
                    type="submit"
                    disabled={busy || rewardReady || !customer.programActive || customer.status !== "collecting"}
                    className="gold-button flex items-center justify-center gap-2"
                  >
                    <CirclePlus size={18} strokeWidth={1.6} />
                    {t.addStamp}
                  </button>
                </form>

                <button
                  type="button"
                  disabled={busy || !canRedeem}
                  onClick={() => { if (!busy && canRedeem) { setNotice(""); setConfirmAction("reward"); } }}
                  className="outline-button mt-3 flex w-full items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Gift size={19} strokeWidth={1.5} />
                  {t.redeemReward}
                </button>
                <button type="button" disabled={busy}
                  onClick={() => void refreshSelectedCustomer()}
                  className="outline-button mt-3 w-full disabled:opacity-50">
                  {t.refresh}
                </button>
              </section>

              {/* Recent Activity */}
              <section className="luxury-card p-5 sm:p-6">

                <div className="mb-5 flex items-center gap-3">
                  <History
                    size={21}
                    strokeWidth={1.5}
                    className="text-gold"
                  />

                  <h2 className="cashier-section-title">
                    {t.activity}
                  </h2>
                </div>

                <div className="cashier-activity-list">

                  {historyFailed && <p role="alert" className="text-sm text-muted">{t.historyError}</p>}
                  {!historyFailed && activities.length === 0 && (
                    <p className="text-sm text-muted">
                      {t.noActivity}
                    </p>
                  )}

                  {activities.map((activity) => (
                    <div
                      key={`${activity.type}-${activity.id}`}
                      className="activity-row flex items-center gap-3"
                    >
                      <div className="passport-icon">
                        {activity.type === "stamp" ? (
                          <Stamp size={18} strokeWidth={1.5} />
                        ) : (
                          <Gift size={18} strokeWidth={1.5} />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">

                        <p className="text-sm text-foreground">
                          {activity.type === "stamp"
                            ? t.stampAdded
                            : t.rewardRedeemed}
                        </p>

                        <p className="mt-1 text-xs text-muted">
                          {formatDate(activity.date)}
                        </p>

                        {activity.invoice && (
                          <p className="mt-1 text-[11px] text-muted">
                            #{activity.invoice}
                          </p>
                        )}

                      </div>

                      <div className="text-end">

                        <p className="text-sm text-gold-light">
                          {activity.type === "stamp" ? "+1" : (
                            <CircleCheck size={18} />
                          )}
                        </p>

                        {activity.amount !== undefined && (
                          <p dir="ltr" className="text-xs text-muted">
                            ₪{activity.amount}
                          </p>
                        )}

                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}

        <footer className="mt-8 border-t border-border py-5 text-center text-xs text-muted">
          © Rexos Restaurant & Cafe
        </footer>
      </div>

      {/* Confirmation Modal */}
      {confirmAction && customer && (
        <div className="passport-modal-overlay"
          onClick={() => { if (!loading) setConfirmAction(null); }}>
          <section role="dialog" aria-modal="true" aria-label={confirmAction === "stamp" ? t.confirmStamp : t.confirmReward}
            className="passport-modal text-center"
            onClick={(event) => event.stopPropagation()}>
            {confirmAction === "stamp" ? <Stamp size={36} strokeWidth={1.3} className="mx-auto mb-5 text-gold-light" /> : <Gift size={36} strokeWidth={1.3} className="mx-auto mb-5 text-gold-light" />}
            <h2 className="cashier-section-title">{confirmAction === "stamp" ? t.confirmStamp : t.confirmReward}</h2>
            <p className="mt-4 text-sm leading-7 text-muted">{confirmAction === "stamp" ? t.stampMessage : t.rewardMessage}</p>
            <p className="mt-2 text-sm text-gold-light">{customer.fullName}</p>
            {confirmAction === "stamp" ? (
              <p dir="ltr" className="mt-3 text-gold-light">#{invoiceNumber} — ₪{billAmount}</p>
            ) : selectedReward && (
              <div className="cashier-confirm-reward">
                <Gift size={25} className="text-gold-light" />
                <h3 className="reward-title">{isArabic ? selectedReward.nameAr : selectedReward.nameEn}</h3>
                <p className="text-xs text-muted">{isArabic ? selectedReward.descriptionAr : selectedReward.descriptionEn}</p>
              </div>
            )}
            <div className="mt-6 grid grid-cols-2 gap-3">
              <button type="button" autoFocus disabled={loading} onClick={confirmAction === "stamp" ? addStamp : redeemReward} className="gold-button disabled:opacity-60">
                {loading ? t.processing : t.confirm}
              </button>
              <button type="button" disabled={loading} onClick={() => setConfirmAction(null)} className="outline-button">{t.cancel}</button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
