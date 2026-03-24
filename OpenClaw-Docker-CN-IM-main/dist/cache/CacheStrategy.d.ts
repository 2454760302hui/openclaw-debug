import { CacheManager } from './CacheManager';
export type CachePattern = 'cache-aside' | 'write-through' | 'write-behind';
interface CacheStrategyConfig {
    pattern: CachePattern;
    ttl?: number;
    keyPrefix?: string;
}
/**
 * 缓存策略
 * 支持Cache-Aside、Write-Through等模式
 */
export declare class CacheStrategy {
    private cacheManager;
    private config;
    private logger;
    constructor(cacheManager: CacheManager, config: CacheStrategyConfig);
    /**
     * 生成缓存键
     */
    private generateKey;
    /**
     * Cache-Aside模式读操作
     * 先查缓存，缓存未命中则查数据库并更新缓存
     */
    readWithCacheAside<T>(key: string, loader: () => Promise<T>): Promise<T>;
    /**
     * Write-Through模式写操作
     * 同时更新数据库和缓存
     */
    writeWithWriteThrough<T>(key: string, data: T, writer: (data: T) => Promise<void>): Promise<void>;
    /**
     * 缓存失效
     */
    invalidate(key: string): Promise<void>;
    /**
     * 批量缓存失效
     */
    invalidatePattern(pattern: string): Promise<void>;
    /**
     * 缓存预热
     */
    warmup<T>(keys: string[], loader: (key: string) => Promise<T>): Promise<void>;
    /**
     * 处理缓存雪崩
     * 使用随机TTL避免大量缓存同时过期
     */
    setWithRandomTTL(key: string, data: any): Promise<void>;
    /**
     * 处理缓存穿透
     * 缓存空值以防止频繁查询不存在的数据
     */
    readWithNullCache<T>(key: string, loader: () => Promise<T | null>, nullTTL?: number): Promise<T | null>;
    /**
     * 获取缓存策略统计
     */
    getStatistics(): {
        pattern: CachePattern;
        ttl: number | undefined;
        keyPrefix: string | undefined;
        cacheStats: import("./CacheManager").CacheStatistics;
    };
}
export {};
//# sourceMappingURL=CacheStrategy.d.ts.map