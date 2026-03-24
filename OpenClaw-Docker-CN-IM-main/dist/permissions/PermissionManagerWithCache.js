"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PermissionManagerWithCache = void 0;
const CacheStrategy_1 = require("../cache/CacheStrategy");
const Logger_1 = require("../utils/Logger");
/**
 * 带缓存的权限管理器
 * 集成CacheStrategy以提高权限查询性能
 */
class PermissionManagerWithCache {
    constructor(permissionManager, cacheManager) {
        this.permissionCacheTTL = 300; // 5分钟
        this.permissionManager = permissionManager;
        this.cacheStrategy = new CacheStrategy_1.CacheStrategy(cacheManager, {
            pattern: 'cache-aside',
            ttl: this.permissionCacheTTL,
            keyPrefix: 'permission:',
        });
        this.logger = new Logger_1.Logger('PermissionManagerWithCache');
    }
    /**
     * 检查权限（带缓存）
     */
    async checkPermission(userId, permission) {
        const cacheKey = `check:${userId}:${permission}`;
        return this.cacheStrategy.readWithCacheAside(cacheKey, async () => {
            const result = await this.permissionManager.checkPermission(userId, permission);
            this.logger.debug(`Permission check: ${userId} -> ${permission} = ${result}`);
            return result;
        });
    }
    /**
     * 获取用户权限（带缓存）
     */
    async getUserPermissions(userId) {
        const cacheKey = `permissions:${userId}`;
        return this.cacheStrategy.readWithCacheAside(cacheKey, async () => {
            const permissions = await this.permissionManager.getUserPermissions(userId);
            this.logger.debug(`Loaded permissions for ${userId}: ${permissions.length} items`);
            return permissions;
        });
    }
    /**
     * 获取用户角色（带缓存）
     */
    async getUserRoles(userId) {
        const cacheKey = `roles:${userId}`;
        return this.cacheStrategy.readWithCacheAside(cacheKey, async () => {
            const roles = await this.permissionManager.getUserRoles(userId);
            this.logger.debug(`Loaded roles for ${userId}: ${roles.length} items`);
            return roles;
        });
    }
    /**
     * 分配角色（带缓存失效）
     */
    async assignRole(userId, roleId, assignedBy) {
        await this.permissionManager.assignRole(userId, roleId, assignedBy);
        // 失效相关缓存
        await this.invalidateUserCache(userId);
        this.logger.info(`Role assigned: ${userId} <- ${roleId}, cache invalidated`);
    }
    /**
     * 撤销角色（带缓存失效）
     */
    async revokeRole(userId, roleId) {
        await this.permissionManager.revokeRole(userId, roleId);
        // 失效相关缓存
        await this.invalidateUserCache(userId);
        this.logger.info(`Role revoked: ${userId} <- ${roleId}, cache invalidated`);
    }
    /**
     * 提升权限（带缓存失效）
     */
    async elevatePermission(userId, permission, duration, elevatedBy) {
        await this.permissionManager.elevatePermission(userId, permission, duration, elevatedBy);
        // 失效相关缓存
        await this.invalidateUserCache(userId);
        this.logger.info(`Permission elevated: ${userId} -> ${permission}, cache invalidated`);
    }
    /**
     * 失效用户相关的所有缓存
     */
    async invalidateUserCache(userId) {
        await this.cacheStrategy.invalidate(`permissions:${userId}`);
        await this.cacheStrategy.invalidate(`roles:${userId}`);
        // 失效所有权限检查缓存（需要遍历）
        this.logger.debug(`User cache invalidated: ${userId}`);
    }
    /**
     * 预热权限缓存
     */
    async warmupPermissionCache(userIds) {
        this.logger.info(`Warming up permission cache for ${userIds.length} users`);
        await this.cacheStrategy.warmup(userIds, async (userId) => {
            return this.permissionManager.getUserPermissions(userId);
        });
        this.logger.info('Permission cache warmup completed');
    }
    /**
     * 获取缓存统计
     */
    getStatistics() {
        return {
            cacheStats: this.cacheStrategy.getStatistics(),
        };
    }
    /**
     * 关闭管理器
     */
    async close() {
        await this.permissionManager.close();
    }
}
exports.PermissionManagerWithCache = PermissionManagerWithCache;
//# sourceMappingURL=PermissionManagerWithCache.js.map