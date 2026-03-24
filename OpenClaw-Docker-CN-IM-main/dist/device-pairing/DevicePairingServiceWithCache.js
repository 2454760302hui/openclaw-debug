"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DevicePairingServiceWithCache = void 0;
const CacheStrategy_1 = require("../cache/CacheStrategy");
const Logger_1 = require("../utils/Logger");
/**
 * 带缓存的设备配对服务
 * 集成CacheStrategy以提高设备配对查询性能
 */
class DevicePairingServiceWithCache {
    constructor(pairingService, cacheManager) {
        this.pairingCacheTTL = 600; // 10分钟
        this.pairingService = pairingService;
        this.cacheStrategy = new CacheStrategy_1.CacheStrategy(cacheManager, {
            pattern: 'cache-aside',
            ttl: this.pairingCacheTTL,
            keyPrefix: 'pairing:',
        });
        this.logger = new Logger_1.Logger('DevicePairingServiceWithCache');
    }
    /**
     * 获取配对状态（带缓存）
     */
    async getPairingStatus(deviceId) {
        const cacheKey = `status:${deviceId}`;
        return this.cacheStrategy.readWithCacheAside(cacheKey, async () => {
            const status = await this.pairingService.getPairingStatus(deviceId);
            this.logger.debug(`Loaded pairing status for ${deviceId}`);
            return status;
        });
    }
    /**
     * 获取已配对设备列表（带缓存）
     */
    async getPairedDevices(userId) {
        const cacheKey = `devices:${userId}`;
        return this.cacheStrategy.readWithCacheAside(cacheKey, async () => {
            const devices = await this.pairingService.getPairedDevices(userId);
            this.logger.debug(`Loaded paired devices for ${userId}: ${devices.length} items`);
            return devices;
        });
    }
    /**
     * 创建配对请求（带缓存失效）
     */
    async createPairingRequest(deviceId, userId) {
        const requestId = await this.pairingService.createPairingRequest(deviceId, userId);
        // 失效相关缓存
        await this.invalidateDeviceCache(deviceId);
        await this.invalidateUserDevicesCache(userId);
        this.logger.info(`Pairing request created: ${requestId}, cache invalidated`);
        return requestId;
    }
    /**
     * 批准配对请求（带缓存失效）
     */
    async approvePairingRequest(requestId) {
        const request = await this.pairingService.getPairingRequest(requestId);
        await this.pairingService.approvePairingRequest(requestId);
        // 失效相关缓存
        if (request && request.deviceId && request.userId) {
            await this.invalidateDeviceCache(request.deviceId);
            await this.invalidateUserDevicesCache(request.userId);
        }
        this.logger.info(`Pairing request approved: ${requestId}, cache invalidated`);
    }
    /**
     * 拒绝配对请求（带缓存失效）
     */
    async rejectPairingRequest(requestId) {
        const request = await this.pairingService.getPairingRequest(requestId);
        await this.pairingService.rejectPairingRequest(requestId);
        // 失效相关缓存
        if (request && request.deviceId && request.userId) {
            await this.invalidateDeviceCache(request.deviceId);
            await this.invalidateUserDevicesCache(request.userId);
        }
        this.logger.info(`Pairing request rejected: ${requestId}, cache invalidated`);
    }
    /**
     * 移除配对（带缓存失效）
     */
    async removePairing(deviceId, userId) {
        await this.pairingService.removePairing(deviceId, userId);
        // 失效相关缓存
        await this.invalidateDeviceCache(deviceId);
        await this.invalidateUserDevicesCache(userId);
        this.logger.info(`Pairing removed: ${deviceId} <- ${userId}, cache invalidated`);
    }
    /**
     * 失效设备相关的缓存
     */
    async invalidateDeviceCache(deviceId) {
        await this.cacheStrategy.invalidate(`status:${deviceId}`);
        this.logger.debug(`Device cache invalidated: ${deviceId}`);
    }
    /**
     * 失效用户设备列表缓存
     */
    async invalidateUserDevicesCache(userId) {
        await this.cacheStrategy.invalidate(`devices:${userId}`);
        this.logger.debug(`User devices cache invalidated: ${userId}`);
    }
    /**
     * 预热配对缓存
     */
    async warmupPairingCache(userIds) {
        this.logger.info(`Warming up pairing cache for ${userIds.length} users`);
        await this.cacheStrategy.warmup(userIds, async (userId) => {
            return this.pairingService.getPairedDevices(userId);
        });
        this.logger.info('Pairing cache warmup completed');
    }
    /**
     * 获取缓存统计
     */
    getStatistics() {
        return {
            cacheStats: this.cacheStrategy.getStatistics(),
        };
    }
    /**
     * 关闭服务
     */
    async close() {
        await this.pairingService.close();
    }
}
exports.DevicePairingServiceWithCache = DevicePairingServiceWithCache;
//# sourceMappingURL=DevicePairingServiceWithCache.js.map