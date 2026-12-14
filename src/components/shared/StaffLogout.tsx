
"use client";

import { useState } from "react";

import {
  LogOut,
  LoaderCircle,
} from "lucide-react";

import { createClient } from "@/lib/supabase/client";

type Props = {
  language: "en" | "ar";
  className?: string;
};

export default function StaffLogout({
  language,
  className,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const isArabic = language === "ar";

  async function handleLogout() {
    if (loading) return;

    setLoading(true);
    setError(false);

    try {
      const supabase = createClient();

      const { error } =
        await supabase.auth.signOut();

      if (error) {
        throw error;
      }

      window.location.replace("/staff/login");

    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button
        type="button"
        disabled={loading}
        onClick={handleLogout}
        className={
          className ??
          "outline-button flex items-center justify-center gap-2"
        }
      >
        {loading ? (
          <LoaderCircle
            size={17}
            className="animate-spin"
          />
        ) : (
          <LogOut size={17} strokeWidth={1.5} />
        )}

        {isArabic
          ? "تسجيل الخروج"
          : "Sign Out"}
      </button>

      {error && (
        <p
          role="alert"
          className="mt-2 text-xs text-[#e3a49a]"
        >
          {isArabic
            ? "تعذر تسجيل الخروج، يرجى المحاولة مجدداً."
            : "Unable to sign out. Please try again."}
        </p>
      )}
    </div>
  );
}
