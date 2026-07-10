import { UserRole } from '../../users/entities/user.entity';

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    phoneNumber: string | null;
  };
}

export type AuthClientResponse = Omit<AuthResponse, 'refreshToken'>;
