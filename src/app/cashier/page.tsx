
import { Suspense } from "react";

import { requireRole } from "@/lib/auth/permissions";

import CashierDashboard from "./CashierDashboard";

async function ProtectedCashier() {
  await requireRole(["cashier"]);

  return <CashierDashboard />;
}

export default function CashierPage() {
  return (
    <Suspense
      fallback={
        <main className="rexos-background flex min-h-dvh items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-gold-dark border-t-transparent" />
        </main>
      }
    >
      <ProtectedCashier />
    </Suspense>
  );
}
