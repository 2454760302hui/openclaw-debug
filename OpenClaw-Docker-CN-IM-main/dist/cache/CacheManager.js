"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CacheManager = void 0;
const Logger_1 = require("../utils/Logger");
/**
 * 缓存管理器
 * 支持Redis缓存，降级到内存缓存
 */
class CacheManager {
    constructor(config = {}) {
        this.memoryCache = new Map();
        this.redisClient = null;
        this.useRedis = false;
        // 统计信息
        this.hits = 0;
        this.misses = 0;
        this.sets = 0;
        this.deletes = 0;
        this.config = {
            enabled: true,
            host: 'localhost',
            port: 6379,
            db: 0,
            ttl: 3600, // 1 小时
            maxSize: 1000, // 最多 1000 个条目
            evictionPolicy: 'lru', // 默认使用 LRU 淘汰策略
            warmupEnabled: false, // 默认不启用预热
            ...config,
        };
        this.logger = new Logger_1.Logger('CacheManager');
    }
    /**
     * 初始化缓存管理器
     */
    async initialize() {
        if (!this.config.enabled) {
            this.logger.info('Cache manager is disabled');
            return;
        }
        try {
            // 尝试连接Redis
            const redis = require('redis');
            this.redisClient = redis.createClient({
                host: this.config.host,
                port: this.config.port,
                password: this.config.password,
                db: this.config.db,
            });
            await this.redisClient.connect();
            this.useRedis = true;
            this.logger.info('Connected to Redis');
        }
        catch (error) {
            this.logger.warn('Failed to connect to Redis, using memory cache', error);
            this.useRedis = false;
        }
    }
    /**
     * 获取缓存值
     */
    async get(key) {
        try {
            if (this.useRedis && this.redisClient) {
                const value = await this.redisClient.get(key);
                if (value) {
                    this.hits++;
                    return JSON.parse(value);
                }
            }
            else {
                const entry = this.memoryCache.get(key);
                if (entry) {
                    // 检查是否过期
                    if (entry.expiresAt && entry.expiresAt < Date.now()) {
                        this.memoryCache.delete(key);
                        this.misses++;
                        return null;
                    }
                    // 更新访问时间和次数
                    entry.lastAccessedAt = Date.now();
                    entry.accessCount = (entry.accessCount || 0) + 1;
                    this.hits++;
                    return entry.value;
                }
            }
            this.misses++;
            return null;
        }
        catch (error) {
            this.logger.error(`Error getting cache key ${key}`, error);
            this.misses++;
            return null;
        }
    }
    /**
     * 设置缓存值
     */
    async set(key, value, ttl) {
        try {
            const expireTTL = ttl || this.config.ttl || 3600;
            if (this.useRedis && this.redisClient) {
                await this.redisClient.setEx(key, expireTTL, JSON.stringify(value));
            }
            else {
                // 检查内存缓存大小
                if (this.memoryCache.size >= (this.config.maxSize || 1000)) {
                    // 根据淘汰策略选择要删除的条目
                    const keyToDelete = this.selectKeyToEvict();
                    if (keyToDelete) {
                        this.memoryCache.delete(keyToDelete);
                    }
                }
                this.memoryCache.set(key, {
                    value,
                    expiresAt: Date.now() + expireTTL * 1000,
                    createdAt: Date.now(),
                    lastAccessedAt: Date.now(),
                    accessCount: 0,
                });
            }
            this.sets++;
        }
        catch (error) {
            this.logger.error(`Error setting cache key ${key}`, error);
        }
    }
    /**
     * 删除缓存值
     */
    async delete(key) {
        try {
            if (this.useRedis && this.redisClient) {
                await this.redisClient.del(key);
            }
            else {
                this.memoryCache.delete(key);
            }
            this.deletes++;
        }
        catch (error) {
            this.logger.error(`Error deleting cache key ${key}`, error);
        }
    }
    /**
     * 检查缓存键是否存在
     */
    async exists(key) {
        try {
            if (this.useRedis && this.redisClient) {
                const result = await this.redisClient.exists(key);
                return result === 1;
            }
            else {
                const entry = this.memoryCache.get(key);
                if (!entry) {
                    return false;
                }
                // 检查是否过期
                if (entry.expiresAt && entry.expiresAt < Date.now()) {
                    this.memoryCache.delete(key);
                    return false;
                }
                return true;
            }
        }
        catch (error) {
            this.logger.error(`Error checking cache key ${key}`, error);
            return false;
        }
    }
    /**
     * 根据淘汰策略选择要删除的键
     */
    selectKeyToEvict() {
        const policy = this.config.evictionPolicy || 'lru';
        const entries = Array.from(this.memoryCache.entries());
        if (entries.length === 0) {
            return null;
        }
        switch (policy) {
            case 'lru': // 最近最少使用
                return entries.reduce((oldest, current) => {
                    const oldestTime = oldest[1].lastAccessedAt || oldest[1].createdAt;
                    const currentTime = current[1].lastAccessedAt || current[1].createdAt;
                    return oldestTime < currentTime ? oldest : current;
                })[0];
            case 'lfu': // 最不经常使用
                return entries.reduce((leastFrequent, current) => {
                    const leastCount = leastFrequent[1].accessCount || 0;
                    const currentCount = current[1].accessCount || 0;
                    return leastCount < currentCount ? leastFrequent : current;
                })[0];
            case 'fifo': // 先进先出
                return entries.reduce((oldest, current) => {
                    return oldest[1].createdAt < current[1].createdAt ? oldest : current;
                })[0];
            default:
                // 默认 FIFO
                return entries[0][0];
        }
    }
    /**
     * 缓存预热（批量加载常用数据）
     */
    async warmup(data, ttl) {
        this.logger.info(`Starting cache warmup with ${data.size} entries`);
        try {
            await this.mset(data, ttl);
            this.logger.info('Cache warmup completed');
        }
        catch (error) {
            this.logger.error('Failed to warmup cache', error);
            throw error;
        }
    }
    /**
     * 清空所有缓存
     */
    async clear() {
        try {
            if (this.useRedis && this.redisClient) {
                await this.redisClient.flushDb();
            }
            else {
                this.memoryCache.clear();
            }
            this.logger.info('Cache cleared');
        }
        catch (error) {
            this.logger.error('Error clearing cache', error);
        }
    }
    /**
     * 批量获取
     */
    async mget(keys) {
        const result = new Map();
        for (const key of keys) {
            const value = await this.get(key);
            if (value !== null) {
                result.set(key, value);
            }
        }
        return result;
    }
    /**
     * 批量设置
     */
    async mset(entries, ttl) {
        for (const [key, value] of entries) {
            await this.set(key, value, ttl);
        }
    }
    /**
     * 获取缓存统计
     */
    getStatistics() {
        const total = this.hits + this.misses;
        const hitRate = total > 0 ? this.hits / total : 0;
        return {
            hits: this.hits,
            misses: this.misses,
            sets: this.sets,
            deletes: this.deletes,
            hitRate,
            size: this.useRedis ? -1 : this.memoryCache.size, // Redis大小需要单独查询
        };
    }
    /**
     * 重置统计信息
     */
    resetStatistics() {
        this.hits = 0;
        this.misses = 0;
        this.sets = 0;
        this.deletes = 0;
    }
    /**
     * 关闭缓存管理器
     */
    async close() {
        if (this.useRedis && this.redisClient) {
            await this.redisClient.quit();
            this.logger.info('Redis connection closed');
        }
    }
    /**
     * 关闭缓存管理器 (别名)
     */
    async shutdown() {
        await this.close();
    }
    /**
     * 获取缓存状态
     */
    getStatus() {
        return {
            enabled: this.config.enabled,
            useRedis: this.useRedis,
            memorySize: this.memoryCache.size,
            maxSize: this.config.maxSize,
        };
    }
}
exports.CacheManager = CacheManager;
//# sourceMappingURL=CacheManager.js.map