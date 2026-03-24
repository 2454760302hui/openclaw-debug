import { DevicePairingService } from './DevicePairingService';
import { CacheManager } from '../cache/CacheManager';
/**
 * 带缓存的设备配对服务
 * 集成CacheStrategy以提高设备配对查询性能
 */
export declare class DevicePairingServiceWithCache {
    private pairingService;
    private cacheStrategy;
    private logger;
    private pairingCacheTTL;
    constructor(pairingService: DevicePairingService, cacheManager: CacheManager);
    /**
     * 获取配对状态（带缓存）
     */
    getPairingStatus(deviceId: string): Promise<any>;
    /**
     * 获取已配对设备列表（带缓存）
     */
    getPairedDevices(userId: string): Promise<any[]>;
    /**
     * 创建配对请求（带缓存失效）
     */
    createPairingRequest(deviceId: string, userId: string): Promise<string>;
    /**
     * 批准配对请求（带缓存失效）
     */
    approvePairingRequest(requestId: string): Promise<void>;
    /**
     * 拒绝配对请求（带缓存失效）
     */
    rejectPairingRequest(requestId: string): Promise<void>;
    /**
     * 移除配对（带缓存失效）
     */
    removePairing(deviceId: string, userId: string): Promise<void>;
    /**
     * 失效设备相关的缓存
     */
    private invalidateDeviceCache;
    /**
     * 失效用户设备列表缓存
     */
    private invalidateUserDevicesCache;
    /**
     * 预热配对缓存
     */
    warmupPairingCache(userIds: string[]): Promise<void>;
    /**
     * 获取缓存统计
     */
    getStatistics(): {
        cacheStats: {
            pattern: import("../cache/CacheStrategy").CachePattern;
            ttl: number | undefined;
            keyPrefix: string | undefined;
            cacheStats: import("../cache/CacheManager").CacheStatistics;
        };
    };
    /**
     * 关闭服务
     */
    close(): Promise<void>;
}
//# sourceMappingURL=DevicePairingServiceWithCache.d.ts.map