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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DatabaseManager = void 0;
const sqlite3_1 = __importDefault(require("sqlite3"));
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
/**
 * DatabaseManager - 管理 SQLite 数据库连接和操作
 *
 * 职责：
 * - 管理 SQLite 数据库连接
 * - 提供统一的数据库操作接口
 * - 支持事务操作
 * - 处理数据库错误
 */
class DatabaseManager {
    constructor() {
        this.db = null;
        this.dbPath = '';
        this.isInitialized = false;
    }
    /**
     * 初始化数据库连接
     * @param dbPath 数据库文件路径
     */
    async initialize(dbPath) {
        if (this.isInitialized) {
            throw new Error('DatabaseManager is already initialized');
        }
        this.dbPath = dbPath;
        // 确保数据库目录存在
        if (dbPath !== ':memory:') {
            const dir = path.dirname(dbPath);
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
        }
        return new Promise((resolve, reject) => {
            this.db = new sqlite3_1.default.Database(dbPath, (err) => {
                if (err) {
                    reject(new Error(`Failed to open database: ${err.message}`));
                    return;
                }
                // 启用 WAL 模式以提高并发性能
                this.db.run('PRAGMA journal_mode = WAL', (walErr) => {
                    if (walErr) {
                        console.warn('Failed to enable WAL mode:', walErr.message);
                    }
                    // 设置 WAL 自动检查点（1000 页）
                    this.db.run('PRAGMA wal_autocheckpoint = 1000', (chkptErr) => {
                        if (chkptErr) {
                            console.warn('Failed to set WAL autocheckpoint:', chkptErr.message);
                        }
                        // 启用同步模式（NORMAL 平衡性能和安全性）
                        this.db.run('PRAGMA synchronous = NORMAL', (syncErr) => {
                            if (syncErr) {
                                console.warn('Failed to set synchronous mode:', syncErr.message);
                            }
                            // 设置缓存大小（2000 页）
                            this.db.run('PRAGMA cache_size = -2000', (cacheErr) => {
                                if (cacheErr) {
                                    console.warn('Failed to set cache size:', cacheErr.message);
                                }
                                // 启用临时数据库内存存储
                                this.db.run('PRAGMA temp_store = MEMORY', (tempErr) => {
                                    if (tempErr) {
                                        console.warn('Failed to set temp store:', tempErr.message);
                                    }
                                    // 增加 busy timeout（5 秒）
                                    this.db.run('PRAGMA busy_timeout = 5000', (busyErr) => {
                                        if (busyErr) {
                                            console.warn('Failed to set busy timeout:', busyErr.message);
                                        }
                                        // 启用外键约束
                                        this.db.run('PRAGMA foreign_keys = ON', (fkErr) => {
                                            if (fkErr) {
                                                console.warn('Failed to enable foreign keys:', fkErr.message);
                                            }
                                            this.isInitialized = true;
                                            resolve();
                                        });
                                    });
                                });
                            });
                        });
                    });
                });
            });
        });
    }
    /**
     * 执行查询，返回多行结果
     * @param sql SQL 查询语句
     * @param params 查询参数
     */
    async query(sql, params = []) {
        this.ensureInitialized();
        return new Promise((resolve, reject) => {
            const startTime = Date.now();
            this.db.all(sql, params, (err, rows) => {
                const duration = Date.now() - startTime;
                if (err) {
                    reject(this.createDatabaseError(err, sql, params));
                    return;
                }
                // 检查性能（100ms 阈值）
                if (duration > 100) {
                    console.warn(`Slow query detected (${duration}ms): ${sql}`);
                }
                resolve(rows);
            });
        });
    }
    /**
     * 执行查询，返回单行结果
     * @param sql SQL 查询语句
     * @param params 查询参数
     */
    async get(sql, params = []) {
        this.ensureInitialized();
        return new Promise((resolve, reject) => {
            const startTime = Date.now();
            this.db.get(sql, params, (err, row) => {
                const duration = Date.now() - startTime;
                if (err) {
                    reject(this.createDatabaseError(err, sql, params));
                    return;
                }
                // 检查性能（100ms 阈值）
                if (duration > 100) {
                    console.warn(`Slow query detected (${duration}ms): ${sql}`);
                }
                resolve(row);
            });
        });
    }
    /**
     * 执行更新操作（INSERT, UPDATE, DELETE）
     * @param sql SQL 语句
     * @param params 参数
     */
    async run(sql, params = []) {
        this.ensureInitialized();
        return new Promise((resolve, reject) => {
            const startTime = Date.now();
            this.db.run(sql, params, function (err) {
                const duration = Date.now() - startTime;
                if (err) {
                    reject(new Error(`Database error: ${err.message} (SQL: ${sql})`));
                    return;
                }
                // 检查性能（100ms 阈值）
                if (duration > 100) {
                    console.warn(`Slow operation detected (${duration}ms): ${sql}`);
                }
                resolve({
                    changes: this.changes,
                    lastID: this.lastID
                });
            });
        });
    }
    /**
     * 执行事务
     * @param callback 事务回调函数
     */
    async transaction(callback) {
        this.ensureInitialized();
        // 开始事务
        await this.run('BEGIN TRANSACTION');
        const tx = {
            query: (sql, params) => this.query(sql, params),
            get: (sql, params) => this.get(sql, params),
            run: (sql, params) => this.run(sql, params),
            commit: async () => { await this.run('COMMIT'); },
            rollback: async () => { await this.run('ROLLBACK'); }
        };
        try {
            const result = await callback(tx);
            await tx.commit();
            return result;
        }
        catch (error) {
            await tx.rollback();
            throw error;
        }
    }
    /**
     * 关闭数据库连接
     */
    async close() {
        if (!this.db) {
            return;
        }
        return new Promise((resolve, reject) => {
            this.db.close((err) => {
                if (err) {
                    reject(new Error(`Failed to close database: ${err.message}`));
                    return;
                }
                this.db = null;
                this.isInitialized = false;
                resolve();
            });
        });
    }
    /**
     * 获取数据库路径
     */
    getDbPath() {
        return this.dbPath;
    }
    /**
     * 检查是否已初始化
     */
    isReady() {
        return this.isInitialized && this.db !== null;
    }
    /**
     * 确保数据库已初始化
     */
    ensureInitialized() {
        if (!this.isInitialized || !this.db) {
            throw new Error('DatabaseManager is not initialized. Call initialize() first.');
        }
    }
    /**
     * 创建描述性的数据库错误
     */
    createDatabaseError(err, sql, params) {
        const error = new Error(`Database operation failed: ${err.message}\n` +
            `SQL: ${sql}\n` +
            `Params: ${JSON.stringify(params)}`);
        error.name = 'DatabaseError';
        error.code = err.code || 'DB_ERROR';
        error.originalError = err;
        error.context = {
            sql,
            params,
            timestamp: new Date().toISOString()
        };
        return error;
    }
}
exports.DatabaseManager = DatabaseManager;
//# sourceMappingURL=DatabaseManager.js.map