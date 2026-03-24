/**
 * 权限管理器
 * Permission Manager
 *
 * 实现基于角色的访问控制（RBAC）
 *
 * 增强功能：
 * - 使用 DatabaseManager 进行数据持久化
 * - 支持事务操作
 * - 内存缓存以提高性能
 * - 完整的错误处理
 */
import { RoleDefinition } from '../types/permissions';
import { PermissionManagerConfig } from '../types/advanced-features';
export declare class PermissionManager {
    private db;
    private config;
    private dbPath;
    private initialized;
    private rolePermissionsCache;
    private userRolesCache;
    private cacheTimeout;
    constructor(config: PermissionManagerConfig, dbPath?: string);
    /**
     * 初始化权限管理器
     */
    initialize(): Promise<void>;
    /**
     * 初始化数据库
     */
    private initializeDatabase;
    /**
     * 创建角色
     */
    createRole(role: RoleDefinition): Promise<void>;
    /**
     * 删除角色
     */
    deleteRole(roleId: string): Promise<void>;
    /**
     * 分配角色给用户
     */
    assignRole(userId: string, roleId: string, assignedBy?: string): Promise<void>;
    /**
     * 撤销用户的角色
     */
    revokeRole(userId: string, roleId: string): Promise<void>;
    /**
     * 检查用户权限
     */
    checkPermission(userId: string, permission: string): Promise<boolean>;
    /**
     * 获取用户的所有权限
     */
    getUserPermissions(userId: string): Promise<string[]>;
    /**
     * 获取用户的角色列表
     */
    private loadUserRolesFromDb;
    /**
     * 获取角色的权限列表（包括继承的权限）
     */
    private getRolePermissions;
    /**
     * 匹配权限
     */
    private matchPermission;
    /**
     * 检查临时权限提升
     */
    private checkElevation;
    /**
     * 临时提升权限
     */
    elevatePermission(userId: string, permission: string, duration: number, grantedBy?: string): Promise<void>;
    /**
     * 委托权限
     */
    delegatePermission(fromUserId: string, toUserId: string, permission: string, duration: number): Promise<void>;
    /**
     * 记录权限检查审计日志
     */
    logPermissionCheck(userId: string, permission: string, granted: boolean, details?: string): Promise<void>;
    /**
     * 获取用户的角色列表（公开方法）
     */
    getUserRoles(userId: string): Promise<string[]>;
    /**
     * 获取所有角色定义
     */
    getAllRoles(): Promise<RoleDefinition[]>;
    /**
     * 创建角色（用于 Admin Web API）- 接受简化的角色数据
     */
    createRoleFromData(roleData: {
        roleId: string;
        roleName: string;
        permissions: string[];
        description?: string;
    }): Promise<void>;
    /**
     * 记录审计日志（用于 ConfigCommands）
     */
    logAudit(eventType: string, userId: string, details: Record<string, any>): Promise<void>;
    /**
     * 关闭数据库连接
     */
    close(): Promise<void>;
    /**
     * 确保已初始化
     */
    private ensureInitialized;
}
//# sourceMappingURL=PermissionManager.d.ts.map