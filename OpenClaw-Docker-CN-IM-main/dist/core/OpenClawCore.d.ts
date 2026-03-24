/**
 * OpenClaw 核心初始化
 *
 * 职责：
 * - 核心初始化逻辑
 * - 配置加载和验证
 * - 依赖注入
 */
import { ConfigManager } from '../config/ConfigManager';
import { DatabaseManager } from '../database/DatabaseManager';
import { MigrationManager } from '../database/MigrationManager';
import { PermissionManager } from '../permissions/PermissionManager';
import { DevicePairingService } from '../device-pairing/DevicePairingService';
/**
 * OpenClaw 核心配置
 */
export interface OpenClawCoreConfig {
    configPath?: string;
    dbPath?: string;
    logLevel?: 'debug' | 'info' | 'warn' | 'error';
}
/**
 * OpenClaw 核心
 */
export declare class OpenClawCore {
    private config;
    private configManager?;
    private databaseManager?;
    private migrationManager?;
    private permissionManager?;
    private devicePairingService?;
    private initialized;
    constructor(config?: OpenClawCoreConfig);
    /**
     * 初始化核心
     */
    initialize(): Promise<void>;
    /**
     * 获取配置管理器
     */
    getConfigManager(): ConfigManager;
    /**
     * 获取数据库管理器
     */
    getDatabaseManager(): DatabaseManager;
    /**
     * 获取迁移管理器
     */
    getMigrationManager(): MigrationManager;
    /**
     * 获取权限管理器
     */
    getPermissionManager(): PermissionManager;
    /**
     * 获取设备配对服务
     */
    getDevicePairingService(): DevicePairingService;
    /**
     * 关闭核心
     */
    shutdown(): Promise<void>;
    /**
     * 检查是否已初始化
     */
    isInitialized(): boolean;
    /**
     * 初始化配置
     */
    private initializeConfig;
    /**
     * 初始化数据库
     */
    private initializeDatabase;
    /**
     * 执行数据库迁移
     */
    private runMigrations;
    /**
     * 初始化权限管理
     */
    private initializePermissions;
    /**
     * 初始化设备配对
     */
    private initializeDevicePairing;
}
/**
 * 获取全局核心实例
 */
export declare function getGlobalCore(): OpenClawCore;
/**
 * 初始化全局核心
 */
export declare function initializeGlobalCore(config?: OpenClawCoreConfig): Promise<OpenClawCore>;
/**
 * 关闭全局核心
 */
export declare function shutdownGlobalCore(): Promise<void>;
//# sourceMappingURL=OpenClawCore.d.ts.map