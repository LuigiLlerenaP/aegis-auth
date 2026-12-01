export type UserSessionProfile = {
  readonly id: string;
  readonly email: string;
  readonly fullName: string;
  readonly roles: readonly string[];
};

export type AuthSession = {
  readonly accessToken: string;
  readonly expiresAtEpochMs: number;
  readonly user: UserSessionProfile;
};
