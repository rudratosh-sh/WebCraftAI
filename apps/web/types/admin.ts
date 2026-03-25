export interface AdminUserDto {
  id: number;
  name: string;
  email: string;
  role: 'admin' | 'user';
  status: 'active' | 'suspended' | 'banned';
  emailVerifiedAt: string | null;
  planId: number | null;
  planName?: string;
  buildCredits: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminStatsDto {
  totalUsers: number;
  activeSubscriptions: number;
  mrr: number;
  buildsToday: number;
  creditsUsedToday: number;
  newUsersThisWeek: number;
  dailyRevenue: Array<{
    date: string;
    amount: number;
  }>;
  dailyBuilds: Array<{
    date: string;
    count: number;
  }>;
}
