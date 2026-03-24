import { PermissionManager } from './PermissionManager';
import { CacheManager } from '../cache/CacheManager';
/**
 * 带缓存的权限管理器
 * 集成CacheStrategy以提高权限查询性能
 */
export declare class PermissionManagerWithCache {
    private permissionManager;
    private cacheStrategy;
    private logger;
    private permissionCacheTTL;
    constructor(permissionManager: PermissionManager, cacheManager: CacheManager);
    /**
     * 检查权限（带缓存）
     */
    checkPermission(userId: string, permission: string): Promise<boolean>;
    /**
     * 获取用户权限（带缓存）
     */
    getUserPermissions(userId: string): Promise<string[]>;
    /**
     * 获取用户角色（带缓存）
     */
    getUserRoles(userId: string): Promise<string[]>;
    /**
     * 分配角色（带缓存失效）
     */
    assignRole(userId: string, roleId: string, assignedBy?: string): Promise<void>;
    /**
     * 撤销角色（带缓存失效）
     */
    revokeRole(userId: string, roleId: string): Promise<void>;
    /**
     * 提升权限（带缓存失效）
     */
    elevatePermission(userId: string, permission: string, duration: number, elevatedBy: string): Promise<void>;
    /**
     * 失效用户相关的所有缓存
     */
    private invalidateUserCache;
    /**
     * 预热权限缓存
     */
    warmupPermissionCache(userIds: string[]): Promise<void>;
    /**
     * 获取缓存统计
     */
    getStatistics(): {
        cacheStats: {
            pattern: import("../cache/CacheStrategy").CachePattern;
            ttl: number | undefined;
            keyPrefix: string | undefined;
            cacheStats: import("../cache/CacheManager").CacheStatistics;
        };
    };
    /**
     * 关闭管理器
     */
    close(): Promise<void>;
}
//# sourceMappingURL=PermissionManagerWithCache.d.ts.map