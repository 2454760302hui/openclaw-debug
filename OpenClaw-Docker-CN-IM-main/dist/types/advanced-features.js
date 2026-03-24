"use strict";
/**
 * 高级功能配置类型定义
 * Advanced Features Configuration Types
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_ADVANCED_FEATURES_CONFIG = void 0;
// ============================================================================
// 默认配置值
// ============================================================================
exports.DEFAULT_ADVANCED_FEATURES_CONFIG = {
    enabled: false,
    voiceWake: {
        enabled: false,
        wakeWord: 'OpenClaw',
        sensitivity: 'medium',
        language: 'zh-CN',
    },
    devicePairing: {
        enabled: false,
        tokenExpiry: 86400, // 24 小时
        maxDevices: 10,
    },
    sshControl: {
        enabled: false,
        port: 2222,
        authMethods: ['publickey'],
        allowedIPs: [],
        sessionTimeout: 3600, // 1 小时
        maxAuthAttempts: 3,
        banDuration: 600, // 10 分钟
    },
    agentCommunication: {
        enabled: false,
        maxMessageSize: 10485760, // 10MB
        encryption: true,
        offlineMessageRetention: 604800, // 7 天
        heartbeatInterval: 30, // 30 秒
    },
    clawHub: {
        enabled: false,
        apiUrl: 'https://clawhub.openclaw.ai/api',
        autoUpdate: false,
        updateCheckInterval: 86400, // 24 小时
    },
    screenRecorder: {
        enabled: false,
        format: 'mp4',
        fps: 30,
        quality: 'medium',
        outputDir: '/home/node/.openclaw/recordings',
    },
    cameraAccess: {
        enabled: false,
        defaultResolution: '1280x720',
        defaultFormat: 'jpeg',
    },
    permissionManager: {
        enabled: false,
        defaultRole: 'guest',
        auditLog: true,
    },
    tokenProxy: {
        enabled: false,
        instances: [],
        loadBalancing: 'round-robin',
        healthCheckInterval: 60, // 60 秒
        retryAttempts: 3,
        retryDelay: 1000, // 1 秒
        fallbackToDirect: true,
    },
    websocket: {
        enabled: false,
        port: 8081,
        heartbeatInterval: 10000, // 10 秒
        heartbeatTimeout: 30000, // 30 秒
        maxMessageSize: 1048576, // 1MB
        messageQueueSize: 1000,
    },
    redis: {
        enabled: false,
        host: 'localhost',
        port: 6379,
        password: '',
        db: 0,
        keyPrefix: 'openclaw:',
        ttl: {
            permission: 300, // 5 分钟
            devicePairing: 600, // 10 分钟
            default: 3600, // 1 小时
        },
        pool: {
            min: 2,
            max: 10,
        },
    },
};
//# sourceMappingURL=advanced-features.js.map