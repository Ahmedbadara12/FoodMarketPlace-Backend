import { Category } from '../../categories/entities/category.entity';
import { DiscoveryResult } from '../../discovery/interfaces/discovery-result.interface';

export interface MobileHomeStoreSummary {
  id: string;
  storeName: string;
  logoUrl: string | null;
  latitude: number;
  longitude: number;
  address: string;
  pickupStart: string;
  pickupEnd: string;
  distanceKm: number;
  activeBagCount: number;
}

export interface MobileHomeResponse {
  categories: Category[];
  featuredBags: DiscoveryResult[];
  nearbyStores: MobileHomeStoreSummary[];
}
