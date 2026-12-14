"use client";
import { useEffect, useState, useRef ,useCallback } from "react";
import { RefreshCw, CircleCheck, CircleOff, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
type Staff = { id:string; fullName:string; email:string|null; role:"admin"|"cashier"; isActive:boolean };
export default function StaffManagement({language}:{language:"en"|"ar"}) {
  const ar=language==="ar";
  const [staff,setStaff]=useState<Staff[]>([]);
  const [loading,setLoading]=useState(true);
  const [failed,setFailed]=useState(false);
  const [pending,setPending]=useState<Staff|null>(null);
  const [saving,setSaving]=useState(false);
  const [notice,setNotice]=useState<"saved"|"error"|null>(null);
  const busy=useRef(false);
  const load = useCallback(async () => {
    setLoading(true);setFailed(false);
    try { const {data,error}=await createClient().rpc("admin_get_staff"); if(error||!Array.isArray(data)) throw error??new Error("Invalid response");setStaff(data as Staff[]); }
    catch {setFailed(true);setStaff([]);} finally {setLoading(false);}
  }, []);
  useEffect(() => {
  const timer = window.setTimeout(() => {
    void load();
  }, 0);

  return () => window.clearTimeout(timer);
}, [load]);
  async function confirm(){
    if(!pending||busy.current)return;
    busy.current=true;setSaving(true);setNotice(null);
    try {const {error}=await createClient().rpc("admin_set_cashier_active",{p_cashier_id:pending.id,p_is_active:!pending.isActive});if(error)throw error;setPending(null);setNotice("saved");await load();}
    catch {setNotice("error");} finally {busy.current=false;setSaving(false);}
  }
  return <>
    <section className="admin-page-heading"><h1 className="customer-greeting">{ar?"إدارة الموظفين":"Staff Management"}</h1><p>{ar?"إدارة صلاحيات موظفي المطعم.":"Manage authorized restaurant staff."}</p></section>
    <section className="luxury-card admin-panel">
      <div className="mb-5 flex items-center justify-between gap-3"><h2 className="admin-section-title">{ar?"الموظفون":"Staff Accounts"}</h2><button type="button" disabled={loading||saving||!!pending} onClick={()=>void load()} className="outline-button flex items-center gap-2"><RefreshCw size={16} className={loading?"animate-spin":""}/>{ar?"تحديث":"Refresh"}</button></div>
      {loading?<p role="status" className="text-muted">{ar?"جارٍ التحميل...":"Loading..."}</p>:failed?<p role="alert" className="text-[#e3a49a]">{ar?"تعذر تحميل الموظفين.":"Unable to load staff."}</p>:<div className="admin-table-wrapper"><table className="admin-table"><thead><tr>{(ar?["الاسم","البريد الإلكتروني","الصلاحية","الحالة","الإجراء"]:["Name","Email","Role","Status","Action"]).map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{staff.map(s=><tr key={s.id}><td>{s.fullName}</td><td dir="ltr">{s.email??"—"}</td><td>{s.role==="admin"?(ar?"مدير":"Administrator"):(ar?"كاشير":"Cashier")}</td><td><span className={s.isActive?"admin-status":"text-muted"}>{s.isActive?(ar?"نشط":"Active"):(ar?"معطل":"Inactive")}</span></td><td>{s.role==="cashier"?<button type="button" className="reward-small-button" disabled={saving||!!pending} onClick={()=>{setNotice(null);setPending(s);}}>{s.isActive?<CircleOff size={15}/>:<CircleCheck size={15}/>} {s.isActive?(ar?"تعطيل":"Deactivate"):(ar?"تفعيل":"Activate")}</button>:<ShieldCheck size={18} className="text-gold"/>}</td></tr>)}</tbody></table>{staff.length===0&&<p className="py-5 text-muted">{ar?"لا يوجد موظفون.":"No staff accounts."}</p>}</div>}
      {!pending&&notice&&<p role="status" className="mt-4 text-sm text-gold-light">{notice==="saved"?(ar?"تم تحديث الحساب.":"Account updated."):(ar?"تعذر تحديث الحساب.":"Unable to update account.")}</p>}
      <p className="mt-5 text-xs leading-6 text-muted">{ar?"إنشاء الموظفين وتغيير كلمات المرور يتم من Supabase Authentication. لا يمكن تعطيل حساب مدير من هنا.":"Create staff and manage passwords in Supabase Authentication. Administrator accounts cannot be disabled here."}</p>
    </section>
    {pending&&<div className="passport-modal-overlay" onClick={()=>{if(!saving)setPending(null);}}><section role="dialog" aria-modal="true" aria-label={ar?"تأكيد تغيير الحساب":"Confirm account change"} className="passport-modal text-center" onClick={e=>e.stopPropagation()}><h2 className="admin-section-title">{pending.isActive?(ar?"تعطيل حساب الكاشير؟":"Deactivate cashier?"):(ar?"تفعيل حساب الكاشير؟":"Activate cashier?")}</h2><p className="mt-4 text-gold-light">{pending.fullName}</p><p className="mt-3 text-sm text-muted">{ar?"سيتم الاحتفاظ بسجل عملياته السابقة.":"Existing transaction history will be preserved."}</p>{notice==="error"&&<p role="alert" className="mt-3 text-[#e3a49a]">{ar?"تعذر تحديث الحساب.":"Unable to update account."}</p>}<div className="mt-6 grid grid-cols-2 gap-3"><button type="button" autoFocus disabled={saving} onClick={()=>void confirm()} className="gold-button">{saving?(ar?"جارٍ الحفظ...":"Saving..."):(ar?"تأكيد":"Confirm")}</button><button type="button" disabled={saving} onClick={()=>setPending(null)} className="outline-button">{ar?"إلغاء":"Cancel"}</button></div></section></div>}
  </>;
}
