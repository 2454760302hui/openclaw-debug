"use strict";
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
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.PermissionManager = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const uuid_1 = require("uuid");
const DatabaseManager_1 = require("../database/DatabaseManager");
const permissions_1 = require("../types/permissions");
class PermissionManager {
    constructor(config, dbPath = '/home/node/.openclaw/permissions.db') {
        this.initialized = false;
        // 内存缓存
        this.rolePermissionsCache = new Map();
        this.userRolesCache = new Map();
        this.cacheTimeout = 5 * 60 * 1000; // 5 分钟
        this.config = config;
        this.dbPath = dbPath;
        this.db = new DatabaseManager_1.DatabaseManager();
    }
    /**
     * 初始化权限管理器
     */
    async initialize() {
        if (!this.config.enabled) {
            console.log('[PermissionManager] Permission manager is disabled');
            return;
        }
        if (this.initialized) {
            console.log('[PermissionManager] Already initialized');
            return;
        }
        // 初始化数据库连接
        await this.db.initialize(this.dbPath);
        // 初始化数据库 Schema
        await this.initializeDatabase();
        this.initialized = true;
        console.log('[PermissionManager] Permission manager initialized');
    }
    /**
     * 初始化数据库
     */
    async initializeDatabase() {
        const schemaPath = path.join(__dirname, '../database/permissions-schema.sql');
        const schema = fs.readFileSync(schemaPath, 'utf-8');
        // 执行 schema 中的所有语句
        const statements = schema
            .split(';')
            .map(s => s.trim())
            .filter(s => s.length > 0 && !s.startsWith('--'));
        for (const statement of statements) {
            await this.db.run(statement);
        }
    }
    /**
     * 创建角色
     */
    async createRole(role) {
        this.ensureInitialized();
        const sql = `
      INSERT INTO roles (role_id, name, description, permissions, inherits)
      VALUES (?, ?, ?, ?, ?)
    `;
        await this.db.run(sql, [
            role.id,
            role.name,
            role.description,
            JSON.stringify(role.permissions),
            role.inherits ? JSON.stringify(role.inherits) : null,
        ]);
        // 清除缓存
        this.rolePermissionsCache.delete(role.id);
        console.log(`[PermissionManager] Role created: ${role.id}`);
    }
    /**
     * 删除角色
     */
    async deleteRole(roleId) {
        this.ensureInitialized();
        // 不允许删除预设角色
        if (permissions_1.PREDEFINED_ROLES[roleId]) {
            throw new Error(`Cannot delete predefined role: ${roleId}`);
        }
        await this.db.run('DELETE FROM roles WHERE role_id = ?', [roleId]);
        // 清除缓存
        this.rolePermissionsCache.delete(roleId);
        console.log(`[PermissionManager] Role deleted: ${roleId}`);
    }
    /**
     * 分配角色给用户
     */
    async assignRole(userId, roleId, assignedBy = 'system') {
        this.ensureInitialized();
        const sql = `
      INSERT OR REPLACE INTO user_roles (user_id, role_id, assigned_by)
      VALUES (?, ?, ?)
    `;
        await this.db.run(sql, [userId, roleId, assignedBy]);
        // 清除用户角色缓存
        this.userRolesCache.delete(userId);
        console.log(`[PermissionManager] Role ${roleId} assigned to user ${userId}`);
        await this.logPermissionCheck(userId, `role.${roleId}`, true, 'Role assigned');
    }
    /**
     * 撤销用户的角色
     */
    async revokeRole(userId, roleId) {
        this.ensureInitialized();
        await this.db.run('DELETE FROM user_roles WHERE user_id = ? AND role_id = ?', [userId, roleId]);
        // 清除用户角色缓存
        this.userRolesCache.delete(userId);
        console.log(`[PermissionManager] Role ${roleId} revoked from user ${userId}`);
        await this.logPermissionCheck(userId, `role.${roleId}`, false, 'Role revoked');
    }
    /**
     * 检查用户权限
     */
    async checkPermission(userId, permission) {
        this.ensureInitialized();
        if (!this.config.enabled) {
            // 权限管理器禁用时，默认允许所有操作
            return true;
        }
        try {
            // 1. 检查临时权限提升
            const hasElevation = await this.checkElevation(userId, permission);
            if (hasElevation) {
                await this.logPermissionCheck(userId, permission, true, 'Temporary elevation');
                return true;
            }
            // 2. 获取用户的所有权限
            const userPermissions = await this.getUserPermissions(userId);
            // 3. 检查权限
            const granted = this.matchPermission(permission, userPermissions);
            // 4. 记录审计日志
            await this.logPermissionCheck(userId, permission, granted);
            return granted;
        }
        catch (error) {
            console.error(`[PermissionManager] Error checking permission:`, error);
            await this.logPermissionCheck(userId, permission, false, `Error: ${error.message}`);
            return false;
        }
    }
    /**
     * 获取用户的所有权限
     */
    async getUserPermissions(userId) {
        this.ensureInitialized();
        // 获取用户的角色
        const roles = await this.loadUserRolesFromDb(userId);
        if (roles.length === 0) {
            // 如果用户没有角色，分配默认角色
            await this.assignRole(userId, this.config.defaultRole);
            return await this.getRolePermissions(this.config.defaultRole);
        }
        // 收集所有角色的权限
        const allPermissions = new Set();
        for (const roleId of roles) {
            const permissions = await this.getRolePermissions(roleId);
            permissions.forEach((p) => allPermissions.add(p));
        }
        return Array.from(allPermissions);
    }
    /**
     * 获取用户的角色列表
     */
    async loadUserRolesFromDb(userId) {
        // 检查缓存
        if (this.userRolesCache.has(userId)) {
            return this.userRolesCache.get(userId);
        }
        const rows = await this.db.query('SELECT role_id FROM user_roles WHERE user_id = ?', [userId]);
        const roles = rows.map((row) => row.role_id);
        // 缓存结果
        this.userRolesCache.set(userId, roles);
        return roles;
    }
    /**
     * 获取角色的权限列表（包括继承的权限）
     */
    async getRolePermissions(roleId) {
        // 检查缓存
        if (this.rolePermissionsCache.has(roleId)) {
            return this.rolePermissionsCache.get(roleId);
        }
        const row = await this.db.get('SELECT permissions, inherits FROM roles WHERE role_id = ?', [roleId]);
        if (!row) {
            return [];
        }
        const permissions = JSON.parse(row.permissions);
        const allPermissions = new Set(permissions);
        // 处理权限继承
        if (row.inherits) {
            const inherits = JSON.parse(row.inherits);
            for (const parentRoleId of inherits) {
                const parentPermissions = await this.getRolePermissions(parentRoleId);
                parentPermissions.forEach((p) => allPermissions.add(p));
            }
        }
        const result = Array.from(allPermissions);
        // 缓存结果
        this.rolePermissionsCache.set(roleId, result);
        return result;
    }
    /**
     * 匹配权限
     */
    matchPermission(permission, userPermissions) {
        // 检查是否有通配符权限
        if (userPermissions.includes('*')) {
            return true;
        }
        // 精确匹配
        if (userPermissions.includes(permission)) {
            return true;
        }
        // 前缀匹配（例如：user.* 匹配 user.read, user.write）
        for (const userPerm of userPermissions) {
            if (userPerm.endsWith('.*')) {
                const prefix = userPerm.slice(0, -2);
                if (permission.startsWith(prefix + '.')) {
                    return true;
                }
            }
        }
        return false;
    }
    /**
     * 检查临时权限提升
     */
    async checkElevation(userId, permission) {
        const row = await this.db.get(`SELECT * FROM permission_elevations
       WHERE user_id = ? AND permission = ? AND datetime(expires_at) > datetime('now')`, [userId, permission]);
        return !!row;
    }
    /**
     * 临时提升权限
     */
    async elevatePermission(userId, permission, duration, grantedBy = 'system') {
        this.ensureInitialized();
        const elevationId = (0, uuid_1.v4)();
        const expiresAt = new Date(Date.now() + duration * 1000).toISOString();
        await this.db.run(`INSERT INTO permission_elevations (elevation_id, user_id, permission, expires_at, granted_by)
       VALUES (?, ?, ?, ?, ?)`, [elevationId, userId, permission, expiresAt, grantedBy]);
        console.log(`[PermissionManager] Permission ${permission} elevated for user ${userId} until ${expiresAt}`);
        await this.logPermissionCheck(userId, permission, true, `Elevated for ${duration}s by ${grantedBy}`);
    }
    /**
     * 委托权限
     */
    async delegatePermission(fromUserId, toUserId, permission, duration) {
        // 检查源用户是否有该权限
        const hasPermission = await this.checkPermission(fromUserId, permission);
        if (!hasPermission) {
            throw new Error(`User ${fromUserId} does not have permission ${permission} to delegate`);
        }
        // 临时提升目标用户的权限
        await this.elevatePermission(toUserId, permission, duration, fromUserId);
        console.log(`[PermissionManager] Permission ${permission} delegated from ${fromUserId} to ${toUserId} for ${duration}s`);
    }
    /**
     * 记录权限检查审计日志
     */
    async logPermissionCheck(userId, permission, granted, details) {
        if (!this.initialized || !this.config.auditLog) {
            return;
        }
        try {
            await this.db.run(`INSERT INTO permission_audit (user_id, permission, action, granted, details)
         VALUES (?, ?, 'check', ?, ?)`, [userId, permission, granted ? 1 : 0, details || null]);
        }
        catch (error) {
            console.error(`[PermissionManager] Failed to log audit:`, error);
        }
    }
    /**
     * 获取用户的角色列表（公开方法）
     */
    async getUserRoles(userId) {
        return this.loadUserRolesFromDb(userId);
    }
    /**
     * 获取所有角色定义
     */
    async getAllRoles() {
        this.ensureInitialized();
        const rows = await this.db.query('SELECT * FROM roles ORDER BY role_id');
        return rows.map(row => ({
            id: row.role_id,
            name: row.name,
            permissions: JSON.parse(row.permissions),
            description: row.description,
            inherits: row.inherits ? JSON.parse(row.inherits) : undefined
        }));
    }
    /**
     * 创建角色（用于 Admin Web API）- 接受简化的角色数据
     */
    async createRoleFromData(roleData) {
        const role = {
            id: roleData.roleId,
            name: roleData.roleName,
            permissions: roleData.permissions,
            description: roleData.description || ''
        };
        await this.createRole(role);
    }
    /**
     * 记录审计日志（用于 ConfigCommands）
     */
    async logAudit(eventType, userId, details) {
        this.ensureInitialized();
        try {
            await this.db.run(`INSERT INTO permission_audit_log (event_type, user_id, details)
         VALUES (?, ?, ?)`, [eventType, userId, JSON.stringify(details)]);
        }
        catch (error) {
            console.error('[PermissionManager] 记录审计日志失败:', error);
        }
    }
    /**
     * 关闭数据库连接
     */
    async close() {
        if (this.initialized) {
            await this.db.close();
            this.initialized = false;
            console.log('[PermissionManager] Database connection closed');
        }
    }
    /**
     * 确保已初始化
     */
    ensureInitialized() {
        if (!this.initialized) {
            throw new Error('PermissionManager is not initialized. Call initialize() first.');
        }
    }
}
exports.PermissionManager = PermissionManager;
//# sourceMappingURL=PermissionManager.js.map