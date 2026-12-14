
export type Reward = {
  id: string;
  nameEn: string;
  nameAr: string;
  descriptionEn: string;
  descriptionAr: string;
  enabled: boolean;
};

export type RewardAssignment = {
  customerId: string;
  rewardIds: string[];
};

export type MysteryRewardStatus =
  | "locked"
  | "available"
  | "revealed"
  | "redeemed";

export type MysteryRewardSession = {
  id: string;
  customerId: string;
  cardIds: string[];
  selectedCardId: string | null;
  selectedRewardId: string | null;
  status: MysteryRewardStatus;
};

export type RewardCustomer = {
  id: string;
  name: string;
  nameAr: string;
  phone: string;
  stamps: number;
  visits: number;
};
