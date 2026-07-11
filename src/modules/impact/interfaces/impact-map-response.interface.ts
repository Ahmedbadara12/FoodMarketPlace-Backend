export interface ImpactMapPoint {
  storeId: string;
  storeName: string;
  city: string;
  neighborhood: string;
  latitude: number;
  longitude: number;
  rescuedOrders: number;
  rescuedBags: number;
  estimatedMealsSaved: number;
  estimatedKgWasteAvoided: number;
  savingsEgp: string;
}

export interface CommunityImpactSummary {
  totalRescuedOrders: number;
  totalRescuedBags: number;
  estimatedMealsSaved: number;
  estimatedKgWasteAvoided: number;
  totalSavingsEgp: string;
  totalGrossRescueValueEgp: string;
}
