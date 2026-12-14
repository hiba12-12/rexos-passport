
"use client";

import { useLanguage } from "@/hooks/useLanguage";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Image from "next/image";
import Link from "next/link";

import {
  Globe,
  ArrowLeft,
  ArrowRight,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ShieldCheck,
  Lock,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";

const translations = {
  en: {
    language: "العربية",
    back: "Back to Home",
    portal: "Staff Portal",
    title: "Staff Login",
    subtitle: "Sign in to access your dashboard.",
    email: "Email address",
    emailPlaceholder: "Enter your email address",
    password: "Password",
    passwordPlaceholder: "Enter your password",
    login: "Sign In",
    showPassword: "Show password",
    hidePassword: "Hide password",
    authorized: "Authorized personnel only",
    signingIn: "Signing in...",

invalidCredentials:
  "Incorrect email address or password.",

accessDenied:
  "You are not authorized to access the staff portal.",

accountInactive:
  "Your account has been deactivated. Please contact the administrator.",

loginError:
  "Unable to sign in. Please try again.",
  },

  ar: {
    language: "English",
    back: "العودة إلى الرئيسية",
    portal: "بوابة الموظفين",
    title: "تسجيل دخول الموظفين",
    subtitle: "سجّل الدخول للوصول إلى لوحة التحكم.",
    email: "البريد الإلكتروني",
    emailPlaceholder: "أدخل بريدك الإلكتروني",
    password: "كلمة المرور",
    passwordPlaceholder: "أدخل كلمة المرور",
    login: "تسجيل الدخول",
    showPassword: "إظهار كلمة المرور",
    hidePassword: "إخفاء كلمة المرور",
    authorized: "للموظفين المصرح لهم فقط",
    signingIn: "جارٍ تسجيل الدخول...",

invalidCredentials:
  "البريد الإلكتروني أو كلمة المرور غير صحيحة.",

accessDenied:
  "ليس لديك صلاحية الوصول إلى بوابة الموظفين.",

accountInactive:
  "تم تعطيل حسابك. يرجى التواصل مع الإدارة.",

loginError:
  "تعذر تسجيل الدخول. يرجى المحاولة مرة أخرى.",
  },
};

export default function StaffLoginPage() {
  const router = useRouter();
  const [language, setLanguage] = useLanguage();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);

  const isArabic = language === "ar";
  const t = translations[language];

  const BackArrow = isArabic ? ArrowRight : ArrowLeft;
  const ForwardArrow = isArabic ? ArrowLeft : ArrowRight;

  /* Restore saved language */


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


/* Staff Authentication */

async function handleLogin(
  event: FormEvent<HTMLFormElement>
) {
  event.preventDefault();

  if (loading) return;

  setNotice("");
  setLoading(true);

  try {
    const supabase = createClient();

    /* 1. Authenticate user */

    const { data, error } =
      await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: password,
      });

    if (error || !data.user) {
      setNotice(t.invalidCredentials);
      return;
    }

    /* 2. Retrieve user profile */

    const {
      data: profile,
      error: profileError,
    } = await supabase
      .from("profiles")
      .select("id, role, is_active")
      .eq("id", data.user.id)
      .single();

    /* 3. Check profile */

    if (profileError || !profile) {
      await supabase.auth.signOut();

      setNotice(t.accessDenied);
      return;
    }

    /* 4. Check account status */

    if (!profile.is_active) {
      await supabase.auth.signOut();

      setNotice(t.accountInactive);
      return;
    }

    /* 5. Redirect according to role */

    if (profile.role === "admin") {
      router.replace("/admin");
      router.refresh();
      return;
    }

    if (profile.role === "cashier") {
      router.replace("/cashier");
      router.refresh();
      return;
    }

    /* 6. Reject customer accounts */

    await supabase.auth.signOut();

    setNotice(t.accessDenied);

  } catch {
    setNotice(t.loginError);
  } finally {
    setLoading(false);
  }
}


  return (
    <main
      dir={isArabic ? "rtl" : "ltr"}
      className="rexos-background min-h-dvh"
    >
      <div className="staff-login-shell">

        {/* Header */}

        <header className="staff-login-header">

          <Link
            href="/"
            className="staff-back-link"
          >
            <BackArrow size={17} strokeWidth={1.5} />
            {t.back}
          </Link>

          <button
            type="button"
            onClick={changeLanguage}
            className="passport-language"
          >
            <Globe size={15} strokeWidth={1.5} />
            {t.language}
          </button>

        </header>

        {/* Main Content */}

        <div className="staff-login-content">

          {/* Logo */}

          <div className="staff-branding">

            <div className="staff-login-logo">
              <Image
                src="/branding/logo1.png"
                alt="Rexos Restaurant and Cafe"
                fill
                priority
                sizes="(max-width: 640px) 280px, 340px"
                className="object-contain scale-[2.4]"
              />
            </div>

            <p className="staff-portal-label">
              {t.portal}
            </p>

          </div>

          {/* Login Card */}

          <section className="auth-card staff-auth-card">

            <div className="staff-login-intro">

              <div className="staff-security-icon">
                <ShieldCheck
                  size={28}
                  strokeWidth={1.4}
                />
              </div>

              <h1 className="staff-login-title">
                {t.title}
              </h1>

              <p className="staff-login-subtitle">
                {t.subtitle}
              </p>

            </div>

            {/* Login Form */}

            <form
  className="flex flex-col gap-5"
  onSubmit={handleLogin}
  aria-busy={loading}
>

              {/* Email */}

              <div>
                <label
                  htmlFor="staffEmail"
                  className="cashier-field-label"
                >
                  {t.email}
                </label>

                <div
                  dir="ltr"
                  className="luxury-input flex items-center gap-3 px-4"
                >
                  <Mail
                    size={18}
                    strokeWidth={1.5}
                    className="shrink-0 text-gold"
                  />

                  <input
                    id="staffEmail"
                    type="email"
                    autoComplete="username"
                    placeholder={t.emailPlaceholder}
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      setNotice("");
                    }}
                    disabled={loading}
                    required
                    maxLength={254}
                  />
                </div>
              </div>

              {/* Password */}

              <div>
                <label
                  htmlFor="staffPassword"
                  className="cashier-field-label"
                >
                  {t.password}
                </label>

                <div
                  dir="ltr"
                  className="luxury-input flex items-center gap-3 px-4"
                >
                  <LockKeyhole
                    size={18}
                    strokeWidth={1.5}
                    className="shrink-0 text-gold"
                  />

                  <input
                    id="staffPassword"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder={t.passwordPlaceholder}
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setNotice("");
                    }}
                    disabled={loading}
                    required
                  />

                  <button
                    type="button"
                    aria-label={
                      showPassword
                        ? t.hidePassword
                        : t.showPassword
                    }
                    aria-pressed={showPassword}
                    onClick={() =>
                      setShowPassword((previous) => !previous)
                    }
                    className="staff-password-toggle"
                  >
                    {showPassword ? (
                      <EyeOff size={18} strokeWidth={1.5} />
                    ) : (
                      <Eye size={18} strokeWidth={1.5} />
                    )}
                  </button>

                </div>
              </div>

              {/* Login Button */}

              
<button
  type="submit"
  disabled={loading}
  className="gold-button mt-2 flex w-full items-center justify-center gap-3 disabled:cursor-not-allowed disabled:opacity-60"
>
  {loading ? (
    <>
      <LoaderCircle
        size={18}
        className="animate-spin"
      />

      {t.signingIn}
    </>
  ) : (
    <>
      {t.login}

      <ForwardArrow size={17} />
    </>
  )}
</button>


            </form>

            {/* Status Message */}

            {notice && (
  <div
    role="alert"
    className="staff-login-notice staff-login-error"
  >
    <AlertCircle
      size={17}
      className="shrink-0"
    />

    <p>{notice}</p>
  </div>
)}

            {/* Security Note */}

            <div className="staff-security-note">
              <Lock size={13} strokeWidth={1.5} />
              <span>{t.authorized}</span>
            </div>

          </section>

        </div>

        {/* Footer */}

        <footer className="staff-login-footer">
          © Rexos Restaurant & Cafe
        </footer>

      </div>
    </main>
  );
}
