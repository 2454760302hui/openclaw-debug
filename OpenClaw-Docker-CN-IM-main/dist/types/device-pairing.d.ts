/**
 * 设备配对服务类型定义
 * Device Pairing Service Type Definitions
 */
/**
 * 设备信息
 */
export interface DeviceInfo {
    name: string;
    type: 'desktop' | 'mobile' | 'server';
    platform: string;
    metadata?: Record<string, any>;
}
/**
 * 配对令牌
 */
export interface PairingToken {
    token: string;
    expiresAt: Date;
    requestId: string;
}
/**
 * 已配对设备
 */
export interface PairedDevice {
    deviceId: string;
    name: string;
    type: 'desktop' | 'mobile' | 'server';
    platform: string;
    pairedAt: Date;
    lastSeen: Date;
    status: 'active' | 'inactive';
    metadata?: Record<string, any>;
}
/**
 * 配对请求
 */
export interface PairingRequest {
    requestId: string;
    deviceId?: string;
    userId?: string;
    deviceName: string;
    deviceType: 'desktop' | 'mobile' | 'server';
    devicePlatform: string;
    token: string;
    createdAt: Date;
    expiresAt: Date;
    status: 'pending' | 'approved' | 'rejected' | 'expired';
    approvedBy?: string;
    approvedAt?: Date;
}
/**
 * 审计日志事件类型
 */
export type PairingAuditEventType = 'request_created' | 'request_approved' | 'request_rejected' | 'device_paired' | 'device_revoked' | 'device_updated';
/**
 * 审计日志条目
 */
export interface PairingAuditLogEntry {
    id: number;
    timestamp: Date;
    eventType: PairingAuditEventType;
    deviceId?: string;
    requestId?: string;
    userId?: string;
    details?: Record<string, any>;
    ipAddress?: string;
}
/**
 * 设备配对服务配置
 */
export interface DevicePairingConfig {
    enabled: boolean;
    tokenExpiry: number;
    maxDevices: number;
    databasePath?: string;
}
/**
 * 设备配对服务状态
 */
export interface DevicePairingStatus {
    totalDevices: number;
    activeDevices: number;
    inactiveDevices: number;
    pendingRequests: number;
    lastPairingTime?: Date;
}
//# sourceMappingURL=device-pairing.d.ts.map