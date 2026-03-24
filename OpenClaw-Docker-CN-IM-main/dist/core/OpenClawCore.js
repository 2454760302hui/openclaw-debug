"use strict";
/**
 * OpenClaw 核心初始化
 *
 * 职责：
 * - 核心初始化逻辑
 * - 配置加载和验证
 * - 依赖注入
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.OpenClawCore = void 0;
exports.getGlobalCore = getGlobalCore;
exports.initializeGlobalCore = initializeGlobalCore;
exports.shutdownGlobalCore = shutdownGlobalCore;
const ConfigManager_1 = require("../config/ConfigManager");
const DatabaseManager_1 = require("../database/DatabaseManager");
const MigrationManager_1 = require("../database/MigrationManager");
const PermissionManager_1 = require("../permissions/PermissionManager");
const DevicePairingService_1 = require("../device-pairing/DevicePairingService");
const ErrorHandler_1 = require("../errors/ErrorHandler");
/**
 * OpenClaw 核心
 */
class OpenClawCore {
    constructor(config = {}) {
        this.initialized = false;
        this.config = {
            configPath: config.configPath || './openclaw.json',
            dbPath: config.dbPath || '/home/node/.openclaw/openclaw.db',
            logLevel: config.logLevel || 'info',
            ...config
        };
    }
    /**
     * 初始化核心
     */
    async initialize() {
        console.log('[OpenClawCore] 初始化 OpenClaw 核心...');
        try {
            // 1. 加载配置
            await this.initializeConfig();
            // 2. 初始化数据库
            await this.initializeDatabase();
            // 3. 执行数据库迁移
            await this.runMigrations();
            // 4. 初始化权限管理
            await this.initializePermissions();
            // 5. 初始化设备配对
            await this.initializeDevicePairing();
            this.initialized = true;
            console.log('[OpenClawCore] OpenClaw 核心初始化成功');
        }
        catch (error) {
            (0, ErrorHandler_1.handleError)(error, { context: 'OpenClawCore.initialize' });
            throw error;
        }
    }
    /**
     * 获取配置管理器
     */
    getConfigManager() {
        if (!this.configManager) {
            throw new Error('ConfigManager not initialized');
        }
        return this.configManager;
    }
    /**
     * 获取数据库管理器
     */
    getDatabaseManager() {
        if (!this.databaseManager) {
            throw new Error('DatabaseManager not initialized');
        }
        return this.databaseManager;
    }
    /**
     * 获取迁移管理器
     */
    getMigrationManager() {
        if (!this.migrationManager) {
            throw new Error('MigrationManager not initialized');
        }
        return this.migrationManager;
    }
    /**
     * 获取权限管理器
     */
    getPermissionManager() {
        if (!this.permissionManager) {
            throw new Error('PermissionManager not initialized');
        }
        return this.permissionManager;
    }
    /**
     * 获取设备配对服务
     */
    getDevicePairingService() {
        if (!this.devicePairingService) {
            throw new Error('DevicePairingService not initialized');
        }
        return this.devicePairingService;
    }
    /**
     * 关闭核心
     */
    async shutdown() {
        console.log('[OpenClawCore] 关闭 OpenClaw 核心...');
        try {
            // 关闭各个服务
            if (this.devicePairingService) {
                await this.devicePairingService.shutdown();
            }
            if (this.permissionManager) {
                await this.permissionManager.close();
            }
            if (this.databaseManager) {
                await this.databaseManager.close();
            }
            this.initialized = false;
            console.log('[OpenClawCore] OpenClaw 核心已关闭');
        }
        catch (error) {
            (0, ErrorHandler_1.handleError)(error, { context: 'OpenClawCore.shutdown' });
            throw error;
        }
    }
    /**
     * 检查是否已初始化
     */
    isInitialized() {
        return this.initialized;
    }
    // ========== 私有方法 ==========
    /**
     * 初始化配置
     */
    async initializeConfig() {
        console.log('[OpenClawCore] 加载配置...');
        try {
            this.configManager = new ConfigManager_1.ConfigManager(this.config.configPath);
            await this.configManager.loadConfig();
            console.log('[OpenClawCore] 配置加载成功');
        }
        catch (error) {
            console.error('[OpenClawCore] 配置加载失败:', error);
            throw error;
        }
    }
    /**
     * 初始化数据库
     */
    async initializeDatabase() {
        console.log('[OpenClawCore] 初始化数据库...');
        try {
            this.databaseManager = new DatabaseManager_1.DatabaseManager();
            await this.databaseManager.initialize(this.config.dbPath);
            console.log('[OpenClawCore] 数据库初始化成功');
        }
        catch (error) {
            console.error('[OpenClawCore] 数据库初始化失败:', error);
            throw error;
        }
    }
    /**
     * 执行数据库迁移
     */
    async runMigrations() {
        console.log('[OpenClawCore] 执行数据库迁移...');
        try {
            if (!this.databaseManager) {
                throw new Error('DatabaseManager not initialized');
            }
            this.migrationManager = new MigrationManager_1.MigrationManager(this.databaseManager);
            await this.migrationManager.migrate();
            console.log('[OpenClawCore] 数据库迁移完成');
        }
        catch (error) {
            console.error('[OpenClawCore] 数据库迁移失败:', error);
            throw error;
        }
    }
    /**
     * 初始化权限管理
     */
    async initializePermissions() {
        console.log('[OpenClawCore] 初始化权限管理...');
        try {
            if (!this.databaseManager) {
                throw new Error('DatabaseManager not initialized');
            }
            this.permissionManager = new PermissionManager_1.PermissionManager({
                enabled: true,
                defaultRole: 'user',
                auditLog: true
            }, this.config.dbPath);
            await this.permissionManager.initialize();
            console.log('[OpenClawCore] 权限管理初始化成功');
        }
        catch (error) {
            console.error('[OpenClawCore] 权限管理初始化失败:', error);
            throw error;
        }
    }
    /**
     * 初始化设备配对
     */
    async initializeDevicePairing() {
        console.log('[OpenClawCore] 初始化设备配对...');
        try {
            this.devicePairingService = new DevicePairingService_1.DevicePairingService({
                enabled: true,
                tokenExpiry: 86400,
                maxDevices: 10
            });
            await this.devicePairingService.initialize();
            console.log('[OpenClawCore] 设备配对初始化成功');
        }
        catch (error) {
            console.error('[OpenClawCore] 设备配对初始化失败:', error);
            throw error;
        }
    }
}
exports.OpenClawCore = OpenClawCore;
/**
 * 全局核心实例
 */
let globalCore;
/**
 * 获取全局核心实例
 */
function getGlobalCore() {
    if (!globalCore) {
        globalCore = new OpenClawCore();
    }
    return globalCore;
}
/**
 * 初始化全局核心
 */
async function initializeGlobalCore(config) {
    globalCore = new OpenClawCore(config);
    await globalCore.initialize();
    return globalCore;
}
/**
 * 关闭全局核心
 */
async function shutdownGlobalCore() {
    if (globalCore) {
        await globalCore.shutdown();
        globalCore = undefined;
    }
}
//# sourceMappingURL=OpenClawCore.js.map