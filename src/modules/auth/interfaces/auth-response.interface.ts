import { UserRole } from '../../users/entities/user.entity';
import { StoreStaffRole } from '../../merchant-stores/entities/store-staff.entity';

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUserContext;
}

export type AuthClientResponse = Omit<AuthResponse, 'refreshToken'>;

export interface AuthUserContext {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phoneNumber: string | null;
  permissions: string[];
  storeStaffRoles: Array<{
    storeId: string;
    role: StoreStaffRole;
  }>;
}
