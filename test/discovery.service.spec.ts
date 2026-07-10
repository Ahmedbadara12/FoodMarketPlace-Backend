import { Repository } from 'typeorm';
import { DiscoveryService } from '../src/modules/discovery/discovery.service';
import { SurpriseBagCategory } from '../src/modules/surprise-bags/entities/surprise-bag.entity';
import { SurpriseBag } from '../src/modules/surprise-bags/entities/surprise-bag.entity';

describe('DiscoveryService', () => {
  let queryBuilder: {
    innerJoin: jest.Mock;
    addSelect: jest.Mock;
    where: jest.Mock;
    andWhere: jest.Mock;
    orderBy: jest.Mock;
    limit: jest.Mock;
    getRawAndEntities: jest.Mock;
  };
  let repository: { createQueryBuilder: jest.Mock };
  let service: DiscoveryService;

  beforeEach(() => {
    queryBuilder = {
      innerJoin: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      getRawAndEntities: jest.fn().mockResolvedValue({
        entities: [
          {
            id: 'bag-1',
            title: 'Bakery rescue box',
            store: {
              id: 'store-1',
              storeName: 'Zamalek Bakery',
              latitude: 30.0444,
              longitude: 31.2357,
              isVerified: true,
            },
          },
        ],
        raw: [{ distance_km: '1.25' }],
      }),
    };
    repository = {
      createQueryBuilder: jest.fn().mockReturnValue(queryBuilder),
    };
    service = new DiscoveryService(repository as unknown as Repository<SurpriseBag>);
  });

  it('finds active bags near an Egypt location and returns distance in kilometers', async () => {
    await expect(
      service.findNearbyBags({
        lat: 30.0444,
        lng: 31.2357,
        radiusKm: 5,
        category: SurpriseBagCategory.BAKERY,
        maxPrice: '100.00',
      }),
    ).resolves.toEqual([
      {
        bag: expect.objectContaining({ id: 'bag-1' }),
        distanceKm: 1.25,
      },
    ]);

    expect(repository.createQueryBuilder).toHaveBeenCalledWith('bag');
    expect(queryBuilder.innerJoin).toHaveBeenCalledWith('bag.store', 'store');
    expect(queryBuilder.andWhere).toHaveBeenCalledWith('store.isVerified = :isVerified', {
      isVerified: true,
    });
    expect(queryBuilder.andWhere).toHaveBeenCalledWith('bag.category = :category', {
      category: SurpriseBagCategory.BAKERY,
    });
    expect(queryBuilder.andWhere).toHaveBeenCalledWith('bag.discountedPrice <= :maxPrice', {
      maxPrice: '100.00',
    });
    expect(queryBuilder.orderBy).toHaveBeenCalledWith('distance_km', 'ASC');
  });
});
