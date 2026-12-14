
"use client";

import { useLanguage } from "@/hooks/useLanguage";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldAlert, ArrowRight } from "lucide-react";

export default function UnauthorizedPage() {
  const [language, setLanguage] = useLanguage();

  useEffect(() => {
  document.documentElement.lang = language;

  document.documentElement.dir =
    language === "ar" ? "rtl" : "ltr";
}, [language]);

  const isArabic = language === "ar";

  return (
    <main
      dir={isArabic ? "rtl" : "ltr"}
      className="rexos-background flex min-h-dvh items-center justify-center p-6"
    >
      <section className="auth-card w-full max-w-md text-center">

        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-gold-dark bg-gold/5">

          <ShieldAlert
            size={38}
            strokeWidth={1.3}
            className="text-gold-light"
          />

        </div>

        <h1 className="heading-font text-3xl text-gold-light">
          {isArabic
            ? "غير مصرح بالوصول"
            : "Access Denied"}
        </h1>

        <p className="mt-4 text-sm leading-7 text-muted">

          {isArabic
            ? "ليس لديك الصلاحيات المطلوبة للوصول إلى هذه الصفحة."
            : "You do not have permission to access this page."}

        </p>

        <Link
          href="/staff/login"
          className="gold-button mt-7 flex w-full items-center justify-center gap-2"
        >
          {isArabic
            ? "العودة لتسجيل الدخول"
            : "Back to Sign In"}

          <ArrowRight size={17} />
        </Link>

      </section>
    </main>
  );
}
