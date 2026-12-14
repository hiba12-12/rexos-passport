"use client";

import { useCallback, useEffect, useState } from "react";
import { Search, UserRound, RefreshCw, LoaderCircle, CircleCheck, CircleOff, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export type AdminCustomer = {
  id: string; name: string; nameAr: string; phone: string; memberCode: string;
  isActive: boolean; joinedAt: string; requiredStamps: number; stamps: number;
  visits: number; rewardsRedeemed: number;
};

type Props = { language: "en" | "ar"; onChanged: () => Promise<void> };
const translations = {
  en: {
    title: "Customer Management", subtitle: "View loyalty accounts and manage customer access.",
    list: "Customer List", search: "Search by name, phone or membership ID", all: "All", active: "Active", inactive: "Inactive",
    name: "Customer Name", phone: "Phone Number", member: "Membership ID", stamps: "Stamps", visits: "Visits", rewards: "Rewards Redeemed", status: "Status", action: "Action",
    refresh: "Refresh", loading: "Loading customers...", empty: "No customers found.", error: "Unable to load customers. Please try again.",
    deactivate: "Deactivate", activate: "Activate", confirmDeactivate: "Deactivate customer account?", confirmActivate: "Activate customer account?",
    deactivateText: "The customer will lose access to the loyalty program. Existing stamps, visits and rewards will be preserved.",
    activateText: "The customer will regain access to the loyalty program and their existing passport.",
    cancel: "Cancel", confirm: "Confirm", saving: "Saving...", saved: "Account status updated successfully.", saveError: "Unable to update account status. Refresh and try again.", total: "Matching customers",
  },
  ar: {
    title: "إدارة العملاء", subtitle: "عرض حسابات الولاء وإدارة صلاحية دخول العملاء.",
    list: "قائمة العملاء", search: "ابحث بالاسم أو رقم الهاتف أو العضوية", all: "الكل", active: "نشط", inactive: "معطل",
    name: "اسم العميل", phone: "رقم الهاتف", member: "رقم العضوية", stamps: "الأختام", visits: "الزيارات", rewards: "المكافآت المستلمة", status: "الحالة", action: "الإجراء",
    refresh: "تحديث", loading: "جارٍ تحميل العملاء...", empty: "لم يتم العثور على عملاء.", error: "تعذر تحميل العملاء. يرجى المحاولة مرة أخرى.",
    deactivate: "تعطيل", activate: "تفعيل", confirmDeactivate: "تعطيل حساب العميل؟", confirmActivate: "تفعيل حساب العميل؟",
    deactivateText: "سيتم منع العميل من الوصول إلى برنامج الولاء، مع الاحتفاظ بأختامه وزياراته ومكافآته.",
    activateText: "سيتمكن العميل من الوصول مجدداً إلى برنامج الولاء وجوازه الحالي.",
    cancel: "إلغاء", confirm: "تأكيد", saving: "جارٍ الحفظ...", saved: "تم تحديث حالة الحساب بنجاح.", saveError: "تعذر تحديث حالة الحساب. حدّث البيانات وحاول مجدداً.", total: "العملاء المطابقون",
  },
};

export default function CustomerManagement({ language, onChanged }: Props) {
  const t = translations[language];
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "inactive">("all");
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pending, setPending] = useState<AdminCustomer | null>(null);
  const [notice, setNotice] = useState<"saved" | "saveError" | null>(null);
  const loadCustomers = useCallback(async () => {
    setLoading(true); setFailed(false);
    try {
      const { data, error } = await createClient().rpc("admin_get_customers");
      if (error || !Array.isArray(data)) throw new Error(error?.message ?? "Invalid response");
      setCustomers(data as AdminCustomer[]);
    } catch { setCustomers([]); setFailed(true); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
  const timer = window.setTimeout(() => {
    void loadCustomers();
  }, 0);

  return () => window.clearTimeout(timer);
}, [loadCustomers]);
  useEffect(() => {
    function escape(event: KeyboardEvent) { if (event.key === "Escape" && !saving) setPending(null); }
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [saving]);
  async function changeStatus() {
    if (!pending || saving) return;
    const target = pending;
    setSaving(true); setNotice(null);
    try {
      const { error } = await createClient().rpc("admin_set_customer_active", {
        p_customer_id: target.id, p_is_active: !target.isActive,
      });
      if (error) throw error;
      setPending(null); setNotice("saved");
      await loadCustomers();
      await onChanged();
    } catch { setPending(null); setNotice("saveError"); }
    finally { setSaving(false); }
  }
  const query = search.trim().toLowerCase();
  const items = customers.filter(c => {
    const matches = [c.name, c.phone, c.memberCode].some(value => value.toLowerCase().includes(query));
    return matches && (filter === "all" || (filter === "active" ? c.isActive : !c.isActive));
  });
  return (
    <>
      <section className="admin-page-heading"><h1 className="customer-greeting">{t.title}</h1><p>{t.subtitle}</p></section>
      <section className="luxury-card admin-panel">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="admin-section-title">{t.list}</h2>
          <button type="button" disabled={loading || saving || !!pending} onClick={() => { setNotice(null); void loadCustomers(); }} className="outline-button flex items-center justify-center gap-2 disabled:opacity-60"><RefreshCw size={16} className={loading ? "animate-spin" : ""}/>{t.refresh}</button>
        </div>
        <div className="luxury-input mb-4 flex items-center gap-3 px-4"><Search size={18} className="shrink-0 text-gold"/><input type="search" aria-label={t.search} placeholder={t.search} value={search} onChange={e => setSearch(e.target.value)} /></div>
        <div className="mb-5 flex flex-wrap gap-2">{(["all", "active", "inactive"] as const).map(value => <button key={value} type="button" aria-pressed={filter === value} className={`${filter === value ? "gold-button" : "outline-button"}`} onClick={() => setFilter(value)}>{t[value]}</button>)}</div>
        {notice && <div role="status" className={`cashier-notice ${notice === "saved" ? "cashier-notice-success" : "cashier-notice-error"}`}>{t[notice]}</div>}
        {loading ? <p role="status" className="flex items-center justify-center gap-2 py-8 text-muted"><LoaderCircle size={18} className="animate-spin"/>{t.loading}</p> : failed ? <p role="alert" className="flex items-center gap-2 py-6 text-muted"><AlertCircle size={18}/>{t.error}</p> : <>
          <p className="mb-3 text-xs text-muted">{t.total}: {items.length}</p>
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead><tr><th>{t.name}</th><th>{t.phone}</th><th>{t.stamps}</th><th>{t.visits}</th><th>{t.rewards}</th><th>{t.status}</th><th>{t.action}</th></tr></thead>
              <tbody>{items.map(c => <tr key={c.id}>
                <td><div className="flex items-center gap-3"><div className="admin-avatar"><UserRound size={17}/></div><div><p>{c.name}</p><p dir="ltr" title={c.memberCode} className="mt-1 break-all text-[10px] text-muted">{c.memberCode}</p></div></div></td>
                <td><span dir="ltr">{c.phone}</span></td>
                <td><div className="flex items-center gap-2"><div className="admin-mini-progress"><div style={{width: `${Math.min(1, c.stamps / Math.max(1, c.requiredStamps)) * 100}%`}}/></div><span dir="ltr">{c.stamps}/{c.requiredStamps}</span></div></td>
                <td>{c.visits}</td><td>{c.rewardsRedeemed}</td>
                <td><span className="flex items-center gap-1 text-xs" style={{color: c.isActive ? "#a5bd91" : "#e3a49a"}}>{c.isActive ? <CircleCheck size={14}/> : <CircleOff size={14}/>} {c.isActive ? t.active : t.inactive}</span></td>
                <td><button type="button" disabled={saving || !!pending} className="outline-button disabled:opacity-60" onClick={() => { setNotice(null); setPending(c); }}>{c.isActive ? t.deactivate : t.activate}</button></td>
              </tr>)}</tbody>
            </table>
            {items.length === 0 && <p className="py-8 text-center text-sm text-muted">{t.empty}</p>}
          </div>
        </>}
      </section>
      {pending && <div className="passport-modal-overlay" onClick={() => { if (!saving) setPending(null); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="customer-status-title" className="passport-modal text-center" onClick={e => e.stopPropagation()}>
          {pending.isActive ? <CircleOff size={35} className="mx-auto mb-4 text-[#e3a49a]"/> : <CircleCheck size={35} className="mx-auto mb-4 text-gold-light"/>}
          <h2 id="customer-status-title" className="cashier-section-title">{pending.isActive ? t.confirmDeactivate : t.confirmActivate}</h2>
          <p className="mt-4 text-gold-light">{pending.name}</p><p dir="ltr" className="mt-1 text-xs text-muted">{pending.phone}</p>
          <p className="mt-4 text-sm leading-6 text-muted">{pending.isActive ? t.deactivateText : t.activateText}</p>
          <div className="mt-6 grid grid-cols-2 gap-3"><button type="button" disabled={saving} onClick={() => void changeStatus()} className="gold-button disabled:opacity-60">{saving ? t.saving : t.confirm}</button><button type="button" autoFocus disabled={saving} onClick={() => setPending(null)} className="outline-button disabled:opacity-60">{t.cancel}</button></div>
        </section>
      </div>}
    </>
  );
}
