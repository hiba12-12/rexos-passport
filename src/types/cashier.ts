
import type {
  PassportStatus,
  PassportReward,
} from "@/types/passport";

export type CashierCustomer = {
  id: string;

  fullName: string;

  phone: string;

  memberCode: string;

  cycleId: string;

  cycleNumber: number;

  requiredStamps: number;

  stamps: number;

  visits: number;

  rewardsRedeemed: number;

  status: PassportStatus;

  minimumBill: number;

  programActive: boolean;

  selectedReward: PassportReward | null;
};
