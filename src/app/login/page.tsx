"use client";
import { useLanguage } from "@/hooks/useLanguage";
import { useState, useEffect, useRef } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Image from "next/image";
import Link from "next/link";
import { Globe, Phone, LockKeyhole, Eye, EyeOff, LoaderCircle, AlertCircle, ArrowRight, ArrowLeft, LogIn } from "lucide-react";

export default function CustomerLoginPage() {
  const router = useRouter();
  const [language,setLanguage] = useLanguage();
  const ar = language === "ar";
  const [countryCode,setCountryCode] = useState("+970");
  const [phone,setPhone] = useState("");
  const [password,setPassword] = useState("");
  const [visible,setVisible] = useState(false);
  const [loading,setLoading] = useState(false);
  const [notice,setNotice] = useState("");
  const [completeName,setCompleteName] = useState("");
  const [needsProfile,setNeedsProfile] = useState(false);
  const busy = useRef(false);
  useEffect(() => { document.documentElement.lang = language; document.documentElement.dir = ar ? "rtl" : "ltr"; }, [language,ar]);
  const tr = (en:string, arabic:string) => ar ? arabic : en;
  const BackArrow = ar ? ArrowRight : ArrowLeft;
  function toggleLanguage(){setLanguage(ar?"en":"ar");setNotice("");}
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(busy.current)return;
    setNotice("");
    const local=phone.replace(/\D/g,"").replace(/^0/,"");
    if(!/^5\d{8}$/.test(local)){setNotice(tr("Please enter a valid phone number.","يرجى إدخال رقم هاتف صحيح."));return;}
    const fullPhone=countryCode+local;
    busy.current=true;setLoading(true);
    const supabase=createClient();
    try{
      const {data,error}=await supabase.auth.signInWithPassword({phone:fullPhone,password});
      if(error||!data.user||!data.session){setNotice(error?.status===429?tr("Too many attempts. Try again later.","محاولات كثيرة. حاول لاحقاً."):tr("Incorrect phone number or password.","رقم الهاتف أو كلمة المرور غير صحيحة."));return;}
      const {data:profile,error:profileError}=await supabase.from("profiles").select("id,role,is_active").eq("id",data.user.id).maybeSingle();
      if(profileError || (profile && (profile.role!=="customer" || !profile.is_active))){await supabase.auth.signOut({scope:"local"});setNotice(tr("Unable to access this account.","تعذر الدخول إلى هذا الحساب."));return;}
      if(!profile){
        const fullName=completeName.trim();
        if(!needsProfile || fullName.length<2 || fullName.length>100 || !/\p{L}/u.test(fullName)){
          await supabase.auth.signOut({scope:"local"});setNeedsProfile(true);setNotice(tr("Enter your full name to finish registration.","أدخل اسمك الكامل لاستكمال التسجيل."));return;
        }
        const {data:member,error:registrationError}=await supabase.rpc("register_customer",{p_full_name:fullName});
        if(registrationError||!member){await supabase.auth.signOut({scope:"local"});setNotice(tr("Unable to complete registration. Please try again.","تعذر استكمال التسجيل. يرجى المحاولة مجدداً."));return;}
      }
      setPassword("");router.replace("/passport");router.refresh();
    }catch{setNotice(tr("Something went wrong. Please try again.","حدث خطأ. يرجى المحاولة مجدداً."));}finally{busy.current=false;setLoading(false);}
  }
  return (
    <main dir={ar ? "rtl" : "ltr"} className="rexos-background min-h-dvh">
      <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-5 sm:px-8">
        <header className="flex items-center justify-between border-b border-border/50 py-4">
          <Link href="/" className="flex items-center gap-2 text-sm text-gold-light" aria-label={tr("Back to home", "العودة للرئيسية")}><BackArrow size={19}/><span>{tr("Home", "الرئيسية")}</span></Link>
          <button type="button" onClick={toggleLanguage} className="flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs text-gold-light"><Globe size={15}/>{ar ? "English" : "العربية"}</button>
        </header>
        <div className="flex flex-1 flex-col items-center justify-center py-5 sm:py-7">
          <div className="relative mx-auto h-[100px] w-full max-w-[300px] overflow-hidden sm:h-[112px]">
            <Image src="/branding/logo1.png" alt="Rexos Restaurant and Cafe" fill priority sizes="300px" className="object-contain scale-[2.4]" />
          </div>
          <p dir="ltr" className="mb-5 text-center text-[10px] tracking-[0.3em] text-gold-light">DIGITAL PASSPORT</p>
          <section className="auth-card w-full max-w-[440px] !p-5 sm:!p-7">
            <div className="mb-6 text-center">
              <h1 className="heading-font text-[30px] leading-tight text-gold-light">{tr("Welcome Back", "أهلاً بعودتك")}</h1>
              <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-muted">{tr("Sign in to access your digital passport and rewards.", "سجّل الدخول للوصول إلى جوازك الرقمي ومكافآتك.")}</p>
            </div>
            <form onSubmit={submit} className="flex flex-col gap-4" aria-busy={loading}>
              <div>
                <label htmlFor="phone" className="mb-2 block text-xs font-medium text-foreground">{tr("Phone Number", "رقم الهاتف")}</label>
                <div dir="ltr" className="luxury-input flex min-w-0 items-center gap-3 px-4">
                  <Phone size={18} className="shrink-0 text-gold"/>
                  <select aria-label={tr("Country code", "مفتاح الهاتف")} className="phone-code-select shrink-0" value={countryCode} disabled={loading} onChange={e=>{setCountryCode(e.target.value);setNeedsProfile(false);setCompleteName("");setNotice("");}}><option value="+970">+970</option><option value="+972">+972</option></select>
                  <span className="h-6 shrink-0 border-l border-border"/>
                  <input id="phone" className="min-w-0 flex-1" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="59 XXX XXXX" maxLength={10} required disabled={loading} value={phone} onChange={e=>{setPhone(e.target.value.replace(/\D/g,""));setNeedsProfile(false);setCompleteName("");setNotice("");}}/>
                </div>
              </div>
              <div>
                <label htmlFor="password" className="mb-2 block text-xs font-medium text-foreground">{tr("Password", "كلمة المرور")}</label>
                <div dir="ltr" className="luxury-input flex min-w-0 items-center gap-3 px-4">
                  <LockKeyhole size={18} className="shrink-0 text-gold"/>
                  <input id="password" className="min-w-0 flex-1" type={visible?"text":"password"} autoComplete="current-password" placeholder={tr("Enter your password", "أدخل كلمة المرور")} required maxLength={72} disabled={loading} value={password} onChange={e=>{setPassword(e.target.value);setNotice("");}}/>
                  <button type="button" aria-label={visible?tr("Hide password","إخفاء كلمة المرور"):tr("Show password","إظهار كلمة المرور")} aria-pressed={visible} onClick={()=>setVisible(!visible)} className="shrink-0 p-1 text-gold">{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button>
                </div>
              </div>
              {needsProfile&&<div><label htmlFor="completeName" className="mb-2 block text-xs font-medium text-foreground">{tr("Full name","الاسم الكامل")}</label><div className="luxury-input flex items-center px-4"><input id="completeName" className="min-w-0 flex-1" required minLength={2} maxLength={100} autoComplete="name" disabled={loading} value={completeName} onChange={e=>setCompleteName(e.target.value)}/></div></div>}
              {notice&&<div role="alert" className="customer-login-error"><AlertCircle size={16}/>{notice}</div>}
              <button type="submit" disabled={loading} className="gold-button mt-1 flex w-full items-center justify-center gap-2 disabled:opacity-60">{loading?<LoaderCircle size={18} className="animate-spin"/>:<LogIn size={17}/>} {loading?tr("Please wait…","جارٍ التنفيذ…"):tr("Sign In","تسجيل الدخول")}</button>
            </form>
            <div className="my-4 h-px bg-border/60"/>
            <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-xs text-muted"><span>{tr("Don't have an account?","ليس لديك حساب؟")}</span><Link href="/" className="font-medium text-gold-light hover:underline">{tr("Create your passport","أنشئ جوازك الرقمي")}</Link></div>
          </section>
        </div>
        <footer dir="ltr" className="border-t border-border/50 py-3 text-center text-[10px] tracking-wider text-muted">REXOS · DIGITAL LOYALTY EXPERIENCE</footer>
      </div>
    </main>
  );
}
