/**
 * 设备配对服务 (Device Pairing Service)
 *
 * 职责：管理设备节点的配对、认证和撤销
 *
 * 技术选型：
 * - 使用 DatabaseManager 进行数据持久化
 * - 使用 SQLite 存储配对信息
 * - 使用 UUID 生成设备唯一标识
 *
 * 增强功能：
 * - 完整的 SQLite 数据持久化
 * - 事务支持
 * - 审计日志记录
 */
import { EventEmitter } from 'events';
import { DeviceInfo, PairingToken, PairedDevice, PairingRequest, DevicePairingConfig, DevicePairingStatus } from '../types/device-pairing';
export declare class DevicePairingService extends EventEmitter {
    private config;
    private db;
    private dbPath;
    private initialized;
    private pairedDevicesCache;
    private pendingRequestsCache;
    constructor(config: DevicePairingConfig, dbPath?: string);
    /**
     * 初始化服务
     */
    initialize(): Promise<void>;
    /**
     * 初始化数据库
     */
    private initializeDatabase;
    /**
     * 加载已配对设备
     */
    private loadPairedDevices;
    /**
     * 生成配对令牌
     */
    generatePairingToken(deviceInfo: DeviceInfo): Promise<PairingToken>;
    /**
     * 验证配对请求
     */
    validatePairingRequest(token: string, deviceId: string): Promise<boolean>;
    /**
     * 完成配对
     */
    completePairing(token: string, deviceId: string): Promise<PairedDevice>;
    /**
     * 获取已配对设备列表
     */
    listPairedDevices(): Promise<PairedDevice[]>;
    /**
     * 撤销设备
     */
    revokeDevice(deviceId: string): Promise<void>;
    /**
     * 批准配对请求（CLI）
     */
    approvePairingRequest(requestId: string, approvedBy?: string): Promise<void>;
    /**
     * 获取待处理的配对请求
     */
    listPendingRequests(): Promise<PairingRequest[]>;
    /**
     * 获取服务状态
     */
    getStatus(): DevicePairingStatus;
    /**
     * 关闭服务
     */
    shutdown(): Promise<void>;
    /**
     * 获取配对状态（用于缓存装饰器）
     */
    getPairingStatus(deviceId: string): Promise<any>;
    /**
     * 获取已配对设备列表（带用户ID参数，用于缓存装饰器）
     */
    getPairedDevices(userId?: string): Promise<PairedDevice[]>;
    /**
     * 创建配对请求（用于缓存装饰器）
     */
    createPairingRequest(deviceId: string, userId: string): Promise<string>;
    /**
     * 获取配对请求详情（用于缓存装饰器）
     */
    getPairingRequest(requestId: string): Promise<PairingRequest | null>;
    /**
     * 拒绝配对请求（用于缓存装饰器）
     */
    rejectPairingRequest(requestId: string): Promise<void>;
    /**
     * 移除配对（用于缓存装饰器）
     */
    removePairing(deviceId: string, userId?: string): Promise<void>;
    /**
     * 关闭服务（别名，用于缓存装饰器）
     */
    close(): Promise<void>;
    /**
     * 确保服务已初始化
     */
    private ensureInitialized;
    /**
     * 清理过期请求
     */
    private cleanupExpiredRequests;
    /**
     * 生成令牌
     */
    private generateToken;
    /**
     * 记录审计日志
     */
    private logAuditEvent;
}
export declare const devicePairingService: DevicePairingService;
//# sourceMappingURL=DevicePairingService.d.ts.map