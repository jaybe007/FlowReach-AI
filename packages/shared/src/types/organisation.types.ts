export type OrganisationStatus = 'active' | 'suspended' | 'delinquent' | 'pending_verification';

export interface IOrganisation {
  id: string;
  name: string;
  slug: string;
  countryCode: string;
  currency: string;
  status: OrganisationStatus;
  settings?: Record<string, any>;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface ICreateOrganisationRequest {
  name: string;
  slug?: string;
  countryCode?: string;
  currency?: string;
}

export interface IUpdateOrganisationRequest {
  name?: string;
  countryCode?: string;
  currency?: string;
  settings?: Record<string, any>;
}

export interface IOrganisationMember {
  id: string;
  organisationId: string;
  userId: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    avatarUrl?: string | null;
  };
  roles: {
    id: string;
    name: string;
    code: string;
  }[];
  status: 'active' | 'invited' | 'suspended';
  joinedAt: Date | string;
}

export interface IInviteMemberRequest {
  email: string;
  roleId: string;
}

export interface IAcceptInvitationRequest {
  token: string;
  password?: string; // If user does not exist yet
  firstName?: string;
  lastName?: string;
}

export interface IOrganisationInvitation {
  id: string;
  organisationId: string;
  email: string;
  roleId: string;
  roleName: string;
  invitedBy: {
    id: string;
    name: string;
  };
  status: 'pending' | 'accepted' | 'expired' | 'canceled';
  expiresAt: Date | string;
  createdAt: Date | string;
}
