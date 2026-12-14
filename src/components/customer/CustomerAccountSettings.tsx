"use client";

import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { Pencil, Trash2, LoaderCircle, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Props = {
  language: "en" | "ar";
  fullName: string;
  phone: string;
  onNameSaved: () => void;
  onBusyChange: (busy: boolean) => void;
};

type Mode = "profile" | "edit" | "confirm";
type Notice = "invalidName" | "saved" | "saveError" | "rateLimit" | "invalidPassword" | "accessDenied" | "deleteError";

const messages = {
  en: {
    edit: "Edit Full Name", name: "Full Name", save: "Save Changes", cancel: "Cancel",
    remove: "Delete Account", confirmTitle: "Delete your account?",
    warning: "This action is permanent. Your name, phone number and login will be removed. You will lose your current stamps and unclaimed rewards. Historical invoice and redemption records will be retained without your name or phone number.",
    agree: "I understand that this action cannot be undone.", password: "Current password", finalDelete: "Delete Account", working: "Please wait…",
    invalidName: "Please enter a valid full name (2–100 characters).", saved: "Your name was updated.", saveError: "Unable to update your name. Please try again.",
    rateLimit: "Too many requests. Please wait before trying again.",
    invalidPassword: "Incorrect password.", accessDenied: "Your session is no longer valid. Please sign in again.",
    deleteError: "Unable to complete account deletion. If your account still exists, try again.",
  },
  ar: {
    edit: "تعديل الاسم الكامل", name: "الاسم الكامل", save: "حفظ التغييرات", cancel: "إلغاء",
    remove: "حذف الحساب", confirmTitle: "هل تريد حذف حسابك؟",
    warning: "هذا الإجراء نهائي. سيتم حذف اسمك ورقم هاتفك وحساب الدخول، وستفقد أختامك الحالية ومكافآتك غير المستلمة. ستبقى سجلات الفواتير والمكافآت المستلمة السابقة دون اسمك أو رقم هاتفك.",
    agree: "أفهم أن هذا الإجراء نهائي ولا يمكن التراجع عنه.", password: "كلمة المرور الحالية", finalDelete: "حذف الحساب", working: "جارٍ التنفيذ…",
    invalidName: "يرجى إدخال اسم كامل صحيح (من حرفين إلى 100 حرف).", saved: "تم تحديث اسمك بنجاح.", saveError: "تعذر تعديل الاسم، يرجى المحاولة مجدداً.",
    rateLimit: "طلبات كثيرة، يرجى الانتظار قبل المحاولة مجدداً.",
    invalidPassword: "كلمة المرور غير صحيحة.", accessDenied: "انتهت صلاحية جلستك، يرجى تسجيل الدخول مجدداً.",
    deleteError: "تعذر إتمام حذف الحساب. إذا كان حسابك ما زال موجوداً، حاول مجدداً.",
  },
} as const;

export default function CustomerAccountSettings({ language, fullName, phone, onNameSaved, onBusyChange }: Props) {
  const t = messages[language];
  const [mode, setMode] = useState<Mode>("profile");
  const [draft, setDraft] = useState(fullName);
  const [confirmed, setConfirmed] = useState(false);
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  function begin() {
    if (inFlight.current) return false;
    inFlight.current = true;
    setBusy(true);
    onBusyChange(true);
    setNotice(null);
    return true;
  }

  function finish() {
    inFlight.current = false;
    setBusy(false);
    onBusyChange(false);
  }

  function cancel() {
    if (inFlight.current) return;
    setMode("profile");
    setNotice(null);
    setPassword("");
    setConfirmed(false);
  }

  async function saveName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = draft.trim();
    if (name.length < 2 || name.length > 100 || !/\p{L}/u.test(name)) {
      setNotice("invalidName");
      return;
    }
    if (!begin()) return;
    try {
      const { data, error } = await createClient().rpc("customer_update_full_name", { p_full_name: name });
      if (error || typeof data !== "string") throw error ?? new Error("No updated name");
      setDraft(data);
      setMode("profile");
      setNotice("saved");
      onNameSaved();
    } catch {
      setNotice("saveError");
    } finally { finish(); }
  }

  async function deleteAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!confirmed || !password) { setNotice("invalidPassword"); return; }
    if (!begin()) return;
    try {
      const response = await fetch("/api/account/delete", {
        method: "POST", credentials: "same-origin", cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.ok !== true) {
        setNotice(result?.code === "INVALID_PASSWORD" ? "invalidPassword" : result?.code === "RATE_LIMIT" ? "rateLimit" : result?.code === "ACCESS_DENIED" ? "accessDenied" : "deleteError");
        setPassword("");
        return;
      }
      // Server-side deletion already committed; never keep the old passport visible.
      try { await createClient().auth.signOut({ scope: "local" }); }
      finally { window.location.replace("/"); }
    } catch { setNotice("deleteError"); }
    finally { finish(); }
  }

  const noticeElement = notice && (
    <div role={notice === "saved" ? "status" : "alert"} className={`mt-3 flex items-start gap-2 text-sm ${notice === "saved" ? "text-gold-light" : "text-[#e3a49a]"}`}>
      {notice !== "saved" && <AlertCircle size={16} className="mt-0.5 shrink-0" />}
      <span>{t[notice]}</span>
    </div>
  );

  return (
    <div className="mt-5 space-y-3 border-t border-border pt-5" aria-busy={busy}>
      {mode === "profile" && <>
        <button type="button" className="outline-button flex w-full items-center justify-center gap-2" onClick={() => { setDraft(fullName); setNotice(null); setMode("edit"); }}>
          <Pencil size={17} />{t.edit}
        </button>
        <button type="button" className="flex w-full items-center justify-center gap-2 rounded-lg px-3 py-3 text-sm text-[#e3a49a] hover:bg-red-950/20" onClick={() => { setConfirmed(false); setNotice(null); setMode("confirm"); }}>
          <Trash2 size={17} />{t.remove}
        </button>
        {noticeElement}
      </>}
      {mode === "edit" && <form className="space-y-3" onSubmit={saveName}>
        <h3 className="text-lg text-gold-light">{t.edit}</h3>
        <label htmlFor="accountFullName" className="customer-login-label">{t.name}</label>
        <div className="luxury-input flex items-center px-4">
          <input id="accountFullName" type="text" autoComplete="name" minLength={2} maxLength={100} required value={draft} disabled={busy} onChange={event => { setDraft(event.target.value); setNotice(null); }} />
        </div>
        {noticeElement}
        <button type="submit" disabled={busy || draft.trim() === fullName} className="gold-button flex w-full items-center justify-center gap-2 disabled:opacity-50">
          {busy && <LoaderCircle size={17} className="animate-spin" />}{busy ? t.working : t.save}
        </button>
        <button type="button" disabled={busy} onClick={cancel} className="outline-button w-full disabled:opacity-50">{t.cancel}</button>
      </form>}
      {mode === "confirm" && <form className="space-y-4" onSubmit={deleteAccount}>
        <h3 className="text-lg text-[#e3a49a]">{t.confirmTitle}</h3>
        <p className="text-sm leading-6 text-muted">{t.warning}</p>
        <p dir="ltr" className="text-sm text-gold-light">{phone}</p>
        <label className="flex items-start gap-2 text-sm text-foreground">
          <input type="checkbox" checked={confirmed} disabled={busy} onChange={e => setConfirmed(e.target.checked)} className="mt-1 accent-[#b79455]" />
          <span>{t.agree}</span>
        </label>
        <label htmlFor="deletePassword" className="customer-login-label">{t.password}</label>
        <div className="luxury-input flex items-center px-4"><input id="deletePassword" type="password" autoComplete="current-password" required maxLength={72} value={password} disabled={busy} onChange={e => { setPassword(e.target.value); setNotice(null); }} /></div>
        {noticeElement}
        <button type="submit" disabled={busy || !confirmed || !password} className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-900 px-4 py-3 text-sm font-medium text-white disabled:opacity-50">{busy ? <LoaderCircle size={17} className="animate-spin" /> : <Trash2 size={17} />}{busy ? t.working : t.finalDelete}</button>
        <button type="button" disabled={busy} onClick={cancel} className="outline-button w-full">{t.cancel}</button>
      </form>}
    </div>
  );
}
