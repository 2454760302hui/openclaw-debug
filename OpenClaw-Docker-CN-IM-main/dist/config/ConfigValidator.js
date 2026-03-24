"use strict";
/**
 * 配置验证器
 *
 * 职责：
 * - 验证配置文件格式
 * - 检查必需配置项
 * - 验证配置值类型和范围
 * - 提供详细的错误信息
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.configValidator = exports.ConfigValidator = void 0;
const OpenClawError_1 = require("../errors/OpenClawError");
/**
 * 配置验证器
 */
class ConfigValidator {
    constructor() {
        this.rules = new Map();
        this.requiredPaths = new Set();
        this.initializeRules();
    }
    /**
     * 初始化验证规则
     */
    initializeRules() {
        // 基础配置验证规则
        this.addRule('meta', {
            type: 'object',
            properties: {
                lastTouchedVersion: { type: 'string', required: true },
                lastTouchedAt: { type: 'string', required: true }
            }
        });
        this.addRule('update', {
            type: 'object',
            properties: {
                checkOnStart: { type: 'boolean' }
            }
        });
        this.addRule('browser', {
            type: 'object',
            properties: {
                headless: { type: 'boolean' },
                noSandbox: { type: 'boolean' },
                defaultProfile: { type: 'string' },
                executablePath: { type: 'string' }
            }
        });
        // 模型配置验证
        this.addRule('models', {
            type: 'object',
            properties: {
                mode: { type: 'string', enum: ['merge', 'override', 'fallback'] }
            }
        });
        this.addRule('models.providers', {
            type: 'object',
            properties: {
                baseUrl: { type: 'string', required: true },
                apiKey: { type: 'string', required: true },
                api: { type: 'string', enum: ['openai-completions', 'anthropic-messages', 'google-vertex'] },
                models: {
                    type: 'array',
                    items: {
                        type: 'object',
                        properties: {
                            id: { type: 'string', required: true },
                            name: { type: 'string', required: true },
                            input: { type: 'array' },
                            cost: {
                                type: 'object',
                                properties: {
                                    input: { type: 'number' },
                                    output: { type: 'number' },
                                    cacheRead: { type: 'number' },
                                    cacheWrite: { type: 'number' }
                                }
                            },
                            contextWindow: { type: 'number' },
                            maxTokens: { type: 'number' }
                        }
                    }
                }
            }
        });
        // 网关配置验证
        this.addRule('gateway', {
            type: 'object',
            properties: {
                port: { type: 'number', required: true, min: 1, max: 65535 },
                mode: { type: 'string', enum: ['local', 'lan', 'wan'] },
                bind: { type: 'string' },
                controlUi: { type: 'object' },
                auth: {
                    type: 'object',
                    properties: {
                        mode: { type: 'string', enum: ['token', 'basic', 'oauth'] },
                        token: { type: 'string' }
                    }
                }
            }
        });
        // 高级功能配置验证
        this.addRule('advancedFeatures', {
            type: 'object',
            properties: {
                enabled: { type: 'boolean' }
            }
        });
        // Token 代理配置验证
        this.addRule('advancedFeatures.tokenProxy', {
            type: 'object',
            properties: {
                enabled: { type: 'boolean' },
                port: { type: 'number', min: 1, max: 65535 },
                instances: { type: 'array' },
                loadBalancing: { type: 'string', enum: ['round-robin', 'least-connections', 'weighted'] },
                healthCheckInterval: { type: 'number', min: 1 },
                retryAttempts: { type: 'number', min: 0 },
                retryDelay: { type: 'number', min: 0 },
                fallbackToDirect: { type: 'boolean' },
                requestTimeout: { type: 'number', min: 1000 },
                maxRequestBodySize: { type: 'number', min: 1024 }
            }
        });
        // WebSocket 配置验证
        this.addRule('advancedFeatures.websocket', {
            type: 'object',
            properties: {
                enabled: { type: 'boolean' },
                port: { type: 'number', min: 1, max: 65535 },
                heartbeatInterval: { type: 'number', min: 1000 },
                heartbeatTimeout: { type: 'number', min: 1000 },
                maxMessageSize: { type: 'number', min: 1024 },
                messageQueueSize: { type: 'number', min: 1 }
            }
        });
        // Redis 配置验证
        this.addRule('advancedFeatures.redis', {
            type: 'object',
            properties: {
                enabled: { type: 'boolean' },
                host: { type: 'string' },
                port: { type: 'number', min: 1, max: 65535 },
                password: { type: 'string' },
                db: { type: 'number', min: 0, max: 15 },
                keyPrefix: { type: 'string' },
                ttl: {
                    type: 'object',
                    properties: {
                        permission: { type: 'number', min: 60 },
                        devicePairing: { type: 'number', min: 60 },
                        default: { type: 'number', min: 60 }
                    }
                },
                pool: {
                    type: 'object',
                    properties: {
                        min: { type: 'number', min: 1 },
                        max: { type: 'number', min: 1 }
                    }
                }
            }
        });
        // 权限管理配置验证
        this.addRule('advancedFeatures.permissionManager', {
            type: 'object',
            properties: {
                enabled: { type: 'boolean' },
                defaultRole: { type: 'string' },
                auditLog: { type: 'boolean' }
            }
        });
        // 设备配对配置验证
        this.addRule('advancedFeatures.devicePairing', {
            type: 'object',
            properties: {
                enabled: { type: 'boolean' },
                tokenExpiry: { type: 'number', min: 60 },
                maxDevices: { type: 'number', min: 1 }
            }
        });
        // SSH 控制配置验证
        this.addRule('advancedFeatures.sshControl', {
            type: 'object',
            properties: {
                enabled: { type: 'boolean' },
                port: { type: 'number', min: 1, max: 65535 },
                authMethods: { type: 'array' },
                allowedIPs: { type: 'array' },
                sessionTimeout: { type: 'number', min: 60 },
                maxAuthAttempts: { type: 'number', min: 1 },
                banDuration: { type: 'number', min: 60 }
            }
        });
        // ClawHub 配置验证
        this.addRule('advancedFeatures.clawHub', {
            type: 'object',
            properties: {
                enabled: { type: 'boolean' },
                apiUrl: { type: 'string', pattern: /^https?:\/\// },
                autoUpdate: { type: 'boolean' },
                updateCheckInterval: { type: 'number', min: 3600 }
            }
        });
        // 屏幕录制配置验证
        this.addRule('advancedFeatures.screenRecorder', {
            type: 'object',
            properties: {
                enabled: { type: 'boolean' },
                format: { type: 'string', enum: ['mp4', 'avi', 'mkv'] },
                fps: { type: 'number', min: 1, max: 120 },
                quality: { type: 'string', enum: ['low', 'medium', 'high'] },
                outputDir: { type: 'string' }
            }
        });
        // 摄像头访问配置验证
        this.addRule('advancedFeatures.cameraAccess', {
            type: 'object',
            properties: {
                enabled: { type: 'boolean' },
                defaultResolution: { type: 'string' },
                defaultFormat: { type: 'string' }
            }
        });
        // 语音唤醒配置验证
        this.addRule('advancedFeatures.voiceWake', {
            type: 'object',
            properties: {
                enabled: { type: 'boolean' },
                wakeWord: { type: 'string' },
                sensitivity: { type: 'string', enum: ['low', 'medium', 'high'] },
                language: { type: 'string' }
            }
        });
        // Agent 通信配置验证
        this.addRule('advancedFeatures.agentCommunication', {
            type: 'object',
            properties: {
                enabled: { type: 'boolean' },
                maxMessageSize: { type: 'number', min: 1024 },
                encryption: { type: 'boolean' },
                offlineMessageRetention: { type: 'number', min: 3600 },
                heartbeatInterval: { type: 'number', min: 1 }
            }
        });
    }
    /**
     * 添加验证规则
     */
    addRule(path, rule) {
        this.rules.set(path, rule);
        if (rule.required) {
            this.requiredPaths.add(path);
        }
    }
    /**
     * 验证配置
     */
    validate(config) {
        const errors = [];
        const warnings = [];
        if (!config || typeof config !== 'object') {
            return {
                valid: false,
                errors: [{ path: '', message: 'Configuration must be a valid JSON object' }],
                warnings: []
            };
        }
        // 验证必需的配置项
        for (const requiredPath of this.requiredPaths) {
            const value = this.getValueByPath(config, requiredPath);
            if (value === undefined) {
                errors.push({
                    path: requiredPath,
                    message: `Required configuration path is missing: ${requiredPath}`
                });
            }
        }
        // 验证所有规则
        for (const [path, rule] of this.rules) {
            const value = this.getValueByPath(config, path);
            this.validateRule(path, rule, value, errors, warnings);
        }
        return {
            valid: errors.length === 0,
            errors,
            warnings
        };
    }
    /**
     * 验证单个规则
     */
    validateRule(path, rule, value, errors, warnings) {
        // 跳过未定义的非必需规则
        if (value === undefined && !rule.required) {
            return;
        }
        // 类型检查
        if (rule.type && value !== undefined) {
            const actualType = Array.isArray(value) ? 'array' : typeof value;
            if (actualType !== rule.type) {
                errors.push({
                    path,
                    message: `Expected type '${rule.type}' but got '${actualType}'`,
                    value
                });
                return; // 类型错误时跳过其他检查
            }
        }
        // 字符串验证
        if (rule.type === 'string' && typeof value === 'string') {
            if (rule.min !== undefined && value.length < rule.min) {
                errors.push({
                    path,
                    message: `String length must be at least ${rule.min}`,
                    value
                });
            }
            if (rule.max !== undefined && value.length > rule.max) {
                errors.push({
                    path,
                    message: `String length must be at most ${rule.max}`,
                    value
                });
            }
            if (rule.pattern && !rule.pattern.test(value)) {
                errors.push({
                    path,
                    message: `String does not match required pattern`,
                    value
                });
            }
        }
        // 数字验证
        if (rule.type === 'number' && typeof value === 'number') {
            if (rule.min !== undefined && value < rule.min) {
                errors.push({
                    path,
                    message: `Value must be at least ${rule.min}`,
                    value
                });
            }
            if (rule.max !== undefined && value > rule.max) {
                errors.push({
                    path,
                    message: `Value must be at most ${rule.max}`,
                    value
                });
            }
        }
        // 枚举验证
        if (rule.enum && !rule.enum.includes(value)) {
            errors.push({
                path,
                message: `Value must be one of: ${rule.enum.join(', ')}`,
                value
            });
        }
        // 数组验证
        if (rule.type === 'array' && Array.isArray(value) && rule.items) {
            value.forEach((item, index) => {
                const itemPath = `${path}[${index}]`;
                this.validateRule(itemPath, rule.items, item, errors, warnings);
            });
        }
        // 对象验证
        if (rule.type === 'object' && rule.properties && typeof value === 'object' && value !== null) {
            for (const [key, propRule] of Object.entries(rule.properties)) {
                const propPath = `${path}.${key}`;
                const propValue = value[key];
                this.validateRule(propPath, propRule, propValue, errors, warnings);
            }
        }
    }
    /**
     * 根据路径获取配置值
     */
    getValueByPath(obj, path) {
        const parts = path.split('.');
        let current = obj;
        for (const part of parts) {
            if (current === undefined || current === null) {
                return undefined;
            }
            // 处理数组索引
            const arrayMatch = part.match(/^(\w+)\[(\d+)\]$/);
            if (arrayMatch) {
                current = current[arrayMatch[1]];
                if (Array.isArray(current)) {
                    current = current[parseInt(arrayMatch[2])];
                }
                else {
                    return undefined;
                }
            }
            else {
                current = current[part];
            }
        }
        return current;
    }
    /**
     * 验证并返回结果，如果无效则抛出错误
     */
    validateOrThrow(config) {
        const result = this.validate(config);
        if (!result.valid) {
            const errorMessages = result.errors.map(e => `  - ${e.path}: ${e.message}`).join('\n');
            throw new OpenClawError_1.OpenClawError(`Configuration validation failed:\n${errorMessages}`, OpenClawError_1.ErrorCode.CONFIGURATION_ERROR, OpenClawError_1.ErrorSeverity.HIGH);
        }
        // 输出警告
        if (result.warnings.length > 0) {
            console.warn('[ConfigValidator] Configuration warnings:');
            result.warnings.forEach(w => {
                console.warn(`  - ${w.path}: ${w.message}${w.suggestion ? ` (${w.suggestion})` : ''}`);
            });
        }
    }
}
exports.ConfigValidator = ConfigValidator;
// 导出单例
exports.configValidator = new ConfigValidator();
//# sourceMappingURL=ConfigValidator.js.map