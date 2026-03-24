"use strict";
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
exports.MigrationManager = void 0;
const path = __importStar(require("path"));
const crypto = __importStar(require("crypto"));
/**
 * MigrationManager - 管理数据库迁移
 *
 * 职责：
 * - 管理数据库版本
 * - 执行迁移脚本
 * - 支持回滚
 * - 验证数据完整性
 */
class MigrationManager {
    constructor(db, migrationsDir) {
        this.migrations = [];
        this.db = db;
        this.migrationsDir = migrationsDir || path.join(__dirname, '../../migrations');
    }
    /**
     * 初始化迁移管理器
     */
    async initialize() {
        // 创建迁移历史表
        await this.db.run(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        checksum TEXT NOT NULL
      )
    `);
    }
    /**
     * 注册迁移
     */
    registerMigration(migration) {
        this.migrations.push(migration);
        // 按版本号排序
        this.migrations.sort((a, b) => a.version - b.version);
    }
    /**
     * 获取当前数据库版本
     */
    async getCurrentVersion() {
        try {
            const result = await this.db.get('SELECT MAX(version) as version FROM schema_migrations');
            return result?.version || 0;
        }
        catch (error) {
            // 如果表不存在，返回版本 0
            return 0;
        }
    }
    /**
     * 获取最新版本
     */
    getLatestVersion() {
        if (this.migrations.length === 0) {
            return 0;
        }
        return this.migrations[this.migrations.length - 1].version;
    }
    /**
     * 执行迁移
     * @param targetVersion 目标版本（可选，默认迁移到最新版本）
     */
    async migrate(targetVersion) {
        const currentVersion = await this.getCurrentVersion();
        const target = targetVersion || this.getLatestVersion();
        if (currentVersion === target) {
            return {
                success: true,
                fromVersion: currentVersion,
                toVersion: target,
                appliedMigrations: []
            };
        }
        if (currentVersion > target) {
            throw new Error(`Cannot migrate backwards. Use rollback() instead. Current: ${currentVersion}, Target: ${target}`);
        }
        const appliedMigrations = [];
        const errors = [];
        // 找到需要应用的迁移
        const migrationsToApply = this.migrations.filter(m => m.version > currentVersion && m.version <= target);
        console.log(`Migrating from version ${currentVersion} to ${target}...`);
        console.log(`Found ${migrationsToApply.length} migrations to apply`);
        for (const migration of migrationsToApply) {
            try {
                console.log(`Applying migration ${migration.version}: ${migration.name}...`);
                // 在事务中执行迁移
                await this.db.transaction(async (tx) => {
                    // 执行迁移
                    await migration.up(this.db);
                    // 记录迁移历史
                    await tx.run('INSERT INTO schema_migrations (version, name, checksum) VALUES (?, ?, ?)', [migration.version, migration.name, migration.checksum]);
                });
                appliedMigrations.push(`${migration.version}: ${migration.name}`);
                console.log(`✓ Migration ${migration.version} applied successfully`);
            }
            catch (error) {
                const errorMsg = `Failed to apply migration ${migration.version}: ${error.message}`;
                console.error(`✗ ${errorMsg}`);
                errors.push(errorMsg);
                return {
                    success: false,
                    fromVersion: currentVersion,
                    toVersion: await this.getCurrentVersion(),
                    appliedMigrations,
                    errors
                };
            }
        }
        return {
            success: true,
            fromVersion: currentVersion,
            toVersion: target,
            appliedMigrations
        };
    }
    /**
     * 回滚迁移
     * @param targetVersion 目标版本
     */
    async rollback(targetVersion) {
        const currentVersion = await this.getCurrentVersion();
        if (currentVersion <= targetVersion) {
            throw new Error(`Cannot rollback forwards. Current: ${currentVersion}, Target: ${targetVersion}`);
        }
        const appliedMigrations = [];
        const errors = [];
        // 找到需要回滚的迁移（按版本倒序）
        const migrationsToRollback = this.migrations
            .filter(m => m.version > targetVersion && m.version <= currentVersion)
            .reverse();
        console.log(`Rolling back from version ${currentVersion} to ${targetVersion}...`);
        console.log(`Found ${migrationsToRollback.length} migrations to rollback`);
        for (const migration of migrationsToRollback) {
            try {
                console.log(`Rolling back migration ${migration.version}: ${migration.name}...`);
                // 在事务中执行回滚
                await this.db.transaction(async (tx) => {
                    // 执行回滚
                    await migration.down(this.db);
                    // 删除迁移历史记录
                    await tx.run('DELETE FROM schema_migrations WHERE version = ?', [migration.version]);
                });
                appliedMigrations.push(`${migration.version}: ${migration.name}`);
                console.log(`✓ Migration ${migration.version} rolled back successfully`);
            }
            catch (error) {
                const errorMsg = `Failed to rollback migration ${migration.version}: ${error.message}`;
                console.error(`✗ ${errorMsg}`);
                errors.push(errorMsg);
                return {
                    success: false,
                    fromVersion: currentVersion,
                    toVersion: await this.getCurrentVersion(),
                    appliedMigrations,
                    errors
                };
            }
        }
        return {
            success: true,
            fromVersion: currentVersion,
            toVersion: targetVersion,
            appliedMigrations
        };
    }
    /**
     * 验证数据完整性
     */
    async validate() {
        const errors = [];
        try {
            // 验证迁移历史的完整性
            const appliedMigrations = await this.db.query('SELECT version, name, checksum FROM schema_migrations ORDER BY version');
            for (const applied of appliedMigrations) {
                const migration = this.migrations.find(m => m.version === applied.version);
                if (!migration) {
                    errors.push(`Migration ${applied.version} (${applied.name}) is applied but not found in code`);
                    continue;
                }
                if (migration.name !== applied.name) {
                    errors.push(`Migration ${applied.version} name mismatch: expected "${migration.name}", got "${applied.name}"`);
                }
                if (migration.checksum !== applied.checksum) {
                    errors.push(`Migration ${applied.version} checksum mismatch: migration has been modified after being applied`);
                }
            }
            // 验证表结构
            const tables = await this.db.query("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'");
            if (tables.length === 0) {
                errors.push('No tables found in database');
            }
        }
        catch (error) {
            errors.push(`Validation failed: ${error.message}`);
        }
        return {
            valid: errors.length === 0,
            errors: errors.length > 0 ? errors : undefined
        };
    }
    /**
     * 生成迁移的校验和
     */
    static generateChecksum(content) {
        return crypto.createHash('sha256').update(content).digest('hex');
    }
}
exports.MigrationManager = MigrationManager;
//# sourceMappingURL=MigrationManager.js.map