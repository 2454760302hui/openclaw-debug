"use strict";
/**
 * OpenClaw 高级功能集成
 * Advanced Features Integration
 *
 * 这个文件实现了高级功能模块的注册、初始化、生命周期管理和启用/禁用控制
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
exports.initializeAdvancedFeatures = initializeAdvancedFeatures;
exports.shutdownAdvancedFeatures = shutdownAdvancedFeatures;
exports.getModuleRegistry = getModuleRegistry;
exports.getAllModuleStatus = getAllModuleStatus;
exports.getModuleStatus = getModuleStatus;
const http = __importStar(require("http"));
const ConfigManager_1 = require("./config/ConfigManager");
const PermissionManager_1 = require("./permissions/PermissionManager");
const PermissionManagerWithCache_1 = require("./permissions/PermissionManagerWithCache");
const DevicePairingService_1 = require("./device-pairing/DevicePairingService");
const DevicePairingServiceWithCache_1 = require("./device-pairing/DevicePairingServiceWithCache");
const VoiceWakeModule_1 = require("./voice-wake/VoiceWakeModule"); // MVP 版本 - 需要集成 Porcupine 以实现完整功能
const AgentCommunicationLayer_1 = require("./agent-communication/AgentCommunicationLayer");
const SSHControlModule_1 = require("./ssh-control/SSHControlModule");
const ClawHubClient_1 = require("./clawhub/ClawHubClient");
const ScreenRecorder_1 = require("./screen-recorder/ScreenRecorder");
const CameraAccessModule_1 = require("./camera-access/CameraAccessModule");
// Phase 2 imports
const TokenProxy_1 = require("./proxy/TokenProxy");
const TokenProxyServer_1 = require("./proxy/TokenProxyServer");
const WebSocketServer_1 = require("./websocket/WebSocketServer");
const MessageRouter_1 = require("./websocket/MessageRouter");
const CacheManager_1 = require("./cache/CacheManager");
// Admin Web Server
const AdminWebServer_1 = require("./admin-web/AdminWebServer");
const MetricsCollector_1 = require("./monitoring/MetricsCollector");
// ============================================================================
// 模块注册表
// ============================================================================
class ModuleRegistry {
    constructor() {
        this.modules = new Map();
        this.initializationOrder = [];
    }
    /**
     * 注册模块
     */
    register(module, order = 0) {
        this.modules.set(module.name, module);
        this.initializationOrder.push(module.name);
        // 修复排序逻辑：启用的模块排在前面（优先初始化）
        this.initializationOrder.sort((a, b) => {
            const moduleA = this.modules.get(a);
            const moduleB = this.modules.get(b);
            return (moduleB?.enabled ? 1 : 0) - (moduleA?.enabled ? 1 : 0);
        });
    }
    /**
     * 获取模块
     */
    get(name) {
        return this.modules.get(name);
    }
    /**
     * 获取所有模块
     */
    getAll() {
        return Array.from(this.modules.values());
    }
    /**
     * 获取启用的模块
     */
    getEnabled() {
        return Array.from(this.modules.values()).filter(m => m.enabled);
    }
    /**
     * 获取初始化顺序
     */
    getInitializationOrder() {
        return this.initializationOrder;
    }
}
// ============================================================================
// 模块包装器 - 为现有模块提供统一接口
// ============================================================================
/**
 * 权限管理器模块包装器
 */
class PermissionManagerModule {
    constructor(enabled) {
        this.name = 'PermissionManager';
        this.instance = null;
        this.initialized = false;
        this.running = false;
        this.enabled = enabled;
    }
    async initialize() {
        if (!this.enabled) {
            console.log(`[${this.name}] Module is disabled, skipping initialization`);
            return;
        }
        try {
            console.log(`[${this.name}] Initializing...`);
            const config = ConfigManager_1.configManager.getConfig();
            const permConfig = config.advancedFeatures?.permissionManager;
            if (!permConfig) {
                throw new Error('Permission Manager configuration not found');
            }
            // 先创建基础实例
            const baseInstance = new PermissionManager_1.PermissionManager(permConfig);
            await baseInstance.initialize();
            // 如果Redis可用，用缓存版本包装
            if (cacheManager) {
                console.log(`[${this.name}] Wrapping with cache support...`);
                this.instance = new PermissionManagerWithCache_1.PermissionManagerWithCache(baseInstance, cacheManager);
            }
            else {
                console.log(`[${this.name}] Using base implementation (Redis not available)...`);
                this.instance = baseInstance;
            }
            this.initialized = true;
            console.log(`[${this.name}] Initialized successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Initialization failed:`, error);
            throw error;
        }
    }
    async start() {
        if (!this.enabled || !this.initialized) {
            return;
        }
        try {
            console.log(`[${this.name}] Starting...`);
            this.running = true;
            console.log(`[${this.name}] Started successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Start failed:`, error);
            throw error;
        }
    }
    async stop() {
        if (!this.running) {
            return;
        }
        try {
            console.log(`[${this.name}] Stopping...`);
            if (this.instance) {
                await this.instance.close();
                this.instance = null;
            }
            this.running = false;
            this.initialized = false;
            console.log(`[${this.name}] Stopped successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Stop failed:`, error);
            throw error;
        }
    }
    getStatus() {
        return {
            name: this.name,
            enabled: this.enabled,
            initialized: this.initialized,
            running: this.running,
            lastError: this.lastError,
            lastErrorTime: this.lastErrorTime,
        };
    }
    getInstance() {
        return this.instance;
    }
}
/**
 * Token 代理模块包装器
 */
class TokenProxyModule {
    constructor(enabled) {
        this.name = 'TokenProxy';
        this.instance = null;
        this.initialized = false;
        this.running = false;
        this.enabled = enabled;
    }
    async initialize() {
        if (!this.enabled) {
            console.log(`[${this.name}] Module is disabled, skipping initialization`);
            return;
        }
        try {
            console.log(`[${this.name}] Initializing...`);
            const config = ConfigManager_1.configManager.getConfig();
            const tokenConfig = config.advancedFeatures?.tokenProxy;
            if (!tokenConfig) {
                throw new Error('Token Proxy configuration not found');
            }
            this.instance = new TokenProxy_1.TokenProxy(tokenConfig);
            await this.instance.initialize();
            this.initialized = true;
            console.log(`[${this.name}] Initialized successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Initialization failed:`, error);
            throw error;
        }
    }
    async start() {
        if (!this.enabled || !this.initialized) {
            return;
        }
        try {
            console.log(`[${this.name}] Starting...`);
            this.running = true;
            console.log(`[${this.name}] Started successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Start failed:`, error);
            throw error;
        }
    }
    async stop() {
        if (!this.running) {
            return;
        }
        try {
            console.log(`[${this.name}] Stopping...`);
            if (this.instance) {
                await this.instance.close();
                this.instance = null;
            }
            this.running = false;
            this.initialized = false;
            console.log(`[${this.name}] Stopped successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Stop failed:`, error);
            throw error;
        }
    }
    getStatus() {
        return {
            name: this.name,
            enabled: this.enabled,
            initialized: this.initialized,
            running: this.running,
            lastError: this.lastError,
            lastErrorTime: this.lastErrorTime,
        };
    }
    getInstance() {
        return this.instance;
    }
}
/**
 * 语音唤醒模块包装器
 */
class VoiceWakeModuleWrapper {
    constructor(enabled) {
        this.name = 'VoiceWake';
        this.initialized = false;
        this.running = false;
        this.enabled = enabled;
    }
    async initialize() {
        if (!this.enabled) {
            console.log(`[${this.name}] Module is disabled, skipping initialization`);
            return;
        }
        try {
            console.log(`[${this.name}] Initializing...`);
            const config = ConfigManager_1.configManager.getConfig();
            const voiceWakeConfig = config.advancedFeatures?.voiceWake;
            if (!voiceWakeConfig) {
                throw new Error('Voice Wake configuration not found');
            }
            await VoiceWakeModule_1.voiceWakeModule.initialize(voiceWakeConfig);
            this.initialized = true;
            console.log(`[${this.name}] Initialized successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Initialization failed:`, error);
            throw error;
        }
    }
    async start() {
        if (!this.enabled || !this.initialized) {
            return;
        }
        try {
            console.log(`[${this.name}] Starting...`);
            await VoiceWakeModule_1.voiceWakeModule.startListening();
            this.running = true;
            console.log(`[${this.name}] Started successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Start failed:`, error);
            throw error;
        }
    }
    async stop() {
        if (!this.running) {
            return;
        }
        try {
            console.log(`[${this.name}] Stopping...`);
            await VoiceWakeModule_1.voiceWakeModule.stopListening();
            this.running = false;
            this.initialized = false;
            console.log(`[${this.name}] Stopped successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Stop failed:`, error);
            throw error;
        }
    }
    getStatus() {
        const voiceWakeStatus = VoiceWakeModule_1.voiceWakeModule.getStatus();
        return {
            name: this.name,
            enabled: this.enabled,
            initialized: this.initialized,
            running: this.running,
            lastError: this.lastError,
            lastErrorTime: this.lastErrorTime,
            ...voiceWakeStatus
        };
    }
    getInstance() {
        return VoiceWakeModule_1.voiceWakeModule;
    }
}
/**
 * 设备配对服务模块包装器
 */
class DevicePairingModuleWrapper {
    constructor(enabled) {
        this.name = 'DevicePairing';
        this.instance = null;
        this.initialized = false;
        this.running = false;
        this.enabled = enabled;
    }
    async initialize() {
        if (!this.enabled) {
            console.log(`[${this.name}] Module is disabled, skipping initialization`);
            return;
        }
        try {
            console.log(`[${this.name}] Initializing...`);
            const config = ConfigManager_1.configManager.getConfig();
            const devicePairingConfig = config.advancedFeatures?.devicePairing;
            if (!devicePairingConfig) {
                throw new Error('Device Pairing configuration not found');
            }
            // 先创建基础实例
            const baseInstance = new DevicePairingService_1.DevicePairingService(devicePairingConfig);
            await baseInstance.initialize();
            // 如果Redis可用，用缓存版本包装
            if (cacheManager) {
                console.log(`[${this.name}] Wrapping with cache support...`);
                this.instance = new DevicePairingServiceWithCache_1.DevicePairingServiceWithCache(baseInstance, cacheManager);
            }
            else {
                console.log(`[${this.name}] Using base implementation (Redis not available)...`);
                this.instance = baseInstance;
            }
            this.initialized = true;
            console.log(`[${this.name}] Initialized successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Initialization failed:`, error);
            throw error;
        }
    }
    async start() {
        if (!this.enabled || !this.initialized) {
            return;
        }
        try {
            console.log(`[${this.name}] Starting...`);
            this.running = true;
            console.log(`[${this.name}] Started successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Start failed:`, error);
            throw error;
        }
    }
    async stop() {
        if (!this.running) {
            return;
        }
        try {
            console.log(`[${this.name}] Stopping...`);
            if (this.instance) {
                await this.instance.shutdown();
                this.instance = null;
            }
            this.running = false;
            this.initialized = false;
            console.log(`[${this.name}] Stopped successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Stop failed:`, error);
            throw error;
        }
    }
    getStatus() {
        const baseStatus = {
            name: this.name,
            enabled: this.enabled,
            initialized: this.initialized,
            running: this.running,
            lastError: this.lastError,
            lastErrorTime: this.lastErrorTime
        };
        if (this.instance) {
            const devicePairingStatus = this.instance.getStatus();
            return {
                ...baseStatus,
                ...devicePairingStatus
            };
        }
        return baseStatus;
    }
    getInstance() {
        return this.instance;
    }
}
/**
 * Agent 通信层模块包装器
 */
class AgentCommunicationModuleWrapper {
    constructor(enabled) {
        this.name = 'AgentCommunication';
        this.instance = null;
        this.initialized = false;
        this.running = false;
        this.enabled = enabled;
    }
    async initialize() {
        if (!this.enabled) {
            console.log(`[${this.name}] Module is disabled, skipping initialization`);
            return;
        }
        try {
            console.log(`[${this.name}] Initializing...`);
            const config = ConfigManager_1.configManager.getConfig();
            const agentCommConfig = config.advancedFeatures?.agentCommunication;
            if (!agentCommConfig) {
                throw new Error('Agent Communication configuration not found');
            }
            this.instance = new AgentCommunicationLayer_1.AgentCommunicationLayer(agentCommConfig);
            await this.instance.initialize();
            this.initialized = true;
            console.log(`[${this.name}] Initialized successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Initialization failed:`, error);
            throw error;
        }
    }
    async start() {
        if (!this.enabled || !this.initialized) {
            return;
        }
        try {
            console.log(`[${this.name}] Starting...`);
            this.running = true;
            console.log(`[${this.name}] Started successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Start failed:`, error);
            throw error;
        }
    }
    async stop() {
        if (!this.running) {
            return;
        }
        try {
            console.log(`[${this.name}] Stopping...`);
            if (this.instance) {
                await this.instance.shutdown();
                this.instance = null;
            }
            this.running = false;
            this.initialized = false;
            console.log(`[${this.name}] Stopped successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Stop failed:`, error);
            throw error;
        }
    }
    getStatus() {
        const baseStatus = {
            name: this.name,
            enabled: this.enabled,
            initialized: this.initialized,
            running: this.running,
            lastError: this.lastError,
            lastErrorTime: this.lastErrorTime
        };
        if (this.instance) {
            const agentCommStatus = this.instance.getStatus();
            return {
                ...baseStatus,
                ...agentCommStatus
            };
        }
        return baseStatus;
    }
    getInstance() {
        return this.instance;
    }
}
/**
 * SSH 控制模块包装器
 */
class SSHControlModuleWrapper {
    constructor(enabled) {
        this.name = 'SSHControl';
        this.instance = null;
        this.initialized = false;
        this.running = false;
        this.enabled = enabled;
    }
    async initialize() {
        if (!this.enabled) {
            console.log(`[${this.name}] Module is disabled, skipping initialization`);
            return;
        }
        try {
            console.log(`[${this.name}] Initializing...`);
            const config = ConfigManager_1.configManager.getConfig();
            const sshConfig = config.advancedFeatures?.sshControl;
            if (!sshConfig) {
                throw new Error('SSH Control configuration not found');
            }
            this.instance = new SSHControlModule_1.SSHControlModule(sshConfig);
            this.initialized = true;
            console.log(`[${this.name}] Initialized successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Initialization failed:`, error);
            throw error;
        }
    }
    async start() {
        if (!this.enabled || !this.initialized || !this.instance) {
            return;
        }
        try {
            console.log(`[${this.name}] Starting...`);
            await this.instance.start();
            this.running = true;
            console.log(`[${this.name}] Started successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Start failed:`, error);
            throw error;
        }
    }
    async stop() {
        if (!this.running || !this.instance) {
            return;
        }
        try {
            console.log(`[${this.name}] Stopping...`);
            await this.instance.stop();
            this.running = false;
            this.initialized = false;
            console.log(`[${this.name}] Stopped successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Stop failed:`, error);
            throw error;
        }
    }
    getStatus() {
        const baseStatus = {
            name: this.name,
            enabled: this.enabled,
            initialized: this.initialized,
            running: this.running,
            lastError: this.lastError,
            lastErrorTime: this.lastErrorTime
        };
        if (this.instance) {
            const sshStatus = this.instance.getStatus();
            return { ...baseStatus, ...sshStatus };
        }
        return baseStatus;
    }
    getInstance() {
        return this.instance;
    }
}
/**
 * ClawHub 客户端模块包装器
 */
class ClawHubModuleWrapper {
    constructor(enabled) {
        this.name = 'ClawHub';
        this.instance = null;
        this.initialized = false;
        this.running = false;
        this.enabled = enabled;
    }
    async initialize() {
        if (!this.enabled) {
            console.log(`[${this.name}] Module is disabled, skipping initialization`);
            return;
        }
        try {
            console.log(`[${this.name}] Initializing...`);
            const config = ConfigManager_1.configManager.getConfig();
            const clawHubConfig = config.advancedFeatures?.clawHub;
            if (!clawHubConfig) {
                throw new Error('ClawHub configuration not found');
            }
            this.instance = new ClawHubClient_1.ClawHubClient(clawHubConfig);
            await this.instance.initialize();
            this.initialized = true;
            console.log(`[${this.name}] Initialized successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Initialization failed:`, error);
            throw error;
        }
    }
    async start() {
        if (!this.enabled || !this.initialized) {
            return;
        }
        try {
            console.log(`[${this.name}] Starting...`);
            this.running = true;
            console.log(`[${this.name}] Started successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Start failed:`, error);
            throw error;
        }
    }
    async stop() {
        if (!this.running || !this.instance) {
            return;
        }
        try {
            console.log(`[${this.name}] Stopping...`);
            await this.instance.shutdown();
            this.instance = null;
            this.running = false;
            this.initialized = false;
            console.log(`[${this.name}] Stopped successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Stop failed:`, error);
            throw error;
        }
    }
    getStatus() {
        const baseStatus = {
            name: this.name,
            enabled: this.enabled,
            initialized: this.initialized,
            running: this.running,
            lastError: this.lastError,
            lastErrorTime: this.lastErrorTime
        };
        if (this.instance) {
            const clawHubStatus = this.instance.getStatus();
            return { ...baseStatus, ...clawHubStatus };
        }
        return baseStatus;
    }
    getInstance() {
        return this.instance;
    }
}
/**
 * 屏幕录制器模块包装器
 */
class ScreenRecorderModuleWrapper {
    constructor(enabled) {
        this.name = 'ScreenRecorder';
        this.instance = null;
        this.initialized = false;
        this.running = false;
        this.enabled = enabled;
    }
    async initialize() {
        if (!this.enabled) {
            console.log(`[${this.name}] Module is disabled, skipping initialization`);
            return;
        }
        try {
            console.log(`[${this.name}] Initializing...`);
            const config = ConfigManager_1.configManager.getConfig();
            const screenRecorderConfig = config.advancedFeatures?.screenRecorder;
            if (!screenRecorderConfig) {
                throw new Error('Screen Recorder configuration not found');
            }
            this.instance = new ScreenRecorder_1.ScreenRecorder(screenRecorderConfig);
            await this.instance.initialize();
            this.initialized = true;
            console.log(`[${this.name}] Initialized successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Initialization failed:`, error);
            throw error;
        }
    }
    async start() {
        if (!this.enabled || !this.initialized) {
            return;
        }
        try {
            console.log(`[${this.name}] Starting...`);
            this.running = true;
            console.log(`[${this.name}] Started successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Start failed:`, error);
            throw error;
        }
    }
    async stop() {
        if (!this.running || !this.instance) {
            return;
        }
        try {
            console.log(`[${this.name}] Stopping...`);
            await this.instance.shutdown();
            this.instance = null;
            this.running = false;
            this.initialized = false;
            console.log(`[${this.name}] Stopped successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Stop failed:`, error);
            throw error;
        }
    }
    getStatus() {
        const baseStatus = {
            name: this.name,
            enabled: this.enabled,
            initialized: this.initialized,
            running: this.running,
            lastError: this.lastError,
            lastErrorTime: this.lastErrorTime
        };
        if (this.instance) {
            const recorderStatus = this.instance.getStatus();
            return { ...baseStatus, ...recorderStatus };
        }
        return baseStatus;
    }
    getInstance() {
        return this.instance;
    }
}
/**
 * 摄像头访问模块包装器
 */
class CameraAccessModuleWrapper {
    constructor(enabled) {
        this.name = 'CameraAccess';
        this.instance = null;
        this.initialized = false;
        this.running = false;
        this.enabled = enabled;
    }
    async initialize() {
        if (!this.enabled) {
            console.log(`[${this.name}] Module is disabled, skipping initialization`);
            return;
        }
        try {
            console.log(`[${this.name}] Initializing...`);
            const config = ConfigManager_1.configManager.getConfig();
            const cameraConfig = config.advancedFeatures?.cameraAccess;
            if (!cameraConfig) {
                throw new Error('Camera Access configuration not found');
            }
            this.instance = new CameraAccessModule_1.CameraAccessModule(cameraConfig);
            await this.instance.initialize();
            this.initialized = true;
            console.log(`[${this.name}] Initialized successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Initialization failed:`, error);
            throw error;
        }
    }
    async start() {
        if (!this.enabled || !this.initialized) {
            return;
        }
        try {
            console.log(`[${this.name}] Starting...`);
            this.running = true;
            console.log(`[${this.name}] Started successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Start failed:`, error);
            throw error;
        }
    }
    async stop() {
        if (!this.running || !this.instance) {
            return;
        }
        try {
            console.log(`[${this.name}] Stopping...`);
            await this.instance.shutdown();
            this.instance = null;
            this.running = false;
            this.initialized = false;
            console.log(`[${this.name}] Stopped successfully`);
        }
        catch (error) {
            this.lastError = error instanceof Error ? error.message : String(error);
            this.lastErrorTime = new Date();
            console.error(`[${this.name}] Stop failed:`, error);
            throw error;
        }
    }
    getStatus() {
        const baseStatus = {
            name: this.name,
            enabled: this.enabled,
            initialized: this.initialized,
            running: this.running,
            lastError: this.lastError,
            lastErrorTime: this.lastErrorTime
        };
        if (this.instance) {
            const cameraStatus = this.instance.getStatus();
            return { ...baseStatus, ...cameraStatus };
        }
        return baseStatus;
    }
    getInstance() {
        return this.instance;
    }
}
/**
 * 占位符模块 - 用于未实现的功能
 */
class PlaceholderModule {
    constructor(name, enabled) {
        this.initialized = false;
        this.running = false;
        this.name = name;
        this.enabled = enabled;
    }
    async initialize() {
        if (!this.enabled) {
            console.log(`[${this.name}] Module is disabled, skipping initialization`);
            return;
        }
        console.log(`[${this.name}] Placeholder module initialized (not yet implemented)`);
        this.initialized = true;
    }
    async start() {
        if (!this.enabled || !this.initialized) {
            return;
        }
        console.log(`[${this.name}] Placeholder module started (not yet implemented)`);
        this.running = true;
    }
    async stop() {
        if (!this.running) {
            return;
        }
        console.log(`[${this.name}] Placeholder module stopped`);
        this.running = false;
        this.initialized = false;
    }
    getStatus() {
        return {
            name: this.name,
            enabled: this.enabled,
            initialized: this.initialized,
            running: this.running,
        };
    }
}
// ============================================================================
// 全局状态
// ============================================================================
const moduleRegistry = new ModuleRegistry();
let healthCheckServer = null;
let configWatcherActive = false;
// Phase 2 global instances
let cacheManager = null;
let messageRouter = null;
let webSocketServer = null;
let tokenProxyServer = null;
// ============================================================================
// 健康检查端点
// ============================================================================
/**
 * 健康检查端点处理器
 */
async function handleHealthCheck(_req, res) {
    try {
        const config = ConfigManager_1.configManager.getConfig();
        const healthStatus = {
            status: 'healthy',
            timestamp: new Date().toISOString(),
            services: {
                configManager: {
                    enabled: true,
                    status: 'healthy',
                    message: 'Configuration loaded successfully'
                }
            }
        };
        // 检查高级功能是否启用
        if (!config.advancedFeatures?.enabled) {
            healthStatus.services.advancedFeatures = {
                enabled: false,
                status: 'disabled',
                message: 'Advanced features are disabled'
            };
        }
        else {
            healthStatus.services.advancedFeatures = {
                enabled: true,
                status: 'healthy'
            };
            // 获取所有模块的状态
            const modules = moduleRegistry.getAll();
            for (const module of modules) {
                const status = module.getStatus();
                // 为 Token 代理添加额外的统计信息
                if (module.name === 'TokenProxy' && module instanceof TokenProxyModule) {
                    const instance = module.getInstance();
                    if (instance && status.running) {
                        const stats = instance.getStatistics();
                        const instancesStatus = await instance.getAllInstancesStatus();
                        const healthyInstances = instancesStatus.filter(i => i.status === 'healthy').length;
                        healthStatus.services[module.name] = {
                            enabled: status.enabled,
                            status: healthyInstances > 0 ? 'healthy' : 'unhealthy',
                            message: `${healthyInstances}/${instancesStatus.length} instances healthy`,
                            statistics: {
                                totalRequests: stats.totalRequests,
                                successRate: stats.totalRequests > 0
                                    ? (stats.successfulRequests / stats.totalRequests * 100).toFixed(2) + '%'
                                    : 'N/A',
                                averageResponseTime: stats.averageResponseTime.toFixed(2) + 'ms',
                                healthyInstances: healthyInstances,
                                totalInstances: instancesStatus.length
                            }
                        };
                    }
                    else {
                        healthStatus.services[module.name] = {
                            enabled: status.enabled,
                            status: status.running ? 'healthy' : (status.enabled ? 'unhealthy' : 'disabled'),
                            message: status.lastError || 'Not running'
                        };
                    }
                }
                else {
                    healthStatus.services[module.name] = {
                        enabled: status.enabled,
                        status: status.running ? 'healthy' : (status.enabled ? 'unhealthy' : 'disabled'),
                        message: status.lastError || (status.running ? 'Running' : 'Not running')
                    };
                }
            }
        }
        // 确定整体健康状态
        const allServices = Object.values(healthStatus.services);
        const hasUnhealthy = allServices.some((s) => s.status === 'unhealthy');
        if (hasUnhealthy) {
            healthStatus.status = 'unhealthy';
        }
        // 返回响应
        const statusCode = healthStatus.status === 'healthy' ? 200 : 503;
        res.writeHead(statusCode, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(healthStatus, null, 2));
    }
    catch (error) {
        console.error('[HealthCheck] Error during health check:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        res.writeHead(503, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
            status: 'unhealthy',
            timestamp: new Date().toISOString(),
            error: errorMessage
        }, null, 2));
    }
}
/**
 * 启动健康检查 HTTP 服务器
 */
function startHealthCheckServer(port = 18791) {
    if (healthCheckServer) {
        console.log('[HealthCheck] Health check server already running');
        return;
    }
    healthCheckServer = http.createServer((req, res) => {
        if (req.url === '/health' && req.method === 'GET') {
            handleHealthCheck(req, res);
        }
        else {
            res.writeHead(404, { 'Content-Type': 'text/plain' });
            res.end('Not Found');
        }
    });
    healthCheckServer.listen(port, '0.0.0.0', () => {
        console.log(`[HealthCheck] Health check endpoint available at http://0.0.0.0:${port}/health`);
    });
}
/**
 * 停止健康检查服务器
 */
function stopHealthCheckServer() {
    if (healthCheckServer) {
        healthCheckServer.close(() => {
            console.log('[HealthCheck] Health check server stopped');
        });
        healthCheckServer = null;
    }
}
// ============================================================================
// 模块初始化和生命周期管理
// ============================================================================
/**
 * 注册所有高级功能模块
 */
function registerModules(config) {
    console.log('[AdvancedFeatures] Registering modules...');
    // 1. 权限管理器（前置依赖）
    const permissionManagerModule = new PermissionManagerModule(config.advancedFeatures?.permissionManager?.enabled || false);
    moduleRegistry.register(permissionManagerModule);
    // 2. Token 代理
    const tokenProxyModule = new TokenProxyModule(config.advancedFeatures?.tokenProxy?.enabled || false);
    moduleRegistry.register(tokenProxyModule);
    // 3. 语音唤醒模块
    const voiceWakeModuleWrapper = new VoiceWakeModuleWrapper(config.advancedFeatures?.voiceWake?.enabled || false);
    moduleRegistry.register(voiceWakeModuleWrapper);
    // 4. 设备配对服务
    const devicePairingModuleWrapper = new DevicePairingModuleWrapper(config.advancedFeatures?.devicePairing?.enabled || false);
    moduleRegistry.register(devicePairingModuleWrapper);
    // 5. SSH 控制模块
    const sshControlModuleWrapper = new SSHControlModuleWrapper(config.advancedFeatures?.sshControl?.enabled || false);
    moduleRegistry.register(sshControlModuleWrapper);
    // 6. Agent 通信层
    const agentCommunicationModuleWrapper = new AgentCommunicationModuleWrapper(config.advancedFeatures?.agentCommunication?.enabled || false);
    moduleRegistry.register(agentCommunicationModuleWrapper);
    // 7. ClawHub 客户端
    const clawHubModuleWrapper = new ClawHubModuleWrapper(config.advancedFeatures?.clawHub?.enabled || false);
    moduleRegistry.register(clawHubModuleWrapper);
    // 8. 屏幕录制器
    const screenRecorderModuleWrapper = new ScreenRecorderModuleWrapper(config.advancedFeatures?.screenRecorder?.enabled || false);
    moduleRegistry.register(screenRecorderModuleWrapper);
    // 9. 摄像头访问模块
    const cameraAccessModuleWrapper = new CameraAccessModuleWrapper(config.advancedFeatures?.cameraAccess?.enabled || false);
    moduleRegistry.register(cameraAccessModuleWrapper);
    console.log(`[AdvancedFeatures] Registered ${moduleRegistry.getAll().length} modules`);
    console.log(`[AdvancedFeatures] Enabled modules: ${moduleRegistry.getEnabled().map(m => m.name).join(', ') || 'none'}`);
}
/**
 * 初始化所有高级功能模块
 */
async function initializeAdvancedFeatures() {
    console.log('[AdvancedFeatures] Initializing advanced features...');
    try {
        // 1. 加载配置
        const config = await ConfigManager_1.configManager.loadConfig();
        // 2. 启动健康检查服务器（始终启动，即使高级功能禁用）
        // 使用独立端口 18791 避免与 OpenClaw Gateway 主端口 18789 冲突
        const healthCheckPort = parseInt(process.env.HEALTH_CHECK_PORT || '18791', 10);
        startHealthCheckServer(healthCheckPort);
        // 检查高级功能是否启用
        if (!config.advancedFeatures?.enabled) {
            console.log('[AdvancedFeatures] Advanced features are disabled');
            return;
        }
        console.log('[AdvancedFeatures] Advanced features are enabled');
        // 3. 注册所有模块
        registerModules(config);
        // 4. 初始化所有启用的模块
        const enabledModules = moduleRegistry.getEnabled();
        console.log(`[AdvancedFeatures] Initializing ${enabledModules.length} enabled modules...`);
        for (const module of enabledModules) {
            try {
                await module.initialize();
            }
            catch (error) {
                console.error(`[AdvancedFeatures] Failed to initialize ${module.name}:`, error);
                // 继续初始化其他模块，不中断整个流程
            }
        }
        // 5. 启动所有初始化成功的模块
        console.log('[AdvancedFeatures] Starting modules...');
        for (const module of enabledModules) {
            try {
                const status = module.getStatus();
                if (status.initialized) {
                    await module.start();
                }
            }
            catch (error) {
                console.error(`[AdvancedFeatures] Failed to start ${module.name}:`, error);
            }
        }
        // 6. 初始化 Phase 2 服务 (Redis, WebSocket, TokenProxy)
        await initializePhase2Services(config);
        // 7. 启用配置热重载
        if (!configWatcherActive) {
            ConfigManager_1.configManager.watchConfig(async () => {
                console.log('[AdvancedFeatures] Configuration changed, reloading...');
                try {
                    await handleConfigReload();
                }
                catch (error) {
                    console.error('[AdvancedFeatures] Failed to handle config reload:', error);
                }
            });
            configWatcherActive = true;
        }
        // 8. 启动 Admin Web 管理界面
        const adminWebPort = parseInt(process.env.ADMIN_WEB_PORT || '3000', 10);
        const adminWebEnabled = process.env.ADMIN_WEB_ENABLED === 'true';
        if (adminWebEnabled) {
            try {
                console.log('[AdvancedFeatures] Starting Admin Web Server...');
                const metricsCollector = new MetricsCollector_1.MetricsCollector();
                const adminWebServer = (0, AdminWebServer_1.initializeAdminWebServer)(ConfigManager_1.configManager, metricsCollector, {
                    port: adminWebPort,
                    host: '0.0.0.0',
                    authEnabled: true,
                    defaultUsername: process.env.ADMIN_WEB_USERNAME || 'admin',
                    defaultPassword: process.env.ADMIN_WEB_PASSWORD || 'admin123',
                    sessionTimeout: parseInt(process.env.ADMIN_WEB_SESSION_TIMEOUT || '3600000', 10),
                });
                await adminWebServer.start();
                console.log(`[AdvancedFeatures] Admin Web Server started on port ${adminWebPort}`);
            }
            catch (error) {
                console.error('[AdvancedFeatures] Failed to start Admin Web Server:', error);
            }
        }
        console.log('[AdvancedFeatures] All advanced features initialized successfully');
    }
    catch (error) {
        console.error('[AdvancedFeatures] Failed to initialize advanced features:', error);
        throw error;
    }
}
/**
 * 处理配置热重载
 * 当配置文件变化时，重新加载配置并通知所有模块更新
 */
async function handleConfigReload() {
    console.log('[AdvancedFeatures] Starting configuration hot reload...');
    try {
        // 1. 重新加载配置
        const newConfig = await ConfigManager_1.configManager.loadConfig();
        console.log('[AdvancedFeatures] Configuration reloaded from file');
        // 2. 检查高级功能是否启用状态变化
        const wasEnabled = moduleRegistry.getEnabled().length > 0;
        const isNowEnabled = newConfig.advancedFeatures?.enabled || false;
        if (!isNowEnabled && wasEnabled) {
            console.log('[AdvancedFeatures] Advanced features disabled, shutting down all modules...');
            // 关闭所有模块
            const modules = moduleRegistry.getAll().reverse();
            for (const module of modules) {
                try {
                    const status = module.getStatus();
                    if (status.running || status.initialized) {
                        await module.stop();
                    }
                }
                catch (error) {
                    console.error(`[AdvancedFeatures] Error stopping ${module.name}:`, error);
                }
            }
            return;
        }
        if (isNowEnabled && !wasEnabled) {
            console.log('[AdvancedFeatures] Advanced features enabled, initializing modules...');
            // 重新初始化所有模块
            registerModules(newConfig);
            const enabledModules = moduleRegistry.getEnabled();
            for (const module of enabledModules) {
                try {
                    await module.initialize();
                }
                catch (error) {
                    console.error(`[AdvancedFeatures] Failed to initialize ${module.name}:`, error);
                }
            }
            for (const module of enabledModules) {
                try {
                    const status = module.getStatus();
                    if (status.initialized) {
                        await module.start();
                    }
                }
                catch (error) {
                    console.error(`[AdvancedFeatures] Failed to start ${module.name}:`, error);
                }
            }
            return;
        }
        // 3. 如果高级功能仍然启用，检查各模块的启用状态变化
        if (isNowEnabled) {
            console.log('[AdvancedFeatures] Checking module configuration changes...');
            const modules = moduleRegistry.getAll();
            for (const module of modules) {
                const oldStatus = module.getStatus();
                // 修复：将模块名从 PascalCase 转换为 camelCase 以匹配配置键
                const configKey = module.name.charAt(0).toLowerCase() + module.name.slice(1);
                const newModuleConfig = newConfig.advancedFeatures?.[configKey];
                const newEnabled = newModuleConfig?.enabled || false;
                if (oldStatus.enabled && !newEnabled) {
                    // 模块从启用变为禁用
                    console.log(`[AdvancedFeatures] Module ${module.name} disabled, stopping...`);
                    try {
                        await module.stop();
                    }
                    catch (error) {
                        console.error(`[AdvancedFeatures] Error stopping ${module.name}:`, error);
                    }
                }
                else if (!oldStatus.enabled && newEnabled) {
                    // 模块从禁用变为启用
                    console.log(`[AdvancedFeatures] Module ${module.name} enabled, initializing...`);
                    try {
                        await module.initialize();
                        const status = module.getStatus();
                        if (status.initialized) {
                            await module.start();
                        }
                    }
                    catch (error) {
                        console.error(`[AdvancedFeatures] Error initializing ${module.name}:`, error);
                    }
                }
                else if (oldStatus.enabled && newEnabled) {
                    // 模块配置可能变化，通知模块更新配置
                    console.log(`[AdvancedFeatures] Module ${module.name} configuration may have changed`);
                    // 对于特定模块，实现配置热更新
                    if (module instanceof PermissionManagerModule) {
                        const instance = module.getInstance();
                        if (instance) {
                            try {
                                console.log(`[AdvancedFeatures] Reloading ${module.name} configuration...`);
                                // PermissionManager 支持运行时更新配置
                                const permConfig = newConfig.advancedFeatures?.permissionManager;
                                if (permConfig) {
                                    // PermissionManager 实例已通过数据库持久化，配置更新会在下次重启时生效
                                    console.log(`[AdvancedFeatures] ${module.name} configuration updated (requires restart for full effect)`);
                                }
                            }
                            catch (error) {
                                console.error(`[AdvancedFeatures] Error updating ${module.name} configuration:`, error);
                            }
                        }
                    }
                    else if (module instanceof TokenProxyModule) {
                        const instance = module.getInstance();
                        if (instance) {
                            try {
                                console.log(`[AdvancedFeatures] Reloading ${module.name} configuration...`);
                                // TokenProxy 支持热重载实例配置
                                const tokenConfig = newConfig.advancedFeatures?.tokenProxy;
                                if (tokenConfig && tokenConfig.instances) {
                                    // 更新 Token 代理实例列表
                                    await instance.updateInstances(tokenConfig.instances);
                                    console.log(`[AdvancedFeatures] ${module.name} instances updated successfully`);
                                }
                            }
                            catch (error) {
                                console.error(`[AdvancedFeatures] Error updating ${module.name} configuration:`, error);
                            }
                        }
                    }
                }
            }
        }
        console.log('[AdvancedFeatures] Configuration hot reload completed successfully');
    }
    catch (error) {
        console.error('[AdvancedFeatures] Error during configuration hot reload:', error);
        throw error;
    }
}
// ============================================================================
// Phase 2 服务初始化
// ============================================================================
/**
 * 初始化 Phase 2 服务 (Redis 缓存、WebSocket 服务器、Token 代理)
 */
async function initializePhase2Services(config) {
    console.log('[AdvancedFeatures] Initializing Phase 2 services...');
    // 1. 初始化 Redis 缓存
    if (config.advancedFeatures?.redis?.enabled) {
        try {
            console.log('[AdvancedFeatures] Initializing CacheManager...');
            cacheManager = new CacheManager_1.CacheManager({
                host: config.advancedFeatures.redis.host || 'localhost',
                port: config.advancedFeatures.redis.port || 6379,
                password: config.advancedFeatures.redis.password || undefined,
                db: config.advancedFeatures.redis.db || 0,
                keyPrefix: config.advancedFeatures.redis.keyPrefix || 'openclaw:',
            });
            await cacheManager.initialize();
            console.log('[AdvancedFeatures] CacheManager initialized successfully');
        }
        catch (error) {
            console.error('[AdvancedFeatures] Failed to initialize CacheManager:', error);
            cacheManager = null;
        }
    }
    // 2. 初始化 MessageRouter
    if (config.advancedFeatures?.websocket?.enabled) {
        try {
            console.log('[AdvancedFeatures] Initializing MessageRouter...');
            messageRouter = new MessageRouter_1.MessageRouter();
            await messageRouter.initialize();
            console.log('[AdvancedFeatures] MessageRouter initialized successfully');
        }
        catch (error) {
            console.error('[AdvancedFeatures] Failed to initialize MessageRouter:', error);
            messageRouter = null;
        }
    }
    // 3. 初始化 WebSocket 服务器
    if (config.advancedFeatures?.websocket?.enabled) {
        try {
            console.log('[AdvancedFeatures] Initializing WebSocketServer...');
            webSocketServer = new WebSocketServer_1.WebSocketServer({
                port: config.advancedFeatures.websocket.port || 8081,
                heartbeatInterval: config.advancedFeatures.websocket.heartbeatInterval || 10000,
                heartbeatTimeout: config.advancedFeatures.websocket.heartbeatTimeout || 30000,
                maxMessageSize: config.advancedFeatures.websocket.maxMessageSize || 1048576,
            });
            await webSocketServer.initialize();
            await webSocketServer.start();
            console.log('[AdvancedFeatures] WebSocketServer started successfully');
        }
        catch (error) {
            console.error('[AdvancedFeatures] Failed to start WebSocketServer:', error);
            webSocketServer = null;
        }
    }
    // 4. 初始化 TokenProxyServer
    if (config.advancedFeatures?.tokenProxy?.enabled) {
        try {
            console.log('[AdvancedFeatures] Initializing TokenProxyServer...');
            tokenProxyServer = new TokenProxyServer_1.TokenProxyServer(config.advancedFeatures.tokenProxy.instances || [], {
                loadBalancing: config.advancedFeatures.tokenProxy.loadBalancing || 'round-robin',
                healthCheckInterval: config.advancedFeatures.tokenProxy.healthCheckInterval || 60,
                retryAttempts: config.advancedFeatures.tokenProxy.retryAttempts || 3,
                retryDelay: config.advancedFeatures.tokenProxy.retryDelay || 1000,
                fallbackToDirect: config.advancedFeatures.tokenProxy.fallbackToDirect ?? true,
                requestTimeout: config.advancedFeatures.tokenProxy.requestTimeout || 30000,
                maxRequestBodySize: config.advancedFeatures.tokenProxy.maxRequestBodySize || 10485760,
            });
            await tokenProxyServer.initialize();
            await tokenProxyServer.start();
            console.log('[AdvancedFeatures] TokenProxyServer started successfully');
        }
        catch (error) {
            console.error('[AdvancedFeatures] Failed to start TokenProxyServer:', error);
            tokenProxyServer = null;
        }
    }
    console.log('[AdvancedFeatures] Phase 2 services initialization complete');
}
/**
 * 关闭 Phase 2 服务
 */
async function shutdownPhase2Services() {
    console.log('[AdvancedFeatures] Shutting down Phase 2 services...');
    // 关闭 TokenProxyServer
    if (tokenProxyServer) {
        try {
            await tokenProxyServer.stop();
            console.log('[AdvancedFeatures] TokenProxyServer stopped');
        }
        catch (error) {
            console.error('[AdvancedFeatures] Error stopping TokenProxyServer:', error);
        }
        tokenProxyServer = null;
    }
    // 关闭 WebSocketServer
    if (webSocketServer) {
        try {
            await webSocketServer.stop();
            console.log('[AdvancedFeatures] WebSocketServer stopped');
        }
        catch (error) {
            console.error('[AdvancedFeatures] Error stopping WebSocketServer:', error);
        }
        webSocketServer = null;
    }
    // 关闭 MessageRouter
    if (messageRouter) {
        try {
            await messageRouter.shutdown();
            console.log('[AdvancedFeatures] MessageRouter stopped');
        }
        catch (error) {
            console.error('[AdvancedFeatures] Error stopping MessageRouter:', error);
        }
        messageRouter = null;
    }
    // 关闭 CacheManager
    if (cacheManager) {
        try {
            await cacheManager.shutdown();
            console.log('[AdvancedFeatures] CacheManager stopped');
        }
        catch (error) {
            console.error('[AdvancedFeatures] Error stopping CacheManager:', error);
        }
        cacheManager = null;
    }
    console.log('[AdvancedFeatures] Phase 2 services shutdown complete');
}
/**
 * 关闭所有高级功能模块
 * 实现优雅关闭机制，确保：
 * 1. 停止接受新请求
 * 2. 等待现有请求完成
 * 3. 关闭所有模块
 * 4. 保存状态和数据
 * 5. 关闭数据库连接
 * 6. 清理临时文件
 */
async function shutdownAdvancedFeatures(timeout = 30000) {
    console.log('[AdvancedFeatures] Initiating graceful shutdown...');
    const startTime = Date.now();
    try {
        // 创建超时 Promise
        const timeoutPromise = new Promise((_, reject) => {
            setTimeout(() => {
                reject(new Error(`Graceful shutdown timeout after ${timeout}ms`));
            }, timeout);
        });
        // 创建关闭 Promise
        const shutdownPromise = (async () => {
            // 1. 停止接受新请求 - 停止健康检查服务器
            console.log('[AdvancedFeatures] Stopping health check server...');
            stopHealthCheckServer();
            // 2. 关闭 Phase 2 服务
            console.log('[AdvancedFeatures] Shutting down Phase 2 services...');
            await shutdownPhase2Services();
            // 3. 停止所有模块（反向顺序）
            const modules = moduleRegistry.getAll().reverse();
            console.log(`[AdvancedFeatures] Stopping ${modules.length} modules...`);
            for (const module of modules) {
                try {
                    const status = module.getStatus();
                    if (status.running || status.initialized) {
                        await module.stop();
                    }
                }
                catch (error) {
                    console.error(`[AdvancedFeatures] Error stopping ${module.name}:`, error);
                }
            }
            // 3. 停止配置监听
            console.log('[AdvancedFeatures] Stopping configuration watcher...');
            ConfigManager_1.configManager.unwatchConfig();
            configWatcherActive = false;
            // 4. 保存配置状态（如果有未保存的更改）
            try {
                await ConfigManager_1.configManager.saveConfig();
                console.log('[AdvancedFeatures] Configuration saved');
            }
            catch (error) {
                console.warn('[AdvancedFeatures] Failed to save configuration:', error);
            }
            const elapsed = Date.now() - startTime;
            console.log(`[AdvancedFeatures] Graceful shutdown completed in ${elapsed}ms`);
        })();
        // 等待关闭完成或超时
        await Promise.race([shutdownPromise, timeoutPromise]);
    }
    catch (error) {
        const elapsed = Date.now() - startTime;
        if (error instanceof Error && error.message.includes('timeout')) {
            console.error(`[AdvancedFeatures] Graceful shutdown timeout after ${elapsed}ms, forcing shutdown...`);
            // 强制关闭所有模块
            try {
                stopHealthCheckServer();
                const modules = moduleRegistry.getAll();
                for (const module of modules) {
                    try {
                        const status = module.getStatus();
                        if (status.running || status.initialized) {
                            // 强制停止，不等待
                            module.stop().catch(e => console.error(`[AdvancedFeatures] Error force-stopping ${module.name}:`, e));
                        }
                    }
                    catch (forceError) {
                        console.error(`[AdvancedFeatures] Error during forced shutdown of ${module.name}:`, forceError);
                    }
                }
                ConfigManager_1.configManager.unwatchConfig();
                configWatcherActive = false;
            }
            catch (forceError) {
                console.error('[AdvancedFeatures] Error during forced shutdown:', forceError);
            }
        }
        else {
            console.error('[AdvancedFeatures] Error during graceful shutdown:', error);
        }
        throw error;
    }
}
// ============================================================================
// 导出模块管理接口
// ============================================================================
/**
 * 获取模块注册表（用于测试和诊断）
 */
function getModuleRegistry() {
    return moduleRegistry;
}
/**
 * 获取所有模块的状态
 */
function getAllModuleStatus() {
    return moduleRegistry.getAll().map(m => m.getStatus());
}
/**
 * 获取特定模块的状态
 */
function getModuleStatus(moduleName) {
    const module = moduleRegistry.get(moduleName);
    return module?.getStatus();
}
// 如果直接运行此文件，执行初始化
if (require.main === module) {
    initializeAdvancedFeatures()
        .then(() => {
        console.log('[AdvancedFeatures] Initialization complete');
    })
        .catch((error) => {
        console.error('[AdvancedFeatures] Initialization failed:', error);
        process.exit(1);
    });
    // 处理退出信号
    process.on('SIGINT', async () => {
        console.log('[AdvancedFeatures] Received SIGINT, shutting down...');
        try {
            await shutdownAdvancedFeatures(30000); // 30 秒超时
            process.exit(0);
        }
        catch (error) {
            console.error('[AdvancedFeatures] Shutdown failed:', error);
            process.exit(1);
        }
    });
    process.on('SIGTERM', async () => {
        console.log('[AdvancedFeatures] Received SIGTERM, shutting down...');
        try {
            await shutdownAdvancedFeatures(30000); // 30 秒超时
            process.exit(0);
        }
        catch (error) {
            console.error('[AdvancedFeatures] Shutdown failed:', error);
            process.exit(1);
        }
    });
}
//# sourceMappingURL=index.js.map