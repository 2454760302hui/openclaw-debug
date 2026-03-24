interface CacheConfig {
    enabled?: boolean;
    host?: string;
    port?: number;
    password?: string;
    db?: number;
    ttl?: number;
    maxSize?: number;
    keyPrefix?: string;
    evictionPolicy?: 'lru' | 'lfu' | 'fifo';
    warmupEnabled?: boolean;
    warmupKeys?: Array<{
        pattern: string;
        count: number;
    }>;
}
export interface CacheStatistics {
    hits: number;
    misses: number;
    sets: number;
    deletes: number;
    hitRate: number;
    size: number;
}
/**
 * 缓存管理器
 * 支持Redis缓存，降级到内存缓存
 */
export declare class CacheManager {
    private config;
    private logger;
    private memoryCache;
    private redisClient;
    private useRedis;
    private hits;
    private misses;
    private sets;
    private deletes;
    constructor(config?: CacheConfig);
    /**
     * 初始化缓存管理器
     */
    initialize(): Promise<void>;
    /**
     * 获取缓存值
     */
    get(key: string): Promise<any>;
    /**
     * 设置缓存值
     */
    set(key: string, value: any, ttl?: number): Promise<void>;
    /**
     * 删除缓存值
     */
    delete(key: string): Promise<void>;
    /**
     * 检查缓存键是否存在
     */
    exists(key: string): Promise<boolean>;
    /**
     * 根据淘汰策略选择要删除的键
     */
    private selectKeyToEvict;
    /**
     * 缓存预热（批量加载常用数据）
     */
    warmup(data: Map<string, any>, ttl?: number): Promise<void>;
    /**
     * 清空所有缓存
     */
    clear(): Promise<void>;
    /**
     * 批量获取
     */
    mget(keys: string[]): Promise<Map<string, any>>;
    /**
     * 批量设置
     */
    mset(entries: Map<string, any>, ttl?: number): Promise<void>;
    /**
     * 获取缓存统计
     */
    getStatistics(): CacheStatistics;
    /**
     * 重置统计信息
     */
    resetStatistics(): void;
    /**
     * 关闭缓存管理器
     */
    close(): Promise<void>;
    /**
     * 关闭缓存管理器 (别名)
     */
    shutdown(): Promise<void>;
    /**
     * 获取缓存状态
     */
    getStatus(): {
        enabled: boolean | undefined;
        useRedis: boolean;
        memorySize: number;
        maxSize: number | undefined;
    };
}
export {};
//# sourceMappingURL=CacheManager.d.ts.map