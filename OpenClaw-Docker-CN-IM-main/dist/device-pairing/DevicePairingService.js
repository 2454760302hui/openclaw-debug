"use strict";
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
exports.devicePairingService = exports.DevicePairingService = void 0;
const events_1 = require("events");
const crypto_1 = require("crypto");
const DatabaseManager_1 = require("../database/DatabaseManager");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
class DevicePairingService extends events_1.EventEmitter {
    constructor(config, dbPath = '/home/node/.openclaw/device-pairing.db') {
        super();
        this.initialized = false;
        // 内存缓存
        this.pairedDevicesCache = new Map();
        this.pendingRequestsCache = new Map();
        this.config = config;
        this.dbPath = dbPath;
        this.db = new DatabaseManager_1.DatabaseManager();
    }
    /**
     * 初始化服务
     */
    async initialize() {
        console.log('[DevicePairing] 初始化设备配对服务...');
        if (!this.config.enabled) {
            console.log('[DevicePairing] 设备配对功能已禁用');
            return;
        }
        try {
            // 初始化数据库
            await this.db.initialize(this.dbPath);
            // 初始化数据库 Schema
            await this.initializeDatabase();
            // 加载已配对设备
            await this.loadPairedDevices();
            // 清理过期请求
            await this.cleanupExpiredRequests();
            this.initialized = true;
            console.log('[DevicePairing] 设备配对服务初始化成功');
            console.log(`[DevicePairing] 已配对设备数: ${this.pairedDevicesCache.size}`);
            console.log(`[DevicePairing] 待处理请求数: ${this.pendingRequestsCache.size}`);
        }
        catch (error) {
            console.error('[DevicePairing] 初始化失败:', error);
            throw error;
        }
    }
    /**
     * 初始化数据库
     */
    async initializeDatabase() {
        const schemaPath = path.join(__dirname, '../database/device-pairing-schema.sql');
        const schema = fs.readFileSync(schemaPath, 'utf-8');
        // 执行 schema 中的所有语句
        const statements = schema
            .split(';')
            .map(s => s.trim())
            .filter(s => s.length > 0 && !s.startsWith('--'));
        for (const statement of statements) {
            await this.db.run(statement);
        }
    }
    /**
     * 加载已配对设备
     */
    async loadPairedDevices() {
        // 加载已配对设备
        const devices = await this.db.query('SELECT * FROM paired_devices WHERE status = ?', ['active']);
        for (const device of devices) {
            this.pairedDevicesCache.set(device.deviceId, device);
        }
        // 加载待处理请求
        const requests = await this.db.query('SELECT * FROM pairing_requests WHERE status IN (?, ?)', ['pending', 'approved']);
        for (const req of requests) {
            this.pendingRequestsCache.set(req.request_id, {
                requestId: req.request_id,
                deviceName: req.device_name,
                deviceType: req.device_type,
                devicePlatform: req.device_platform,
                token: req.token,
                createdAt: new Date(req.created_at),
                expiresAt: new Date(req.expires_at),
                status: req.status,
                approvedBy: req.approved_by,
                approvedAt: req.approved_at ? new Date(req.approved_at) : undefined
            });
        }
    }
    /**
     * 生成配对令牌
     */
    async generatePairingToken(deviceInfo) {
        this.ensureInitialized();
        if (!this.config.enabled) {
            throw new Error('Device pairing is disabled');
        }
        // 检查设备数量限制
        if (this.pairedDevicesCache.size >= this.config.maxDevices) {
            throw new Error(`Maximum number of devices (${this.config.maxDevices}) reached`);
        }
        const requestId = (0, crypto_1.randomUUID)();
        const token = this.generateToken();
        const expiresAt = new Date(Date.now() + this.config.tokenExpiry * 1000);
        // 保存到数据库
        await this.db.run(`INSERT INTO pairing_requests (request_id, device_name, device_type, device_platform, token, expires_at, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`, [requestId, deviceInfo.name, deviceInfo.type, deviceInfo.platform, token, expiresAt.toISOString(), 'pending']);
        const request = {
            requestId,
            deviceName: deviceInfo.name,
            deviceType: deviceInfo.type,
            devicePlatform: deviceInfo.platform,
            token,
            createdAt: new Date(),
            expiresAt,
            status: 'pending'
        };
        this.pendingRequestsCache.set(requestId, request);
        // 记录审计日志
        await this.logAuditEvent('request_created', undefined, requestId, undefined, {
            deviceName: deviceInfo.name,
            deviceType: deviceInfo.type
        });
        console.log(`[DevicePairing] 生成配对令牌: ${requestId}`);
        this.emit('pairing-request-created', request);
        return {
            token,
            expiresAt,
            requestId
        };
    }
    /**
     * 验证配对请求
     */
    async validatePairingRequest(token, deviceId) {
        this.ensureInitialized();
        if (!this.config.enabled) {
            return false;
        }
        // 查找匹配的请求
        for (const request of this.pendingRequestsCache.values()) {
            if (request.token === token && request.status === 'pending') {
                // 检查是否过期
                if (new Date() > request.expiresAt) {
                    request.status = 'expired';
                    await this.db.run('UPDATE pairing_requests SET status = ? WHERE request_id = ?', ['expired', request.requestId]);
                    console.log(`[DevicePairing] 配对令牌已过期: ${request.requestId}`);
                    return false;
                }
                return true;
            }
        }
        return false;
    }
    /**
     * 完成配对
     */
    async completePairing(token, deviceId) {
        this.ensureInitialized();
        if (!this.config.enabled) {
            throw new Error('Device pairing is disabled');
        }
        // 查找匹配的请求
        let matchedRequest;
        for (const request of this.pendingRequestsCache.values()) {
            if (request.token === token && request.status === 'approved') {
                matchedRequest = request;
                break;
            }
        }
        if (!matchedRequest) {
            throw new Error('Invalid or unapproved pairing token');
        }
        // 在事务中完成配对
        const pairedDevice = await this.db.transaction(async (tx) => {
            // 创建已配对设备
            const device = {
                deviceId: deviceId,
                name: matchedRequest.deviceName,
                type: matchedRequest.deviceType,
                platform: matchedRequest.devicePlatform,
                pairedAt: new Date(),
                lastSeen: new Date(),
                status: 'active'
            };
            // 保存到数据库
            await tx.run(`INSERT INTO paired_devices (device_id, name, type, platform, paired_at, last_seen, status)
         VALUES (?, ?, ?, ?, ?, ?, ?)`, [device.deviceId, device.name, device.type, device.platform, device.pairedAt.toISOString(), device.lastSeen.toISOString(), device.status]);
            // 删除配对请求
            await tx.run('DELETE FROM pairing_requests WHERE request_id = ?', [matchedRequest.requestId]);
            return device;
        });
        this.pairedDevicesCache.set(deviceId, pairedDevice);
        this.pendingRequestsCache.delete(matchedRequest.requestId);
        // 记录审计日志
        await this.logAuditEvent('device_paired', deviceId, matchedRequest.requestId, undefined, {
            deviceName: pairedDevice.name
        });
        console.log(`[DevicePairing] 设备配对成功: ${deviceId}`);
        this.emit('device-paired', pairedDevice);
        return pairedDevice;
    }
    /**
     * 获取已配对设备列表
     */
    async listPairedDevices() {
        this.ensureInitialized();
        return Array.from(this.pairedDevicesCache.values());
    }
    /**
     * 撤销设备
     */
    async revokeDevice(deviceId) {
        this.ensureInitialized();
        if (!this.config.enabled) {
            throw new Error('Device pairing is disabled');
        }
        const device = this.pairedDevicesCache.get(deviceId);
        if (!device) {
            throw new Error(`Device not found: ${deviceId}`);
        }
        // 更新数据库
        await this.db.run('UPDATE paired_devices SET status = ? WHERE device_id = ?', ['revoked', deviceId]);
        this.pairedDevicesCache.delete(deviceId);
        // 记录审计日志
        await this.logAuditEvent('device_revoked', deviceId, undefined, undefined, {
            deviceName: device.name
        });
        console.log(`[DevicePairing] 设备已撤销: ${deviceId}`);
        this.emit('device-revoked', deviceId);
    }
    /**
     * 批准配对请求（CLI）
     */
    async approvePairingRequest(requestId, approvedBy) {
        this.ensureInitialized();
        if (!this.config.enabled) {
            throw new Error('Device pairing is disabled');
        }
        const request = this.pendingRequestsCache.get(requestId);
        if (!request) {
            throw new Error(`Pairing request not found: ${requestId}`);
        }
        if (request.status !== 'pending') {
            throw new Error(`Pairing request is not pending: ${request.status}`);
        }
        // 检查是否过期
        if (new Date() > request.expiresAt) {
            request.status = 'expired';
            await this.db.run('UPDATE pairing_requests SET status = ? WHERE request_id = ?', ['expired', requestId]);
            throw new Error('Pairing request has expired');
        }
        request.status = 'approved';
        request.approvedBy = approvedBy;
        request.approvedAt = new Date();
        // 更新数据库
        await this.db.run('UPDATE pairing_requests SET status = ?, approved_by = ?, approved_at = ? WHERE request_id = ?', ['approved', approvedBy || null, new Date().toISOString(), requestId]);
        // 记录审计日志
        await this.logAuditEvent('request_approved', undefined, requestId, approvedBy, {
            deviceName: request.deviceName
        });
        console.log(`[DevicePairing] 配对请求已批准: ${requestId}`);
        this.emit('pairing-request-approved', request);
    }
    /**
     * 获取待处理的配对请求
     */
    async listPendingRequests() {
        this.ensureInitialized();
        return Array.from(this.pendingRequestsCache.values())
            .filter(req => req.status === 'pending');
    }
    /**
     * 获取服务状态
     */
    getStatus() {
        const devices = Array.from(this.pairedDevicesCache.values());
        const activeDevices = devices.filter(d => d.status === 'active').length;
        const inactiveDevices = devices.filter(d => d.status === 'inactive').length;
        const pendingRequests = Array.from(this.pendingRequestsCache.values())
            .filter(r => r.status === 'pending').length;
        const lastPairing = devices.reduce((latest, device) => {
            const deviceDate = new Date(device.pairedAt);
            return !latest || deviceDate > latest ? deviceDate : latest;
        }, undefined);
        return {
            totalDevices: this.pairedDevicesCache.size,
            activeDevices,
            inactiveDevices,
            pendingRequests,
            lastPairingTime: lastPairing
        };
    }
    /**
     * 关闭服务
     */
    async shutdown() {
        console.log('[DevicePairing] 关闭设备配对服务...');
        if (this.initialized) {
            await this.db.close();
            this.initialized = false;
        }
        this.pairedDevicesCache.clear();
        this.pendingRequestsCache.clear();
        this.removeAllListeners();
        console.log('[DevicePairing] 设备配对服务已关闭');
    }
    /**
     * 获取配对状态（用于缓存装饰器）
     */
    async getPairingStatus(deviceId) {
        this.ensureInitialized();
        const device = this.pairedDevicesCache.get(deviceId);
        if (!device) {
            return { paired: false, deviceId };
        }
        return {
            paired: true,
            deviceId: device.deviceId,
            name: device.name,
            type: device.type,
            platform: device.platform,
            status: device.status,
            pairedAt: device.pairedAt,
            lastSeen: device.lastSeen
        };
    }
    /**
     * 获取已配对设备列表（带用户ID参数，用于缓存装饰器）
     */
    async getPairedDevices(userId) {
        // 当前实现不区分用户，返回所有设备
        // 未来可以扩展为按用户过滤
        return this.listPairedDevices();
    }
    /**
     * 创建配对请求（用于缓存装饰器）
     */
    async createPairingRequest(deviceId, userId) {
        // 简化版本：生成令牌并返回请求ID
        const deviceInfo = {
            name: `Device-${deviceId}`,
            type: 'desktop',
            platform: 'unknown'
        };
        const token = await this.generatePairingToken(deviceInfo);
        return token.requestId;
    }
    /**
     * 获取配对请求详情（用于缓存装饰器）
     */
    async getPairingRequest(requestId) {
        this.ensureInitialized();
        return this.pendingRequestsCache.get(requestId) || null;
    }
    /**
     * 拒绝配对请求（用于缓存装饰器）
     */
    async rejectPairingRequest(requestId) {
        this.ensureInitialized();
        if (!this.config.enabled) {
            throw new Error('Device pairing is disabled');
        }
        const request = this.pendingRequestsCache.get(requestId);
        if (!request) {
            throw new Error(`Pairing request not found: ${requestId}`);
        }
        request.status = 'rejected';
        // 更新数据库
        await this.db.run('UPDATE pairing_requests SET status = ? WHERE request_id = ?', ['rejected', requestId]);
        this.pendingRequestsCache.delete(requestId);
        // 记录审计日志
        await this.logAuditEvent('request_rejected', undefined, requestId, undefined, {
            deviceName: request.deviceName
        });
        console.log(`[DevicePairing] 配对请求已拒绝: ${requestId}`);
        this.emit('pairing-request-rejected', request);
    }
    /**
     * 移除配对（用于缓存装饰器）
     */
    async removePairing(deviceId, userId) {
        // 当前实现不区分用户，直接撤销设备
        await this.revokeDevice(deviceId);
    }
    /**
     * 关闭服务（别名，用于缓存装饰器）
     */
    async close() {
        await this.shutdown();
    }
    // ========== 私有方法 ==========
    /**
     * 确保服务已初始化
     */
    ensureInitialized() {
        if (!this.initialized) {
            throw new Error('DevicePairingService not initialized');
        }
    }
    /**
     * 清理过期请求
     */
    async cleanupExpiredRequests() {
        const now = new Date();
        const expiredRequests = [];
        for (const [requestId, request] of this.pendingRequestsCache.entries()) {
            if (now > request.expiresAt && request.status === 'pending') {
                expiredRequests.push(requestId);
            }
        }
        // 批量更新过期请求
        for (const requestId of expiredRequests) {
            await this.db.run('UPDATE pairing_requests SET status = ? WHERE request_id = ?', ['expired', requestId]);
            this.pendingRequestsCache.delete(requestId);
            console.log(`[DevicePairing] 清理过期请求: ${requestId}`);
        }
    }
    /**
     * 生成令牌
     */
    generateToken() {
        return (0, crypto_1.randomUUID)().replace(/-/g, '');
    }
    /**
     * 记录审计日志
     */
    async logAuditEvent(eventType, deviceId, requestId, userId, details) {
        try {
            await this.db.run(`INSERT INTO pairing_audit_log (event_type, device_id, request_id, user_id, details)
         VALUES (?, ?, ?, ?, ?)`, [eventType, deviceId || null, requestId || null, userId || null, JSON.stringify(details || {})]);
        }
        catch (error) {
            console.error('[DevicePairing] 记录审计日志失败:', error);
        }
    }
}
exports.DevicePairingService = DevicePairingService;
exports.devicePairingService = new DevicePairingService({
    enabled: false,
    tokenExpiry: 3600,
    maxDevices: 10
});
//# sourceMappingURL=DevicePairingService.js.map