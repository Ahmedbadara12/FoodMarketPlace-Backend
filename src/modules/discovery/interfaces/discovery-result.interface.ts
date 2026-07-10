import { SurpriseBag } from '../../surprise-bags/entities/surprise-bag.entity';

export interface DiscoveryResult {
  bag: SurpriseBag;
  distanceKm: number;
}
