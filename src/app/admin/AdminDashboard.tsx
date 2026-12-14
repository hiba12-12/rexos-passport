"use client";

import { useLanguage } from "@/hooks/useLanguage";
import StaffManagement from "@/components/admin/StaffManagement";
import ProgramSettings from "@/components/admin/ProgramSettings";
import RewardManagement from "@/components/admin/RewardManagement";
import CustomerManagement from "@/components/admin/CustomerManagement";
import StaffLogout from "@/components/shared/StaffLogout";
import { createClient } from "@/lib/supabase/client";
import { useLoyaltyRealtime } from "@/hooks/useLoyaltyRealtime";
import type { AdminDashboardData } from "@/types/admin";
import { useEffect, useState, useCallback } from "react";
import Image from "next/image";
import {
  Globe, LayoutDashboard, UsersRound, ChartNoAxesCombined, Gift,
  UserRoundCog, Settings, CalendarDays, Repeat, Trophy, UserRound,
  Stamp, ShieldCheck, Receipt, RefreshCw, LoaderCircle, AlertCircle,
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

type Tab = "overview" | "customers" | "analytics" | "rewards" | "staff" | "settings";
type RecentCustomer = {
  id: string; name: string; nameAr: string; phone: string;
  memberCode: string; stamps: number; visits: number; requiredStamps: number; isActive: boolean;
};
type Engagement = {
  returningCustomers: number;
  weeklyData: { date: string; newCustomers: number; returningVisits: number }[];
  recentCustomers: RecentCustomer[];
};
const translations = {
  en: {
    language: "العربية", admin: "Admin Dashboard", management: "Management",
    overview: "Overview", customers: "Customers", analytics: "Analytics", rewards: "Rewards", staff: "Staff", settings: "Settings",
    overviewTitle: "Dashboard Overview", overviewSubtitle: "Monitor your loyalty program performance.",
    totalCustomers: "Total Customers", totalVisits: "Rewarded Visits", returningCustomers: "Returning Customers", redeemed: "Rewards Redeemed", returnRate: "Customer Return Rate",
    weeklyActivity: "Weekly Loyalty Activity", recentCustomers: "Recent Customers", name: "Customer Name", phone: "Phone Number", stamps: "Stamps", visits: "Visits", status: "Status", active: "Active", inactive: "Inactive", noResults: "No customers found.",
    analyticsTitle: "Marketing Analytics", analyticsSubtitle: "Track engagement and repeat customer visits.", newCustomers: "New Customers", returningVisits: "Returning Visits", totalStamps: "Total Stamps Issued", rewardRate: "Reward Redemption Rate", engagement: "Customer Engagement",
    revenue: "Eligible Bill Revenue", todayStamps: "Today's Stamps", unlocked: "Unlocked Rewards", activeCustomers: "Active Accounts",
    refresh: "Refresh", loading: "Loading dashboard...", loadError: "Unable to load dashboard. Please try again.",
    pending: "This section will be connected to the database in the next development phases. Changes are currently disabled.",
    returnDefinition: "Customers with at least two eligible visits, divided by all registered customers.",
    rewardDefinition: "Redeemed rewards divided by redeemed and currently unlocked rewards.",
    noRate: "Not available yet", recentNote: "Latest three registered customers.",
  },
  ar: {
    language: "English", admin: "لوحة الإدارة", management: "الإدارة",
    overview: "نظرة عامة", customers: "العملاء", analytics: "الإحصائيات", rewards: "المكافآت", staff: "الموظفون", settings: "الإعدادات",
    overviewTitle: "نظرة عامة", overviewSubtitle: "تابع أداء برنامج الولاء في مطعم ريكسوس.",
    totalCustomers: "إجمالي العملاء", totalVisits: "الزيارات المحتسبة", returningCustomers: "العملاء العائدون", redeemed: "المكافآت المستلمة", returnRate: "نسبة العملاء العائدين",
    weeklyActivity: "نشاط برنامج الولاء الأسبوعي", recentCustomers: "أحدث العملاء", name: "اسم العميل", phone: "رقم الهاتف", stamps: "الأختام", visits: "الزيارات", status: "الحالة", active: "نشط", inactive: "غير نشط", noResults: "لم يتم العثور على عملاء.",
    analyticsTitle: "الإحصائيات التسويقية", analyticsSubtitle: "تابع تفاعل العملاء ومعدل تكرار الزيارات.", newCustomers: "العملاء الجدد", returningVisits: "الزيارات المتكررة", totalStamps: "إجمالي الأختام الممنوحة", rewardRate: "نسبة استلام المكافآت", engagement: "تفاعل العملاء",
    revenue: "إيرادات الفواتير المؤهلة", todayStamps: "أختام اليوم", unlocked: "المكافآت المتاحة", activeCustomers: "الحسابات النشطة",
    refresh: "تحديث", loading: "جارٍ تحميل البيانات...", loadError: "تعذر تحميل البيانات. يرجى المحاولة مرة أخرى.",
    pending: "سيتم ربط هذا القسم بقاعدة البيانات في المراحل القادمة. التعديلات غير متاحة حالياً.",
    returnDefinition: "عدد العملاء الذين لديهم زيارتان مؤهلتان أو أكثر مقسوماً على إجمالي العملاء المسجلين.",
    rewardDefinition: "عدد المكافآت المستلمة مقسوماً على مجموع المكافآت المستلمة والمتاحة حالياً.",
    noRate: "غير متاح بعد", recentNote: "آخر ثلاثة عملاء مسجلين.",
  },
};

export default function AdminDashboard() {
  const [language, setLanguage] = useLanguage();
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [engagement, setEngagement] = useState<Engagement | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const isArabic = language === "ar";
  const t = translations[language];

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setFailed(false);
    try {
      const supabase = createClient();
      const [overview, details] = await Promise.all([
        supabase.rpc("admin_get_dashboard"),
        supabase.rpc("admin_get_engagement"),
      ]);
      if (overview.error || details.error || !overview.data || !details.data) {
        throw new Error(overview.error?.message || details.error?.message || "Missing dashboard data");
      }
      setDashboard(overview.data as AdminDashboardData);
      setEngagement(details.data as Engagement);
    } catch (error) {
      console.error("Admin dashboard:", error);
      setDashboard(null);
      setEngagement(null);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
  const timer = window.setTimeout(() => {
    void loadDashboard();
  }, 0);

  return () => window.clearTimeout(timer);
}, [loadDashboard]);
  
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = isArabic ? "rtl" : "ltr";
  }, [language, isArabic]);
  function changeLanguage() {
    const next = isArabic ? "en" : "ar";
    setLanguage(next);
  }
  const navigation = [
    { id: "overview" as const, Icon: LayoutDashboard, label: t.overview },
    { id: "customers" as const, Icon: UsersRound, label: t.customers },
    { id: "analytics" as const, Icon: ChartNoAxesCombined, label: t.analytics },
    { id: "rewards" as const, Icon: Gift, label: t.rewards },
    { id: "staff" as const, Icon: UserRoundCog, label: t.staff },
    { id: "settings" as const, Icon: Settings, label: t.settings },
  ];
  const number = (value: number) => new Intl.NumberFormat(isArabic ? "ar-PS" : "en-GB").format(value);
  const percent = (part: number, total: number) => total > 0 ? `${(100 * part / total).toFixed(1)}%` : t.noRate;
  const returnRate = dashboard && engagement && dashboard.totalCustomers > 0 ? 100 * engagement.returningCustomers / dashboard.totalCustomers : 0;
  const weeklyData = (engagement?.weeklyData ?? []).map(day => ({
    ...day,
    label: new Intl.DateTimeFormat(isArabic ? "ar-PS" : "en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${day.date}T00:00:00Z`)),
  }));

  function renderChart() {
    return (
      <div className="luxury-card admin-chart-card">
        <h2 className="admin-section-title">{t.weeklyActivity}</h2>
        <div dir="ltr" className="admin-chart">
          <ResponsiveContainer width="100%" height={270}>
            <BarChart data={weeklyData} margin={{ top: 15, right: 5, bottom: 5, left: -20 }}>
              <CartesianGrid stroke="#443626" strokeDasharray="3 4" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: "#b0a394", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fill: "#b0a394", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: "#17130f", border: "1px solid #443626", borderRadius: "10px", fontSize: "12px", color: "#e9c995" }} labelStyle={{ color: "#e9c995" }} cursor={{ fill: "#cda66b0a" }} />
              <Bar dataKey="newCustomers" name={t.newCustomers} fill="#80603a" radius={[4, 4, 0, 0]} />
              <Bar dataKey="returningVisits" name={t.returningVisits} fill="#d5ad72" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="admin-chart-legend">
          <span><i style={{ background: "#80603a" }} />{t.newCustomers}</span>
          <span><i style={{ background: "#d5ad72" }} />{t.returningVisits}</span>
        </div>
      </div>
    );
  }
  function renderCustomers() {
    const items = engagement?.recentCustomers ?? [];
    return (
      <section className="luxury-card admin-panel">
        <h2 className="admin-section-title mb-5">{t.recentCustomers}</h2>
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead><tr><th>{t.name}</th><th>{t.phone}</th><th>{t.stamps}</th><th>{t.visits}</th><th>{t.status}</th></tr></thead>
            <tbody>{items.map(customer => (
              <tr key={customer.id}>
                <td><div className="flex items-center gap-3"><div className="admin-avatar"><UserRound size={17} strokeWidth={1.5} /></div><span>{customer.name}</span></div></td>
                <td><span dir="ltr">{customer.phone}</span></td>
                <td><div className="flex items-center gap-2"><div className="admin-mini-progress"><div style={{ width: `${Math.min(customer.stamps / customer.requiredStamps, 1) * 100}%` }} /></div><span dir="ltr">{customer.stamps}/{customer.requiredStamps}</span></div></td>
                <td>{customer.visits}</td><td>{customer.isActive ? t.active : t.inactive}</td>
              </tr>
            ))}</tbody>
          </table>
          {items.length === 0 && <p className="py-8 text-center text-sm text-muted">{t.noResults}</p>}
        </div>
        <p className="mt-3 text-xs text-muted">{t.recentNote}</p>
      </section>
    );
  }
  const overviewStats = dashboard && engagement ? [
    { Icon: UsersRound, label: t.totalCustomers, value: number(dashboard.totalCustomers) },
    { Icon: CalendarDays, label: t.totalVisits, value: number(dashboard.totalVisits) },
    { Icon: Repeat, label: t.returningCustomers, value: number(engagement.returningCustomers) },
    { Icon: Trophy, label: t.redeemed, value: number(dashboard.redeemedRewards) },
  ] : [];
  const analyticsStats = dashboard && engagement ? [
    { Icon: Repeat, label: t.returnRate, value: percent(engagement.returningCustomers, dashboard.totalCustomers) },
    { Icon: Stamp, label: t.totalStamps, value: number(dashboard.totalStamps) },
    { Icon: Gift, label: t.rewardRate, value: percent(dashboard.redeemedRewards, dashboard.redeemedRewards + dashboard.unlockedRewards) },
    { Icon: Receipt, label: t.revenue, value: `₪${number(dashboard.eligibleRevenue)}` },
    { Icon: CalendarDays, label: t.todayStamps, value: number(dashboard.todayStamps) },
    { Icon: Gift, label: t.unlocked, value: number(dashboard.unlockedRewards) },
  ] : [];
  function renderStats(items: typeof overviewStats) {
    return <div className="admin-stats-grid">{items.map(({ Icon, label, value }) => (
      <div key={label} className="admin-stat-card"><Icon size={23} strokeWidth={1.5} className="text-gold" /><p>{label}</p><span className="admin-stat-value">{value}</span></div>
    ))}</div>;
  }
  const dataTab = activeTab === "overview" || activeTab === "analytics";
  useLoyaltyRealtime("admin", loading || !dataTab, loadDashboard);
  return (
    <main dir={isArabic ? "rtl" : "ltr"} className="rexos-background min-h-dvh">
      <div className="admin-shell">
        <header className="passport-header">
          <button
  type="button"
  onClick={() => setActiveTab("overview")}
  aria-label="Overview"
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
<div className="flex items-center gap-3">
            <button type="button" onClick={changeLanguage} className="passport-language"><Globe size={15} strokeWidth={1.5} />{t.language}</button>
            <StaffLogout language={language} className="outline-button flex items-center gap-2" />
          </div>
        </header>
        <div className="admin-layout">
          <aside className="admin-sidebar">
            <div className="admin-sidebar-heading"><ShieldCheck size={20} strokeWidth={1.5} className="text-gold" /><span>{t.admin}</span></div>
            <p className="admin-sidebar-label">{t.management}</p>
            <nav className="admin-navigation">{navigation.map(({ id, Icon, label }) => (
              <button key={id} type="button" aria-current={activeTab === id ? "page" : undefined} onClick={() => setActiveTab(id)} className={`admin-nav-item ${activeTab === id ? "admin-nav-active" : ""}`}><Icon size={19} strokeWidth={1.5} /><span>{label}</span></button>
            ))}</nav>
          </aside>
          <div className="admin-content">
            {dataTab ? (
              <>
                <section className="admin-page-heading">
                  <h1 className="customer-greeting">{activeTab === "overview" ? t.overviewTitle : t.analyticsTitle}</h1>
                  <p>{activeTab === "overview" ? t.overviewSubtitle : t.analyticsSubtitle}</p>
                  <button type="button" disabled={loading} onClick={() => void loadDashboard()} className="outline-button mt-4 flex items-center justify-center gap-2 disabled:opacity-60"><RefreshCw size={16} className={loading ? "animate-spin" : ""} />{t.refresh}</button>
                </section>
                {loading && (!dashboard || !engagement) ? <div role="status" className="luxury-card admin-panel flex items-center justify-center gap-3"><LoaderCircle className="animate-spin" size={20} />{t.loading}</div> : failed || !dashboard || !engagement ? <div role="alert" className="luxury-card admin-panel flex items-center gap-3"><AlertCircle size={20} />{t.loadError}</div> : (
                  <>
                    {renderStats(activeTab === "overview" ? overviewStats : analyticsStats)}
                    {renderChart()}
                    {activeTab === "overview" ? renderCustomers() : (
                      <section className="luxury-card admin-panel">
                        <h2 className="admin-section-title mb-5">{t.engagement}</h2>
                        <div className="flex items-center justify-between gap-3"><span className="text-sm text-muted">{t.returningCustomers}</span><span className="text-gold-light">{engagement.returningCustomers} / {dashboard.totalCustomers}</span></div>
                        <div className="passport-progress mt-4"><div className="passport-progress-fill" style={{ width: `${Math.min(returnRate, 100)}%` }} /></div>
                        <p className="mt-3 text-sm text-gold-light">{percent(engagement.returningCustomers, dashboard.totalCustomers)}</p>
                        <p className="mt-3 text-xs text-muted">{t.returnDefinition}</p><p className="mt-2 text-xs text-muted">{t.rewardDefinition}</p>
                      </section>
                    )}
                  </>
                )}
              </>
            ) : activeTab === "customers" ? (
              <CustomerManagement language={language} onChanged={loadDashboard} />
            ) : activeTab === "rewards" ? (
              <RewardManagement language={language} />
            ) : activeTab === "staff" ? (
              <StaffManagement language={language} />
            ) : (
              <ProgramSettings language={language} />
            )}
          </div>
        </div>
        <footer className="staff-login-footer">© Rexos Restaurant & Cafe</footer>
      </div>
    </main>
  );
}
