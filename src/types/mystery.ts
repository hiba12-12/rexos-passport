import type { PassportReward } from "@/types/passport";

export type MysteryCard = { id: string; position: number };
export type MysterySession = {
  status: "locked" | "available" | "revealed";
  cycleId: string;
  sessionId: string | null;
  cards: MysteryCard[];
  selectedCardId: string | null;
  selectedReward: PassportReward | null;
};
