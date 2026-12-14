
import { Suspense } from "react";

import { requireRole } from "@/lib/auth/permissions";
import { getCustomerPassport } from "@/lib/getCustomerPassport";

import CustomerPassport from "./CustomerPassport";

async function ProtectedPassport() {
  await requireRole(["customer"]);

  const passport = await getCustomerPassport();

  return (
    <CustomerPassport passport={passport} />
  );
}

export default function PassportPage() {
  return (
    <Suspense
      fallback={
        <main className="rexos-background flex min-h-dvh items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-gold-dark border-t-transparent" />
        </main>
      }
    >
      <ProtectedPassport />
    </Suspense>
  );
}
