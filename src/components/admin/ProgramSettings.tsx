"use client";
import {useEffect,useState,useRef,useCallback} from "react";
import {Receipt,Stamp,Save,RefreshCw} from "lucide-react";
import {createClient} from "@/lib/supabase/client";
type Settings={minimumBill:number;requiredStamps:number;currency:string;programActive:boolean};
export default function ProgramSettings({language}:{language:"en"|"ar"}){
 const ar=language==="ar";
 const [settings,setSettings]=useState<Settings|null>(null);
 const [amount,setAmount]=useState("");
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [notice,setNotice]=useState<"saved"|"invalid"|"error"|null>(null);
 const busy=useRef(false);
 
const apply = useCallback((data: Settings) => {
  setSettings(data);
  setAmount(String(data.minimumBill));
}, []);

const load = useCallback(async () => {
  setLoading(true);
  setNotice(null);

  try {
    const { data, error } = await createClient()
      .rpc("admin_get_settings");

    if (error || !data) {
      throw error ?? new Error("No settings");
    }

    apply(data as Settings);

  } catch {
    setSettings(null);
    setNotice("error");

  } finally {
    setLoading(false);
  }
}, [apply]);

useEffect(() => {
  const timer = window.setTimeout(() => {
    void load();
  }, 0);

  return () => window.clearTimeout(timer);
}, [load]);

 async function save(){if(busy.current||!settings)return;const n=Number(amount);if(!/^\d+(\.\d{1,2})?$/.test(amount.trim())||!Number.isFinite(n)||n<0.01||n>99999999.99){setNotice("invalid");return;}busy.current=true;setSaving(true);setNotice(null);try{const {data,error}=await createClient().rpc("admin_save_settings",{p_minimum_bill:n});if(error||!data)throw error??new Error("No settings");apply(data as Settings);setNotice("saved");}catch{setNotice("error");}finally{busy.current=false;setSaving(false);}}
 return <><section className="admin-page-heading"><h1 className="customer-greeting">{ar?"إعدادات برنامج الولاء":"Loyalty Program Settings"}</h1><p>{ar?"تعديل شروط برنامج الولاء.":"Configure the loyalty program rules."}</p></section><section className="luxury-card admin-panel"><button type="button" className="outline-button mb-5 flex items-center gap-2" disabled={loading||saving} onClick={()=>void load()}><RefreshCw size={16} className={loading?"animate-spin":""}/>{ar?"تحديث":"Refresh"}</button>{loading?<p role="status" className="text-muted">{ar?"جارٍ التحميل...":"Loading..."}</p>:settings&&<form onSubmit={e=>{e.preventDefault();void save();}}><div className="admin-form-grid"><div><label htmlFor="minimumBill" className="cashier-field-label">{ar?"الحد الأدنى للفاتورة (شيقل)":"Minimum Bill Amount (₪)"}</label><div className="luxury-input flex items-center gap-3 px-4"><Receipt size={18} className="text-gold"/><input id="minimumBill" dir="ltr" type="number" min="0.01" max="99999999.99" step="0.01" required disabled={saving} value={amount} onChange={e=>{setAmount(e.target.value);setNotice(null);}}/></div></div><div><label htmlFor="requiredStamps" className="cashier-field-label">{ar?"عدد الأختام المطلوبة":"Required Stamps"}</label><div className="luxury-input flex items-center gap-3 px-4"><Stamp size={18} className="text-gold"/><input id="requiredStamps" type="number" value={settings.requiredStamps} readOnly/></div></div></div><div className="mt-6 border-t border-border pt-5"><p className="text-sm text-foreground">{ar?"سياسة الأختام":"Stamp Policy"}</p><p className="mt-2 text-sm text-muted">{ar?"ختم واحد لكل فاتورة مؤهلة. تغيير الحد الأدنى يسري على الأختام الجديدة فقط.":"One stamp per eligible invoice. Minimum bill changes apply only to new stamps."}</p></div><div className="mt-5 flex items-center justify-between"><span className="text-sm text-muted">{ar?"العملة":"Currency"}</span><span dir="ltr" className="text-gold-light">{settings.currency} (₪)</span></div><div className="mt-5 flex items-center justify-between"><span className="text-sm text-muted">{ar?"حالة البرنامج":"Program Status"}</span><span className="text-gold-light">{settings.programActive?(ar?"نشط":"Active"):(ar?"متوقف":"Inactive")}</span></div><button type="submit" disabled={saving||Number(amount)===settings.minimumBill} className="gold-button mt-5 flex items-center justify-center gap-2"><Save size={17}/>{saving?(ar?"جارٍ الحفظ...":"Saving..."):(ar?"حفظ التغييرات":"Save Changes")}</button></form>}{notice&&<p role={notice==="saved"?"status":"alert"} className={`mt-4 text-sm ${notice==="saved"?"text-gold-light":"text-[#e3a49a]"}`}>{notice==="saved"?(ar?"تم حفظ الإعدادات.":"Settings saved."):notice==="invalid"?(ar?"أدخل قيمة صحيحة للفاتورة.":"Enter a valid bill amount."):(ar?"تعذر تحميل أو حفظ الإعدادات.":"Unable to load or save settings.")}</p>}</section></>;
}
