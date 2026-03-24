/**
 * Transaction interface for database operations
 */
export interface Transaction {
    query<T>(sql: string, params?: any[]): Promise<T[]>;
    get<T>(sql: string, params?: any[]): Promise<T | undefined>;
    run(sql: string, params?: any[]): Promise<{
        changes: number;
        lastID: number;
    }>;
    commit(): Promise<void>;
    rollback(): Promise<void>;
}
/**
 * DatabaseManager - 管理 SQLite 数据库连接和操作
 *
 * 职责：
 * - 管理 SQLite 数据库连接
 * - 提供统一的数据库操作接口
 * - 支持事务操作
 * - 处理数据库错误
 */
export declare class DatabaseManager {
    private db;
    private dbPath;
    private isInitialized;
    /**
     * 初始化数据库连接
     * @param dbPath 数据库文件路径
     */
    initialize(dbPath: string): Promise<void>;
    /**
     * 执行查询，返回多行结果
     * @param sql SQL 查询语句
     * @param params 查询参数
     */
    query<T>(sql: string, params?: any[]): Promise<T[]>;
    /**
     * 执行查询，返回单行结果
     * @param sql SQL 查询语句
     * @param params 查询参数
     */
    get<T>(sql: string, params?: any[]): Promise<T | undefined>;
    /**
     * 执行更新操作（INSERT, UPDATE, DELETE）
     * @param sql SQL 语句
     * @param params 参数
     */
    run(sql: string, params?: any[]): Promise<{
        changes: number;
        lastID: number;
    }>;
    /**
     * 执行事务
     * @param callback 事务回调函数
     */
    transaction<T>(callback: (tx: Transaction) => Promise<T>): Promise<T>;
    /**
     * 关闭数据库连接
     */
    close(): Promise<void>;
    /**
     * 获取数据库路径
     */
    getDbPath(): string;
    /**
     * 检查是否已初始化
     */
    isReady(): boolean;
    /**
     * 确保数据库已初始化
     */
    private ensureInitialized;
    /**
     * 创建描述性的数据库错误
     */
    private createDatabaseError;
}
//# sourceMappingURL=DatabaseManager.d.ts.map