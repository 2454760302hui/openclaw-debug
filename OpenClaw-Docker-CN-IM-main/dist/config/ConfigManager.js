"use strict";
/**
 * 配置管理器
 * Configuration Manager
 *
 * 负责加载、验证、热重载和管理 OpenClaw 配置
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
exports.configManager = exports.ConfigManager = void 0;
const fs = __importStar(require("fs"));
const advanced_features_1 = require("../types/advanced-features");
class ConfigManager {
    constructor(configPath = '/home/node/.openclaw/openclaw.json') {
        this.config = null;
        this.watchers = new Map();
        this.configPath = configPath;
    }
    /**
     * 加载配置文件
     */
    async loadConfig() {
        try {
            const configContent = fs.readFileSync(this.configPath, 'utf-8');
            const config = JSON.parse(configContent);
            // 如果配置中没有 advancedFeatures 字段，添加默认值
            if (!config.advancedFeatures) {
                config.advancedFeatures = advanced_features_1.DEFAULT_ADVANCED_FEATURES_CONFIG;
            }
            else {
                // 合并默认值，确保所有字段都存在
                config.advancedFeatures = this.mergeWithDefaults(config.advancedFeatures, advanced_features_1.DEFAULT_ADVANCED_FEATURES_CONFIG);
            }
            // 应用环境变量覆盖
            this.applyEnvironmentOverrides(config);
            this.config = config;
            return config;
        }
        catch (error) {
            throw new Error(`Failed to load config from ${this.configPath}: ${error.message}`);
        }
    }
    /**
     * 验证配置
     */
    validateConfig(config) {
        const errors = [];
        // 验证必需字段
        if (!config.meta) {
            errors.push('Missing required field: meta');
        }
        if (!config.models) {
            errors.push('Missing required field: models');
        }
        if (!config.agents) {
            errors.push('Missing required field: agents');
        }
        if (!config.channels) {
            errors.push('Missing required field: channels');
        }
        if (!config.gateway) {
            errors.push('Missing required field: gateway');
        }
        // 验证高级功能配置
        if (config.advancedFeatures) {
            const afErrors = this.validateAdvancedFeatures(config.advancedFeatures);
            errors.push(...afErrors);
        }
        return {
            valid: errors.length === 0,
            errors,
        };
    }
    /**
     * 验证高级功能配置
     */
    validateAdvancedFeatures(config) {
        const errors = [];
        // 验证语音唤醒配置
        if (config.voiceWake?.enabled) {
            if (!config.voiceWake.wakeWord || config.voiceWake.wakeWord.trim() === '') {
                errors.push('advancedFeatures.voiceWake.wakeWord cannot be empty');
            }
            if (!['low', 'medium', 'high'].includes(config.voiceWake.sensitivity)) {
                errors.push('advancedFeatures.voiceWake.sensitivity must be low, medium, or high');
            }
            if (!['zh-CN', 'en-US'].includes(config.voiceWake.language)) {
                errors.push('advancedFeatures.voiceWake.language must be zh-CN or en-US');
            }
        }
        // 验证 SSH 控制配置
        if (config.sshControl?.enabled) {
            if (config.sshControl.port < 1 || config.sshControl.port > 65535) {
                errors.push('advancedFeatures.sshControl.port must be between 1 and 65535');
            }
            if (config.sshControl.authMethods.length === 0) {
                errors.push('advancedFeatures.sshControl.authMethods cannot be empty');
            }
        }
        // 验证 Token 代理配置
        if (config.tokenProxy?.enabled) {
            if (config.tokenProxy.instances.length === 0) {
                errors.push('advancedFeatures.tokenProxy.instances cannot be empty when enabled');
            }
            config.tokenProxy.instances.forEach((instance, index) => {
                if (!instance.id || instance.id.trim() === '') {
                    errors.push(`advancedFeatures.tokenProxy.instances[${index}].id cannot be empty`);
                }
                if (!instance.baseUrl || instance.baseUrl.trim() === '') {
                    errors.push(`advancedFeatures.tokenProxy.instances[${index}].baseUrl cannot be empty`);
                }
                if (!['openai', 'claude'].includes(instance.protocol)) {
                    errors.push(`advancedFeatures.tokenProxy.instances[${index}].protocol must be openai or claude`);
                }
            });
        }
        return errors;
    }
    /**
     * 热重载配置
     */
    async reloadConfig() {
        console.log('[ConfigManager] Reloading configuration...');
        await this.loadConfig();
        console.log('[ConfigManager] Configuration reloaded successfully');
    }
    /**
     * 获取特定模块配置
     */
    getModuleConfig(moduleName) {
        if (!this.config) {
            throw new Error('Configuration not loaded. Call loadConfig() first.');
        }
        if (!this.config.advancedFeatures) {
            return {};
        }
        const moduleConfig = this.config.advancedFeatures[moduleName];
        return moduleConfig || {};
    }
    /**
     * 更新配置
     */
    async updateConfig(path, value) {
        if (!this.config) {
            throw new Error('Configuration not loaded. Call loadConfig() first.');
        }
        // 使用路径更新配置（例如：'advancedFeatures.voiceWake.enabled'）
        const keys = path.split('.');
        let current = this.config;
        for (let i = 0; i < keys.length - 1; i++) {
            if (!current[keys[i]]) {
                current[keys[i]] = {};
            }
            current = current[keys[i]];
        }
        current[keys[keys.length - 1]] = value;
        // 保存到文件
        await this.saveConfig();
    }
    /**
     * 批量更新配置 (用于 Admin Web)
     */
    async updateFullConfig(newConfig) {
        if (!this.config) {
            throw new Error('Configuration not loaded. Call loadConfig() first.');
        }
        // 合并新配置
        this.config = { ...this.config, ...newConfig };
        // 保存到文件
        await this.saveConfig();
    }
    /**
     * 保存配置到文件
     */
    async saveConfig() {
        if (!this.config) {
            throw new Error('No configuration to save');
        }
        const configContent = JSON.stringify(this.config, null, 2);
        fs.writeFileSync(this.configPath, configContent, 'utf-8');
        console.log('[ConfigManager] Configuration saved to', this.configPath);
    }
    /**
     * 合并配置与默认值
     */
    mergeWithDefaults(config, defaults) {
        const merged = { ...defaults };
        for (const key in config) {
            if (config.hasOwnProperty(key)) {
                const value = config[key];
                if (typeof value === 'object' && !Array.isArray(value) && value !== null) {
                    merged[key] = { ...defaults[key], ...value };
                }
                else {
                    merged[key] = value;
                }
            }
        }
        return merged;
    }
    /**
     * 应用环境变量覆盖
     */
    applyEnvironmentOverrides(config) {
        if (!config.advancedFeatures) {
            return;
        }
        // 语音唤醒
        if (process.env.VOICE_WAKE_ENABLED !== undefined) {
            config.advancedFeatures.voiceWake = config.advancedFeatures.voiceWake || advanced_features_1.DEFAULT_ADVANCED_FEATURES_CONFIG.voiceWake;
            config.advancedFeatures.voiceWake.enabled = process.env.VOICE_WAKE_ENABLED === 'true';
        }
        if (process.env.VOICE_WAKE_WORD) {
            config.advancedFeatures.voiceWake = config.advancedFeatures.voiceWake || advanced_features_1.DEFAULT_ADVANCED_FEATURES_CONFIG.voiceWake;
            config.advancedFeatures.voiceWake.wakeWord = process.env.VOICE_WAKE_WORD;
        }
        // SSH 控制
        if (process.env.SSH_CONTROL_ENABLED !== undefined) {
            config.advancedFeatures.sshControl = config.advancedFeatures.sshControl || advanced_features_1.DEFAULT_ADVANCED_FEATURES_CONFIG.sshControl;
            config.advancedFeatures.sshControl.enabled = process.env.SSH_CONTROL_ENABLED === 'true';
        }
        if (process.env.SSH_CONTROL_PORT) {
            config.advancedFeatures.sshControl = config.advancedFeatures.sshControl || advanced_features_1.DEFAULT_ADVANCED_FEATURES_CONFIG.sshControl;
            config.advancedFeatures.sshControl.port = parseInt(process.env.SSH_CONTROL_PORT, 10);
        }
        // Token 代理
        if (process.env.TOKEN_PROXY_ENABLED !== undefined) {
            config.advancedFeatures.tokenProxy = config.advancedFeatures.tokenProxy || advanced_features_1.DEFAULT_ADVANCED_FEATURES_CONFIG.tokenProxy;
            config.advancedFeatures.tokenProxy.enabled = process.env.TOKEN_PROXY_ENABLED === 'true';
        }
        if (process.env.TOKEN_PROXY_INSTANCES) {
            try {
                const instances = JSON.parse(process.env.TOKEN_PROXY_INSTANCES);
                config.advancedFeatures.tokenProxy = config.advancedFeatures.tokenProxy || advanced_features_1.DEFAULT_ADVANCED_FEATURES_CONFIG.tokenProxy;
                config.advancedFeatures.tokenProxy.instances = instances;
            }
            catch (error) {
                console.error('[ConfigManager] Failed to parse TOKEN_PROXY_INSTANCES:', error);
            }
        }
        // 权限管理
        if (process.env.PERMISSION_MANAGER_ENABLED !== undefined) {
            config.advancedFeatures.permissionManager = config.advancedFeatures.permissionManager || advanced_features_1.DEFAULT_ADVANCED_FEATURES_CONFIG.permissionManager;
            config.advancedFeatures.permissionManager.enabled = process.env.PERMISSION_MANAGER_ENABLED === 'true';
        }
        // WebSocket
        if (process.env.WEBSOCKET_ENABLED !== undefined) {
            config.advancedFeatures.websocket = config.advancedFeatures.websocket || advanced_features_1.DEFAULT_ADVANCED_FEATURES_CONFIG.websocket;
            config.advancedFeatures.websocket.enabled = process.env.WEBSOCKET_ENABLED === 'true';
        }
        if (process.env.WEBSOCKET_PORT) {
            config.advancedFeatures.websocket = config.advancedFeatures.websocket || advanced_features_1.DEFAULT_ADVANCED_FEATURES_CONFIG.websocket;
            config.advancedFeatures.websocket.port = parseInt(process.env.WEBSOCKET_PORT, 10);
        }
        // Redis
        if (process.env.REDIS_ENABLED !== undefined) {
            config.advancedFeatures.redis = config.advancedFeatures.redis || advanced_features_1.DEFAULT_ADVANCED_FEATURES_CONFIG.redis;
            config.advancedFeatures.redis.enabled = process.env.REDIS_ENABLED === 'true';
        }
        if (process.env.REDIS_HOST) {
            config.advancedFeatures.redis = config.advancedFeatures.redis || advanced_features_1.DEFAULT_ADVANCED_FEATURES_CONFIG.redis;
            config.advancedFeatures.redis.host = process.env.REDIS_HOST;
        }
        if (process.env.REDIS_PORT) {
            config.advancedFeatures.redis = config.advancedFeatures.redis || advanced_features_1.DEFAULT_ADVANCED_FEATURES_CONFIG.redis;
            config.advancedFeatures.redis.port = parseInt(process.env.REDIS_PORT, 10);
        }
        if (process.env.REDIS_PASSWORD) {
            config.advancedFeatures.redis = config.advancedFeatures.redis || advanced_features_1.DEFAULT_ADVANCED_FEATURES_CONFIG.redis;
            config.advancedFeatures.redis.password = process.env.REDIS_PASSWORD;
        }
        // 设备配对
        if (process.env.DEVICE_PAIRING_ENABLED !== undefined) {
            config.advancedFeatures.devicePairing = config.advancedFeatures.devicePairing || advanced_features_1.DEFAULT_ADVANCED_FEATURES_CONFIG.devicePairing;
            config.advancedFeatures.devicePairing.enabled = process.env.DEVICE_PAIRING_ENABLED === 'true';
        }
        // ClawHub
        if (process.env.CLAWHUB_ENABLED !== undefined) {
            config.advancedFeatures.clawHub = config.advancedFeatures.clawHub || advanced_features_1.DEFAULT_ADVANCED_FEATURES_CONFIG.clawHub;
            config.advancedFeatures.clawHub.enabled = process.env.CLAWHUB_ENABLED === 'true';
        }
        if (process.env.CLAWHUB_API_URL) {
            config.advancedFeatures.clawHub = config.advancedFeatures.clawHub || advanced_features_1.DEFAULT_ADVANCED_FEATURES_CONFIG.clawHub;
            config.advancedFeatures.clawHub.apiUrl = process.env.CLAWHUB_API_URL;
        }
        // 屏幕录制
        if (process.env.SCREEN_RECORDER_ENABLED !== undefined) {
            config.advancedFeatures.screenRecorder = config.advancedFeatures.screenRecorder || advanced_features_1.DEFAULT_ADVANCED_FEATURES_CONFIG.screenRecorder;
            config.advancedFeatures.screenRecorder.enabled = process.env.SCREEN_RECORDER_ENABLED === 'true';
        }
        // 摄像头访问
        if (process.env.CAMERA_ACCESS_ENABLED !== undefined) {
            config.advancedFeatures.cameraAccess = config.advancedFeatures.cameraAccess || advanced_features_1.DEFAULT_ADVANCED_FEATURES_CONFIG.cameraAccess;
            config.advancedFeatures.cameraAccess.enabled = process.env.CAMERA_ACCESS_ENABLED === 'true';
        }
        // Agent 通信
        if (process.env.AGENT_COMMUNICATION_ENABLED !== undefined) {
            config.advancedFeatures.agentCommunication = config.advancedFeatures.agentCommunication || advanced_features_1.DEFAULT_ADVANCED_FEATURES_CONFIG.agentCommunication;
            config.advancedFeatures.agentCommunication.enabled = process.env.AGENT_COMMUNICATION_ENABLED === 'true';
        }
    }
    /**
     * 监听配置文件变化（热重载）
     */
    watchConfig(callback) {
        if (this.watchers.has(this.configPath)) {
            return; // 已经在监听
        }
        const watcher = fs.watch(this.configPath, async (eventType) => {
            if (eventType === 'change') {
                try {
                    await this.reloadConfig();
                    callback();
                }
                catch (error) {
                    console.error('[ConfigManager] Failed to reload config:', error);
                }
            }
        });
        this.watchers.set(this.configPath, watcher);
        console.log('[ConfigManager] Watching config file for changes:', this.configPath);
    }
    /**
     * 停止监听配置文件
     */
    unwatchConfig() {
        const watcher = this.watchers.get(this.configPath);
        if (watcher) {
            watcher.close();
            this.watchers.delete(this.configPath);
            console.log('[ConfigManager] Stopped watching config file');
        }
    }
    /**
     * 获取当前配置
     */
    getConfig() {
        if (!this.config) {
            throw new Error('Configuration not loaded. Call loadConfig() first.');
        }
        return this.config;
    }
}
exports.ConfigManager = ConfigManager;
// 导出单例实例
exports.configManager = new ConfigManager();
//# sourceMappingURL=ConfigManager.js.map