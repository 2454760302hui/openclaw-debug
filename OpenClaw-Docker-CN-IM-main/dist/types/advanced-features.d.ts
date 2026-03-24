/**
 * 高级功能配置类型定义
 * Advanced Features Configuration Types
 */
export interface VoiceWakeConfig {
    enabled: boolean;
    wakeWord: string;
    sensitivity: 'low' | 'medium' | 'high';
    language: 'zh-CN' | 'en-US';
    audioDevice?: string;
}
export interface DevicePairingConfig {
    enabled: boolean;
    tokenExpiry: number;
    maxDevices: number;
}
export interface SSHControlConfig {
    enabled: boolean;
    port: number;
    authMethods: ('publickey' | 'password')[];
    allowedIPs: string[];
    sessionTimeout: number;
    maxAuthAttempts: number;
    banDuration: number;
}
export interface AgentCommunicationConfig {
    enabled: boolean;
    maxMessageSize: number;
    encryption: boolean;
    offlineMessageRetention: number;
    heartbeatInterval: number;
}
export interface ClawHubConfig {
    enabled: boolean;
    apiUrl: string;
    apiKey?: string;
    autoUpdate: boolean;
    updateCheckInterval: number;
}
export interface ScreenRecorderConfig {
    enabled: boolean;
    format: 'mp4' | 'webm';
    fps: 15 | 30 | 60;
    quality: 'low' | 'medium' | 'high';
    outputDir: string;
}
export interface CameraAccessConfig {
    enabled: boolean;
    defaultResolution: string;
    defaultFormat: 'jpeg' | 'png';
}
export interface PermissionManagerConfig {
    enabled: boolean;
    defaultRole: string;
    auditLog: boolean;
}
export interface AIClientInstance {
    id: string;
    name: string;
    baseUrl: string;
    apiKey?: string;
    protocol: 'openai' | 'claude';
    priority: number;
    maxConcurrent?: number;
}
export interface TokenProxyConfig {
    enabled: boolean;
    port?: number;
    instances: AIClientInstance[];
    loadBalancing: 'round-robin' | 'random' | 'least-connections';
    healthCheckInterval: number;
    retryAttempts: number;
    retryDelay: number;
    fallbackToDirect: boolean;
    requestTimeout?: number;
    maxRequestBodySize?: number;
}
export interface WebSocketConfig {
    enabled: boolean;
    port?: number;
    heartbeatInterval: number;
    heartbeatTimeout: number;
    maxMessageSize: number;
    messageQueueSize?: number;
}
export interface RedisConfig {
    enabled: boolean;
    host: string;
    port: number;
    password?: string;
    db: number;
    keyPrefix: string;
    ttl?: {
        permission: number;
        devicePairing: number;
        default: number;
    };
    pool?: {
        min: number;
        max: number;
    };
}
export interface AdvancedFeaturesConfig {
    enabled: boolean;
    voiceWake?: VoiceWakeConfig;
    devicePairing?: DevicePairingConfig;
    sshControl?: SSHControlConfig;
    agentCommunication?: AgentCommunicationConfig;
    clawHub?: ClawHubConfig;
    screenRecorder?: ScreenRecorderConfig;
    cameraAccess?: CameraAccessConfig;
    permissionManager?: PermissionManagerConfig;
    tokenProxy?: TokenProxyConfig;
    websocket?: WebSocketConfig;
    redis?: RedisConfig;
}
export interface OpenClawConfig {
    meta: {
        lastTouchedVersion: string;
        lastTouchedAt: string;
    };
    update?: {
        checkOnStart: boolean;
    };
    browser?: any;
    models: any;
    agents: any;
    messages?: any;
    commands?: any;
    tools?: any;
    channels: any;
    gateway: any;
    plugins?: any;
    memory?: any;
    advancedFeatures?: AdvancedFeaturesConfig;
}
export declare const DEFAULT_ADVANCED_FEATURES_CONFIG: AdvancedFeaturesConfig;
//# sourceMappingURL=advanced-features.d.ts.map