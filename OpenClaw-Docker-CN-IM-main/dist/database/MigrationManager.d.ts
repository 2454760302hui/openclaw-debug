import { DatabaseManager } from './DatabaseManager';
/**
 * Migration interface
 */
export interface Migration {
    version: number;
    name: string;
    up: (db: DatabaseManager) => Promise<void>;
    down: (db: DatabaseManager) => Promise<void>;
    checksum: string;
}
/**
 * Migration result
 */
export interface MigrationResult {
    success: boolean;
    fromVersion: number;
    toVersion: number;
    appliedMigrations: string[];
    errors?: string[];
}
/**
 * Validation result
 */
export interface ValidationResult {
    valid: boolean;
    errors?: string[];
}
/**
 * MigrationManager - 管理数据库迁移
 *
 * 职责：
 * - 管理数据库版本
 * - 执行迁移脚本
 * - 支持回滚
 * - 验证数据完整性
 */
export declare class MigrationManager {
    private db;
    private migrations;
    private migrationsDir;
    constructor(db: DatabaseManager, migrationsDir?: string);
    /**
     * 初始化迁移管理器
     */
    initialize(): Promise<void>;
    /**
     * 注册迁移
     */
    registerMigration(migration: Migration): void;
    /**
     * 获取当前数据库版本
     */
    getCurrentVersion(): Promise<number>;
    /**
     * 获取最新版本
     */
    getLatestVersion(): number;
    /**
     * 执行迁移
     * @param targetVersion 目标版本（可选，默认迁移到最新版本）
     */
    migrate(targetVersion?: number): Promise<MigrationResult>;
    /**
     * 回滚迁移
     * @param targetVersion 目标版本
     */
    rollback(targetVersion: number): Promise<MigrationResult>;
    /**
     * 验证数据完整性
     */
    validate(): Promise<ValidationResult>;
    /**
     * 生成迁移的校验和
     */
    static generateChecksum(content: string): string;
}
//# sourceMappingURL=MigrationManager.d.ts.map