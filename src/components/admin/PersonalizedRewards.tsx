"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Reward } from "@/types/rewards";
import { Search, UserRound, Gift, Check, Pencil, Trash2, Save, RefreshCw } from "lucide-react";

type Customer = { id: string; name: string; phone: string; memberCode: string; isActive: boolean; stamps: number; requiredStamps: number };
type Assignment = { customerId: string; rewardIds: string[] };
type Props = { language: "en" | "ar"; rewards: Reward[] };
export default function PersonalizedRewards({ language, rewards }: Props) {
  const ar = language === "ar";
  const tr = (en: string, arabic: string) => ar ? arabic : en;
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [query, setQuery] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [pending, setPending] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<"saved" | "removed" | "error" | null>(null);
  const busy = useRef(false);
  const load = useCallback(async () => {
    setLoading(true); setFailed(false);
    try {
      const client = createClient();
      const [c, a] = await Promise.all([client.rpc("admin_get_customers"), client.rpc("admin_get_reward_assignments")]);
      if (c.error || a.error || !Array.isArray(c.data) || !Array.isArray(a.data)) throw new Error("Load failed");
      setCustomers(c.data as Customer[]); setAssignments(a.data as Assignment[]);
    } catch { setFailed(true); } finally { setLoading(false); }
  }, []);
  useEffect(() => {
  const timer = window.setTimeout(() => {
    void load();
  }, 0);

  return () => window.clearTimeout(timer);
}, [load]);
  useEffect(() => {
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape" && !busy.current) setPending(null); };
    window.addEventListener("keydown", escape); return () => window.removeEventListener("keydown", escape);
  }, []);
  const validIds = new Set(rewards.map(r => r.id));
  const picked = selected.filter(id => validIds.has(id));
  const customer = customers.find(c => c.id === customerId);
  const name = (r: Reward) => ar ? r.nameAr : r.nameEn;
  const filtered = customers.filter(c => c.isActive && [c.name,c.phone,c.memberCode].some(v => v.toLowerCase().includes(query.trim().toLowerCase())));
  function choose(id: string) {
    setCustomerId(id); setSelected(assignments.find(a => a.customerId === id)?.rewardIds.filter(x => validIds.has(x)) ?? []); setNotice(null);
  }
  async function mutate(removeId?: string) {
    if (busy.current || loading || failed || (!removeId && (!customer?.isActive || picked.length !== 4))) return;
    busy.current = true; setSaving(true); setNotice(null);
    try {
      const client = createClient();
      const result = removeId ? await client.rpc("admin_remove_reward_assignment", {p_customer_id: removeId}) : await client.rpc("admin_save_reward_assignment", {p_customer_id: customerId, p_reward_ids: picked});
      if (result.error) throw result.error;
      setNotice(removeId ? "removed" : "saved");
      if (removeId === customerId) setSelected([]);
      setPending(null); await load();
    } catch { setNotice("error"); setPending(null); }
    finally { busy.current = false; setSaving(false); }
  }
  const disabled = loading || saving || failed;
  return <div className="mt-5 flex flex-col gap-5">
    <p className="text-sm text-muted">{tr("Select exactly four rewards from the library. Disabled default rewards may also be selected.", "اختر أربع مكافآت من المكتبة بالضبط، ويمكن اختيار المكافآت المعطلة ضمن المجموعة الافتراضية.")}</p>
    <button type="button" disabled={loading || saving} onClick={() => { setNotice(null); setCustomerId(""); setSelected([]); void load(); }} className="outline-button flex items-center justify-center gap-2"><RefreshCw size={16}/>{tr("Refresh", "تحديث")}</button>
    {loading ? <p role="status" className="text-sm text-muted">{tr("Loading...", "جارٍ التحميل...")}</p> : failed ? <p role="alert" className="text-sm text-[#e3a49a]">{tr("Unable to load configurations. Refresh and try again.", "تعذر تحميل الإعدادات. حدّث البيانات وحاول مجدداً.")}</p> : <>
      <div><label className="cashier-field-label" htmlFor="personalizedSearch">{tr("Select Customer", "اختر العميل")}</label><div className="luxury-input flex items-center gap-3 px-4"><Search size={18} className="text-gold"/><input id="personalizedSearch" disabled={saving} value={query} onChange={e => setQuery(e.target.value)} placeholder={tr("Search by name, phone or member code", "ابحث بالاسم أو الهاتف أو رقم العضوية")}/></div>
      <div className="reward-customer-list">{filtered.map(c => <button key={c.id} type="button" disabled={saving} onClick={() => choose(c.id)} aria-pressed={customerId === c.id} className={`reward-customer-option ${customerId === c.id ? "reward-option-selected" : ""}`}><div className="admin-avatar"><UserRound size={18}/></div><div className="min-w-0 flex-1 text-start"><p className="text-sm">{c.name}</p><p dir="ltr" className="text-xs text-muted text-start">{c.phone}</p></div><span dir="ltr" className="text-xs text-gold-light">{c.stamps}/{c.requiredStamps}</span>{customerId === c.id && <Check size={18}/>}</button>)}{!filtered.length && <p className="p-4 text-sm text-muted">{tr("No active customers found.", "لا يوجد عملاء نشطون مطابقون.")}</p>}</div></div>
      {customer && <div><div className="flex items-center justify-between gap-2"><h3 className="admin-section-title">{tr("Select Rewards", "اختر المكافآت")}</h3><span dir="ltr" className="text-gold-light">{picked.length}/4</span></div><p className="mt-2 text-sm text-muted">{customer.name}</p><div className="reward-selection-grid mt-4">{rewards.map(r => {const checked = picked.includes(r.id); return <button key={r.id} type="button" disabled={disabled || !customer.isActive || (!checked && picked.length >= 4)} aria-pressed={checked} onClick={() => setSelected(old => checked ? old.filter(id => id !== r.id) : [...old.filter(id => validIds.has(id)), r.id])} className={`reward-select-option ${checked ? "reward-option-selected" : ""}`}><Gift size={21} className="text-gold"/><span className="flex-1 text-start">{name(r)}{!r.enabled && <span className="block text-xs text-muted">{tr("Not in defaults", "خارج الافتراضية")}</span>}</span>{checked && <Check size={16}/>}</button>;})}</div><button type="button" disabled={disabled || !customer.isActive || picked.length !== 4} onClick={() => void mutate()} className="gold-button mt-5 flex items-center justify-center gap-2"><Save size={17}/>{tr("Save Configuration", "حفظ الإعدادات")}</button></div>}
      <div className="border-t border-border pt-5"><h3 className="admin-section-title mb-4">{tr("Personalized Reward Assignments", "المكافآت المخصصة للعملاء")}</h3>{!assignments.length && <p className="text-sm text-muted">{tr("No personalized rewards yet.", "لا توجد مكافآت مخصصة حتى الآن.")}</p>}{assignments.map(a => {const c = customers.find(x => x.id === a.customerId); const items = rewards.filter(r => a.rewardIds.includes(r.id)); return <div key={a.customerId} className="luxury-card mb-3 p-4"><div className="flex items-center gap-2"><div className="min-w-0 flex-1"><p className="text-gold-light">{c?.name ?? a.customerId}</p><p dir="ltr" className="text-xs text-muted text-start">{c?.phone}</p>{c && !c.isActive && <p className="text-xs text-muted">{tr("Inactive", "معطل")}</p>}</div><button type="button" disabled={saving || !c?.isActive} className="reward-small-button" aria-label={tr("Edit configuration", "تعديل التخصيص")} onClick={() => choose(a.customerId)}><Pencil size={16}/></button><button type="button" disabled={saving} className="reward-small-button" aria-label={tr("Remove personalization", "إلغاء التخصيص")} onClick={() => setPending(a.customerId)}><Trash2 size={16}/></button></div><div className="reward-assignment-tags mt-3">{items.map(r => <span key={r.id}>{name(r)}</span>)}</div>{items.length !== 4 && <p role="status" className="mt-3 text-xs text-[#e3a49a]">{tr("Incomplete configuration. Select four rewards again.", "التخصيص غير مكتمل. اختر أربع مكافآت من جديد.")}</p>}</div>;})}</div>
    </>}
    {notice && <p role="status" className={`cashier-notice ${notice === "error" ? "cashier-notice-error" : "cashier-notice-success"}`}>{notice === "saved" ? tr("Configuration saved.", "تم حفظ التخصيص.") : notice === "removed" ? tr("Personalization removed.", "تم إلغاء التخصيص.") : tr("Unable to save. Refresh and try again.", "تعذر الحفظ. حدّث البيانات وحاول مجدداً.")}</p>}
    {pending && <div className="passport-modal-overlay" onClick={() => { if (!busy.current) setPending(null); }}><section role="dialog" aria-modal="true" aria-label={tr("Remove personalization", "إلغاء التخصيص")} className="passport-modal reward-delete-modal text-center" onClick={e => e.stopPropagation()}><Trash2 size={32} className="mx-auto mb-4 text-gold"/><h2 className="admin-section-title">{tr("Remove personalization?", "إلغاء التخصيص؟")}</h2><p className="mt-3 text-gold-light">{customers.find(c => c.id === pending)?.name}</p><p className="mt-3 text-sm text-muted">{tr("Future sessions will use default rewards. Existing cards stay unchanged.", "ستستخدم الجلسات المستقبلية المكافآت الافتراضية، ولن تتغير البطاقات السابقة.")}</p><div className="mt-6 grid grid-cols-2 gap-3"><button type="button" disabled={saving} className="gold-button" onClick={() => void mutate(pending)}>{tr("Confirm", "تأكيد")}</button><button type="button" disabled={saving} className="outline-button" onClick={() => setPending(null)}>{tr("Cancel", "إلغاء")}</button></div></section></div>}
  </div>;
}
