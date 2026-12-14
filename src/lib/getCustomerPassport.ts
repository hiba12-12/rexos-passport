
import { createClient } from "@/lib/supabase/server";

import type {
  PassportData,
} from "@/types/passport";

export async function getCustomerPassport(): Promise<PassportData> {

  const supabase = await createClient();

  const [passportResult, settingsResult] =
    await Promise.all([

      supabase.rpc("get_customer_passport"),

      supabase.rpc("customer_get_minimum_bill"),

    ]);

  if (
    passportResult.error ||
    !passportResult.data ||
    settingsResult.error ||
    settingsResult.data === null
  ) {

    console.error(
      "Passport loading failed:",
      passportResult.error?.message,
      settingsResult.error?.message
    );

    throw new Error(
      "Unable to load customer passport"
    );

  }

  return {
    ...passportResult.data,

    minimumBill: Number(
      settingsResult.data
    ),

  } as PassportData;

}
