import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DiscoverBagsQueryDto } from './dto/discover-bags-query.dto';
import { DiscoveryResult } from './interfaces/discovery-result.interface';
import { SurpriseBag, SurpriseBagStatus } from '../surprise-bags/entities/surprise-bag.entity';

const EARTH_RADIUS_KM = 6371;

@Injectable()
export class DiscoveryService {
  constructor(
    @InjectRepository(SurpriseBag)
    private readonly bagsRepository: Repository<SurpriseBag>,
  ) {}

  async findNearbyBags(query: DiscoverBagsQueryDto): Promise<DiscoveryResult[]> {
    const radiusKm = query.radiusKm ?? 5;
    const latitudeDelta = radiusKm / 111.32;
    const longitudeDelta = radiusKm / (111.32 * Math.cos(this.toRadians(query.lat)));
    const distanceExpression = this.distanceExpression();

    const queryBuilder = this.bagsRepository
      .createQueryBuilder('bag')
      .innerJoin('bag.store', 'store')
      .leftJoinAndSelect('bag.category', 'category')
      .addSelect(distanceExpression, 'distance_km')
      .where('bag.status = :status', { status: SurpriseBagStatus.ACTIVE })
      .andWhere('bag.expirationTime > NOW()')
      .andWhere('store.isVerified = :isVerified', { isVerified: true })
      .andWhere('store.latitude BETWEEN :minLat AND :maxLat', {
        minLat: query.lat - latitudeDelta,
        maxLat: query.lat + latitudeDelta,
      })
      .andWhere('store.longitude BETWEEN :minLng AND :maxLng', {
        minLng: query.lng - longitudeDelta,
        maxLng: query.lng + longitudeDelta,
      })
      .andWhere(`${distanceExpression} <= :radiusKm`, {
        lat: query.lat,
        lng: query.lng,
        radiusKm,
      });

    if (query.categoryId) {
      queryBuilder.andWhere('bag.categoryId = :categoryId', { categoryId: query.categoryId });
    }

    if (query.maxPrice) {
      queryBuilder.andWhere('bag.discountedPrice <= :maxPrice', { maxPrice: query.maxPrice });
    }

    const { entities, raw } = await queryBuilder
      .orderBy('distance_km', 'ASC')
      .limit(50)
      .getRawAndEntities();

    return entities.map((bag, index) => ({
      bag,
      distanceKm: Number(raw[index]?.distance_km ?? 0),
    }));
  }

  private distanceExpression(): string {
    return `(${EARTH_RADIUS_KM} * acos(cos(radians(:lat)) * cos(radians(store.latitude)) * cos(radians(store.longitude) - radians(:lng)) + sin(radians(:lat)) * sin(radians(store.latitude))))`;
  }

  private toRadians(value: number): number {
    return (value * Math.PI) / 180;
  }
}
