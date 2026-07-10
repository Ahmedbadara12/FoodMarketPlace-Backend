export interface AdminDashboardSummary {
  users: {
    total: number;
  };
  stores: {
    total: number;
    pendingVerification: number;
  };
  surpriseBags: {
    total: number;
    active: number;
  };
  orders: {
    total: number;
    paid: number;
    grossRevenue: string;
  };
}
