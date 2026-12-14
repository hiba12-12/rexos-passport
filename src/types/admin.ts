
export type AdminDailyStats = {
  date: string;
  visits: number;
  revenue: number;
};

export type AdminActivity =
  | {
      id: string;
      type: "stamp";
      date: string;
      customerName: string;
      cashierName: string;
      invoice: string;
      amount: number;
    }
  | {
      id: string;
      type: "reward";
      date: string;
      customerName: string;
      cashierName: string;
      rewardNameEn: string;
      rewardNameAr: string;
    };

export type AdminDashboardData = {
  totalCustomers: number;
  activeCustomers: number;

  totalStamps: number;
  todayStamps: number;

  totalVisits: number;
  eligibleRevenue: number;

  unlockedRewards: number;
  redeemedRewards: number;

  dailyStats: AdminDailyStats[];
  recentActivity: AdminActivity[];
};
