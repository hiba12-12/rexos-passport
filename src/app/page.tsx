"use client";
import { useLanguage } from "@/hooks/useLanguage";
import { useState, useEffect, useRef } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Image from "next/image";
import Link from "next/link";
import { Globe, Phone, LockKeyhole, Eye, EyeOff, LoaderCircle, AlertCircle, ArrowRight, ArrowLeft, BookOpen, UserRound, LogIn, Stamp, Receipt, Gift } from "lucide-react";

export default function WelcomePage() {
  const router = useRouter();
  const [language,setLanguage] = useLanguage();
  const ar = language === "ar";
  const [countryCode,setCountryCode] = useState("+970");
  const [phone,setPhone] = useState("");
  const [password,setPassword] = useState("");
  const [visible,setVisible] = useState(false);
  const [loading,setLoading] = useState(false);
  const [notice,setNotice] = useState("");
  const busy = useRef(false);
  useEffect(() => { document.documentElement.lang = language; document.documentElement.dir = ar ? "rtl" : "ltr"; }, [language,ar]);
  const tr = (en:string, arabic:string) => ar ? arabic : en;
  const Arrow = ar ? ArrowLeft : ArrowRight;
  function toggleLanguage(){setLanguage(ar?"en":"ar");setNotice("");}
  const [name,setName] = useState("");
  const [confirm,setConfirm] = useState("");
  const [year,setYear] = useState<number|null>(null);
  useEffect(()=>{const timer=window.setTimeout(()=>setYear(new Date().getFullYear()),0);return ()=>window.clearTimeout(timer);},[]);
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(busy.current)return;
    setNotice("");
    const local=phone.replace(/\D/g,"").replace(/^0/,"");
    if(!/^5\d{8}$/.test(local)){setNotice(tr("Please enter a valid phone number.","يرجى إدخال رقم هاتف صحيح."));return;}
    const fullPhone=countryCode+local;
    const fullName=name.trim();
    if(fullName.length<2||fullName.length>100||!/\p{L}/u.test(fullName)){setNotice(tr("Please enter a valid full name.","يرجى إدخال اسم كامل صحيح."));return;}
    if(password.length<8 || new TextEncoder().encode(password).length>72){setNotice(tr("Use at least 8 characters and at most 72 UTF-8 bytes.","استخدم 8 أحرف على الأقل وبحد أقصى 72 بايت."));return;}
    if(password!==confirm){setNotice(tr("Passwords do not match.","كلمتا المرور غير متطابقتين."));return;}
    busy.current=true;setLoading(true);
    const supabase=createClient();
    try{
      const {data,error}=await supabase.auth.signUp({phone:fullPhone,password});
      if(error){
        const exists=["user_already_exists","phone_exists"].includes(error.code??"") || /already registered/i.test(error.message);
        setNotice(exists?tr("This number is already registered. Please log in.","رقم الهاتف مسجل مسبقاً. يرجى تسجيل الدخول."):error.status===429?tr("Too many requests. Try again later.","طلبات كثيرة. حاول لاحقاً."):tr("Unable to create account. Check your password and try again.","تعذر إنشاء الحساب. تحقق من كلمة المرور وحاول مجدداً."));return;
      }
      if(!data.session||!data.user){setNotice(tr("Registration requires phone confirmation. Contact support.","التسجيل يتطلب تأكيد الهاتف. تواصل مع الدعم."));return;}
      const {data:member,error:registrationError}=await supabase.rpc("register_customer",{p_full_name:fullName});
      if(registrationError||!member){await supabase.auth.signOut({scope:"local"});setNotice(registrationError?.message==="ACCOUNT_ALREADY_EXISTS"?tr("Account already exists. Please log in.","الحساب موجود مسبقاً. يرجى تسجيل الدخول."):tr("Unable to finish registration. Sign in to complete your profile.","تعذر إكمال التسجيل. سجل الدخول لإكمال ملفك."));return;}
      setPassword("");router.replace("/passport");router.refresh();
    }catch{setNotice(tr("Something went wrong. Please try again.","حدث خطأ. يرجى المحاولة مجدداً."));}finally{busy.current=false;setLoading(false);}
  }
  return <main dir={ar?"rtl":"ltr"} className="rexos-background min-h-dvh"><div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-5 sm:px-10">
    <header className="flex items-center justify-between border-b border-border/50 py-5"><span className="text-[10px] tracking-[0.2em] text-gold-dark sm:text-xs">REXOS RESTAURANT &amp; CAFE</span><button type="button" onClick={toggleLanguage} className="flex items-center gap-2 rounded-full border border-border px-4 py-2 text-xs text-gold-light hover:bg-gold/10"><Globe size={15}/>{ar?"English":"العربية"}</button></header>
    <div className="grid flex-1 items-center gap-8 py-10 lg:grid-cols-2 lg:gap-20 lg:py-14">
    <section className="mx-auto w-full max-w-md text-center"><div className={`relative mx-auto w-full overflow-hidden ${ar?"mt-3 mb-1 h-[125px] max-w-[380px] sm:mt-4 sm:h-[150px]":"mt-6 mb-2 h-[160px] max-w-[440px] sm:mt-8 sm:h-[190px]"}`}><Image src="/branding/logo1.png" alt="Rexos Restaurant and Cafe" fill priority sizes="(max-width: 640px) 320px, 440px" className={`object-contain ${ar?"scale-[2.4] translate-y-1":"scale-[2.4] translate-y-3"}`}/></div><p className="eyebrow">{tr("Welcome to our loyalty program","أهلاً بك في عالم ريكسوس")}</p><h1 className="passport-title mt-3">{tr("Digital Passport","جواز السفر الرقمي")}</h1><div className="mx-auto my-5 h-px w-14 bg-gold-dark"/><p className="welcome-description mx-auto max-w-xs text-[15px] leading-7 text-muted">{tr("Every visit brings you closer to something special.","كل زيارة تقرّبك من مكافأتك القادمة.")}</p><div className="relative mx-auto mt-8 hidden h-48 items-center justify-center lg:flex"><div className="absolute h-40 w-60 rounded-full bg-gold/10 blur-3xl"/><div className="relative flex h-40 w-28 -rotate-12 flex-col items-center justify-center rounded-lg border border-gold-dark bg-gradient-to-br from-[#21180e] to-black shadow-2xl"><div className="absolute inset-[5px] rounded-md border border-gold/20"/><BookOpen size={24} strokeWidth={1.3} className="mb-4 text-gold-light"/><span dir="ltr" className="latin-brand heading-font text-xl tracking-widest text-gold-light">REXOS</span><span dir="ltr" className="latin-caption mt-2 text-[7px] tracking-wider text-gold">DIGITAL PASSPORT</span></div></div><p className="passport-slogan heading-font mt-5 hidden text-xl italic text-gold-light lg:block">{tr("More visits. More rewards.","زيارات أكثر، مكافآت أكثر")}</p></section>
    <section className="auth-card mx-auto w-full max-w-[440px]"><div className="mb-7"><h2 className="heading-font text-[32px] leading-tight text-gold-light">{tr("Begin Your Journey","ابدأ رحلتك")}</h2><p className="auth-subtitle mt-2 text-sm text-muted">{tr("Your rewards journey starts here.","رحلتك نحو المكافآت تبدأ هنا.")}</p></div><form className="flex flex-col gap-5" onSubmit={submit} aria-busy={loading}>
      <div><label htmlFor="name" className="customer-login-label">{tr("Full name","الاسم الكامل")}</label><div className="luxury-input flex items-center gap-3 px-4"><UserRound size={18} className="shrink-0 text-gold"/><input id="name" autoComplete="name" placeholder={tr("Enter your full name","أدخل اسمك الكامل")} minLength={2} maxLength={100} required disabled={loading} value={name} onChange={e=>setName(e.target.value)}/></div></div>
      <div><label htmlFor="phone" className="customer-login-label">{tr("Phone Number","رقم الهاتف")}</label><div dir="ltr" className="luxury-input flex items-center gap-3 px-4"><Phone size={18} className="shrink-0 text-gold"/><select aria-label={tr("Country code","مفتاح الهاتف")} className="phone-code-select" value={countryCode} disabled={loading} onChange={e=>setCountryCode(e.target.value)}><option value="+970">+970</option><option value="+972">+972</option></select><span className="login-phone-divider"/><input id="phone" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="59 XXX XXXX" maxLength={10} required disabled={loading} value={phone} onChange={e=>{setPhone(e.target.value.replace(/\D/g,""));setNotice("");}}/></div></div>
      <div><label htmlFor="password" className="customer-login-label">{tr("Password","كلمة المرور")}</label><div dir="ltr" className="luxury-input flex items-center gap-3 px-4"><LockKeyhole size={18} className="shrink-0 text-gold"/><input id="password" type={visible?"text":"password"} autoComplete="new-password" required maxLength={72} disabled={loading} value={password} onChange={e=>{setPassword(e.target.value);setNotice("");}}/><button type="button" aria-label={visible?tr("Hide password","إخفاء كلمة المرور"):tr("Show password","إظهار كلمة المرور")} onClick={()=>setVisible(!visible)} className="shrink-0 text-gold">{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></div>
      <div><label htmlFor="confirm" className="customer-login-label">{tr("Confirm Password","تأكيد كلمة المرور")}</label><div dir="ltr" className="luxury-input flex items-center gap-3 px-4"><LockKeyhole size={18} className="shrink-0 text-gold"/><input id="confirm" type={visible?"text":"password"} autoComplete="new-password" required maxLength={72} disabled={loading} value={confirm} onChange={e=>setConfirm(e.target.value)}/></div></div>
      {notice&&<div role="alert" className="customer-login-error"><AlertCircle size={16}/>{notice}</div>}
      <button type="submit" disabled={loading} className="gold-button flex w-full items-center justify-center gap-2 disabled:opacity-60">{loading?<LoaderCircle size={18} className="animate-spin"/>:null}{loading?tr("Please wait…","جارٍ التنفيذ…"):tr("Create Account","إنشاء حساب")}{!loading&&<Arrow size={17}/>}</button>
    </form><div className="my-5 flex items-center gap-3"><div className="h-px flex-1 bg-border"/><span className="text-xs text-muted">{tr("or","أو")}</span><div className="h-px flex-1 bg-border"/></div><Link href="/login" className="outline-button flex w-full items-center justify-center gap-2"><LogIn size={17}/>{tr("Login to Your Account","تسجيل الدخول")}</Link></section></div>
    <section className="loyalty-benefits grid grid-cols-1 gap-5 border-y border-border/50 py-6 sm:grid-cols-3">{[{Icon:Stamp,title:tr("Collect Stamps","اجمع الأختام"),description:tr("10 stamps to unlock a reward","10 أختام للحصول على مكافأة")},{Icon:Receipt,title:tr("Stamp Eligibility","شروط الحصول على ختم"),description:tr("100 ₪ minimum bill","فاتورة بقيمة 100 شيقل فأكثر")},{Icon:Gift,title:tr("Unlock Rewards","احصل على المكافآت"),description:tr("Exclusive loyalty benefits","مزايا حصرية لعملائنا الأوفياء")}].map(({Icon,title,description})=><div key={title} className="loyalty-benefit flex items-center justify-center gap-3"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-gold/5"><Icon size={20} className="text-gold-light"/></div><div><p className="benefit-title text-[13px] font-medium text-foreground">{title}</p><p className="benefit-description mt-1 text-[11px] text-muted">{description}</p></div></div>)}</section><footer className="flex flex-wrap items-center justify-between gap-3 py-5 text-[11px] text-muted"><p>© {year??""} Rexos Restaurant &amp; Cafe</p><Link href="/staff/login" className="text-gold-dark hover:text-gold-light">{tr("Staff Portal","بوابة الموظفين")}</Link></footer></div></main>;
}
