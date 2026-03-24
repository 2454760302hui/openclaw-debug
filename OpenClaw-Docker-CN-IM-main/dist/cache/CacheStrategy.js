"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CacheStrategy = void 0;
const Logger_1 = require("../utils/Logger");
/**
 * 缓存策略
 * 支持Cache-Aside、Write-Through等模式
 */
class CacheStrategy {
    constructor(cacheManager, config) {
        this.cacheManager = cacheManager;
        this.config = {
            ttl: 3600,
            keyPrefix: 'cache:',
            ...config,
        };
        this.logger = new Logger_1.Logger('CacheStrategy');
    }
    /**
     * 生成缓存键
     */
    generateKey(key) {
        return `${this.config.keyPrefix}${key}`;
    }
    /**
     * Cache-Aside模式读操作
     * 先查缓存，缓存未命中则查数据库并更新缓存
     */
    async readWithCacheAside(key, loader) {
        const cacheKey = this.generateKey(key);
        try {
            // 尝试从缓存读取
            const cached = await this.cacheManager.get(cacheKey);
            if (cached !== null) {
                this.logger.debug(`Cache hit for key: ${key}`);
                return cached;
            }
            // 缓存未命中，从数据库加载
            this.logger.debug(`Cache miss for key: ${key}, loading from source`);
            const data = await loader();
            // 更新缓存
            await this.cacheManager.set(cacheKey, data, this.config.ttl);
            return data;
        }
        catch (error) {
            this.logger.error(`Error in cache-aside read for key ${key}`, error);
            // 降级：直接从数据库读取
            return loader();
        }
    }
    /**
     * Write-Through模式写操作
     * 同时更新数据库和缓存
     */
    async writeWithWriteThrough(key, data, writer) {
        const cacheKey = this.generateKey(key);
        try {
            // 先写数据库
            await writer(data);
            // 再更新缓存
            await this.cacheManager.set(cacheKey, data, this.config.ttl);
            this.logger.debug(`Write-through completed for key: ${key}`);
        }
        catch (error) {
            this.logger.error(`Error in write-through for key ${key}`, error);
            // 删除缓存以保证一致性
            await this.cacheManager.delete(cacheKey);
            throw error;
        }
    }
    /**
     * 缓存失效
     */
    async invalidate(key) {
        const cacheKey = this.generateKey(key);
        await this.cacheManager.delete(cacheKey);
        this.logger.debug(`Cache invalidated for key: ${key}`);
    }
    /**
     * 批量缓存失效
     */
    async invalidatePattern(pattern) {
        // 这个实现需要Redis支持，内存缓存无法高效实现
        this.logger.debug(`Invalidating cache pattern: ${pattern}`);
        // 实际实现需要遍历所有键并匹配模式
    }
    /**
     * 缓存预热
     */
    async warmup(keys, loader) {
        this.logger.info(`Warming up cache for ${keys.length} keys`);
        for (const key of keys) {
            try {
                const data = await loader(key);
                const cacheKey = this.generateKey(key);
                await this.cacheManager.set(cacheKey, data, this.config.ttl);
            }
            catch (error) {
                this.logger.warn(`Error warming up cache for key ${key}`, error);
            }
        }
        this.logger.info('Cache warmup completed');
    }
    /**
     * 处理缓存雪崩
     * 使用随机TTL避免大量缓存同时过期
     */
    async setWithRandomTTL(key, data) {
        const cacheKey = this.generateKey(key);
        const baseTTL = this.config.ttl || 3600;
        // 在基础TTL的±10%范围内随机
        const randomTTL = baseTTL + Math.random() * baseTTL * 0.2 - baseTTL * 0.1;
        await this.cacheManager.set(cacheKey, data, Math.floor(randomTTL));
    }
    /**
     * 处理缓存穿透
     * 缓存空值以防止频繁查询不存在的数据
     */
    async readWithNullCache(key, loader, nullTTL = 300 // 空值缓存5分钟
    ) {
        const cacheKey = this.generateKey(key);
        const nullKey = `${cacheKey}:null`;
        try {
            // 检查是否缓存了空值
            const isNull = await this.cacheManager.exists(nullKey);
            if (isNull) {
                this.logger.debug(`Null cache hit for key: ${key}`);
                return null;
            }
            // 尝试从缓存读取
            const cached = await this.cacheManager.get(cacheKey);
            if (cached !== null) {
                this.logger.debug(`Cache hit for key: ${key}`);
                return cached;
            }
            // 缓存未命中，从数据库加载
            const data = await loader();
            if (data === null) {
                // 缓存空值
                await this.cacheManager.set(nullKey, true, nullTTL);
            }
            else {
                // 缓存实际数据
                await this.cacheManager.set(cacheKey, data, this.config.ttl);
            }
            return data;
        }
        catch (error) {
            this.logger.error(`Error in null cache read for key ${key}`, error);
            return loader();
        }
    }
    /**
     * 获取缓存策略统计
     */
    getStatistics() {
        return {
            pattern: this.config.pattern,
            ttl: this.config.ttl,
            keyPrefix: this.config.keyPrefix,
            cacheStats: this.cacheManager.getStatistics(),
        };
    }
}
exports.CacheStrategy = CacheStrategy;
//# sourceMappingURL=CacheStrategy.js.map