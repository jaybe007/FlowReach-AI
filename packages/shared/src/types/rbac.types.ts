export interface IPermission {
  id: string;
  code: string;
  category: string;
  description: string;
}

export interface IRole {
  id: string;
  organisationId?: string | null;
  name: string;
  code: string;
  description?: string | null;
  isSystemRole: boolean;
  permissions: IPermission[];
  userCount?: number;
}

export interface ICreateRoleRequest {
  name: string;
  code: string;
  description?: string;
  permissionCodes: string[];
}

export interface IUpdateRoleRequest {
  name?: string;
  description?: string;
  permissionCodes?: string[];
}

export interface IAssignRoleRequest {
  userId: string;
  roleId: string;
}
