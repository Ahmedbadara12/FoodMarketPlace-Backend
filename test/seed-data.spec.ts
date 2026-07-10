import { egyptSeedData } from '../src/database/seeds/egypt-seed-data';
import { UserRole } from '../src/modules/users/entities/user.entity';

describe('egyptSeedData', () => {
  it('includes admin, merchant, and consumer accounts for frontend development', () => {
    expect(egyptSeedData.users.map((user) => user.role)).toEqual(
      expect.arrayContaining([UserRole.ADMIN, UserRole.MERCHANT, UserRole.CONSUMER]),
    );
  });

  it('includes verified Cairo and Giza stores with sample surprise bags', () => {
    expect(egyptSeedData.stores).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ city: 'Cairo', isVerified: true }),
        expect.objectContaining({ city: 'Giza', isVerified: true }),
      ]),
    );
    expect(egyptSeedData.surpriseBags.length).toBeGreaterThanOrEqual(3);
  });
});
