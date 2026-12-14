
export type PassportStatus =
  | "collecting"
  | "available"
  | "revealed"
  | "redeemed";

export type PassportReward = {
  id: string;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
};

export type PassportActivity =
  | {
      id: string;
      type: "stamp";
      date: string;
      amount: number;
    }
  | {
      id: string;
      type: "reward";
      date: string;
      rewardNameEn: string;
      rewardNameAr: string;
    };

export type PassportData = {
  id: string;
  fullName: string;
  phone: string;
  memberCode: string;
  joinedAt: string;
  minimumBill: number;

  cycleId: string;
  cycleNumber: number;

  requiredStamps: number;
  stamps: number;
  visits: number;
  rewardsRedeemed: number;

  status: PassportStatus;

  selectedReward: PassportReward | null;

  activities: PassportActivity[];
};
