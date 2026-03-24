/**
 * 权限管理数据模型
 * Permission Management Data Models
 */
export interface RoleDefinition {
    id: string;
    name: string;
    description: string;
    permissions: string[];
    inherits?: string[];
}
export interface PermissionCheck {
    userId: string;
    permission: string;
    granted: boolean;
    timestamp: Date;
    reason?: string;
}
export interface UserRole {
    userId: string;
    roleId: string;
    assignedAt: Date;
    assignedBy: string;
}
export interface PermissionElevation {
    elevationId: string;
    userId: string;
    permission: string;
    grantedAt: Date;
    expiresAt: Date;
    grantedBy: string;
}
export interface PermissionDelegation {
    delegationId: string;
    fromUserId: string;
    toUserId: string;
    permission: string;
    grantedAt: Date;
    expiresAt: Date;
}
export interface PermissionAuditLog {
    auditId: number;
    userId: string;
    permission: string;
    action: 'check' | 'grant' | 'revoke' | 'elevate' | 'delegate';
    granted: boolean;
    timestamp: Date;
    details?: string;
}
export interface RoleRecord {
    role_id: string;
    name: string;
    description: string;
    permissions: string;
    inherits: string;
    created_at: string;
}
export interface UserRoleRecord {
    user_id: string;
    role_id: string;
    assigned_at: string;
    assigned_by: string;
}
export interface PermissionElevationRecord {
    elevation_id: string;
    user_id: string;
    permission: string;
    granted_at: string;
    expires_at: string;
    granted_by: string;
}
export interface PermissionAuditRecord {
    audit_id: number;
    user_id: string;
    permission: string;
    action: string;
    granted: number;
    timestamp: string;
    details: string;
}
export declare const PREDEFINED_ROLES: Record<string, RoleDefinition>;
//# sourceMappingURL=permissions.d.ts.map