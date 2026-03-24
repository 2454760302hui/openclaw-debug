"use strict";
/**
 * 配置管理命令
 * 通过 IM 机器人管理 OpenClaw 配置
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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConfigCommands = void 0;
const fs_extra_1 = __importDefault(require("fs-extra"));
const ConfigManager_1 = require("../config/ConfigManager");
const PermissionManager_1 = require("../permissions/PermissionManager");
class ConfigCommands {
    constructor(configPath = '/home/node/.openclaw/openclaw.json') {
        this.configPath = configPath;
        this.configManager = new ConfigManager_1.ConfigManager(configPath);
        this.permissionManager = new PermissionManager_1.PermissionManager({
            enabled: true,
            defaultRole: 'user',
            auditLog: true
        }, '/home/node/.openclaw/permissions.db');
    }
    async initialize() {
        await this.permissionManager.initialize();
    }
    /**
     * 设置 API Key
     * 用法: /setkey <provider> <api-key> <base-url> [protocol]
     */
    async setKey(ctx) {
        // 权限检查
        if (!ctx.user.isAdmin) {
            await ctx.reply('❌ 只有管理员可以配置 API Key');
            return;
        }
        const [provider, apiKey, baseUrl, protocol = 'openai-completions'] = ctx.args;
        if (!provider || !apiKey || !baseUrl) {
            await ctx.reply('❌ 参数不完整\n\n' +
                '用法: /setkey <provider> <api-key> <base-url> [protocol]\n\n' +
                '参数说明:\n' +
                '  provider: 提供商名称 (如 default, claude, gemini)\n' +
                '  api-key: API 密钥\n' +
                '  base-url: API 地址\n' +
                '  protocol: API 协议 (可选，默认 openai-completions)\n' +
                '    - openai-completions: OpenAI 协议\n' +
                '    - anthropic-messages: Claude 协议\n\n' +
                '示例:\n' +
                '  /setkey default sk-xxx... http://localhost:3000/v1\n' +
                '  /setkey claude sk-ant-xxx... http://localhost:3000 anthropic-messages');
            return;
        }
        try {
            // 读取配置
            const config = await fs_extra_1.default.readJson(this.configPath);
            // 确保 providers 存在
            if (!config.models)
                config.models = {};
            if (!config.models.providers)
                config.models.providers = {};
            // 更新提供商配置
            config.models.providers[provider] = {
                apiKey,
                baseUrl,
                api: protocol,
                models: config.models.providers[provider]?.models || []
            };
            // 保存配置
            await fs_extra_1.default.writeJson(this.configPath, config, { spaces: 2 });
            // 记录审计日志
            await this.permissionManager.logAudit('config:update', ctx.user.id, { provider, baseUrl, protocol, resource: `provider:${provider}`, result: 'success' });
            await ctx.reply('✅ API Key 已更新\n\n' +
                `提供商: ${provider}\n` +
                `Base URL: ${baseUrl}\n` +
                `协议: ${protocol}\n\n` +
                '配置已保存，重启服务后生效。');
        }
        catch (error) {
            await ctx.reply(`❌ 配置失败: ${error.message || error}`);
        }
    }
    /**
     * 查看 API Key 配置
     * 用法: /getkey [provider]
     */
    async getKey(ctx) {
        // 权限检查
        if (!ctx.user.isAdmin) {
            await ctx.reply('❌ 只有管理员可以查看配置');
            return;
        }
        const [provider] = ctx.args;
        try {
            const config = await fs_extra_1.default.readJson(this.configPath);
            const providers = config.models?.providers || {};
            if (provider) {
                // 查看特定提供商
                const providerConfig = providers[provider];
                if (!providerConfig) {
                    await ctx.reply(`❌ 提供商 "${provider}" 不存在`);
                    return;
                }
                await ctx.reply(`📋 提供商配置: ${provider}\n\n` +
                    `Base URL: ${providerConfig.baseUrl}\n` +
                    `API 协议: ${providerConfig.api}\n` +
                    `API Key: ${this.maskApiKey(providerConfig.apiKey)}\n` +
                    `模型数量: ${providerConfig.models?.length || 0}`);
            }
            else {
                // 列出所有提供商
                const providerList = Object.keys(providers);
                if (providerList.length === 0) {
                    await ctx.reply('📋 暂无配置的提供商');
                    return;
                }
                let message = '📋 已配置的提供商:\n\n';
                for (const name of providerList) {
                    const p = providers[name];
                    message += `• ${name}\n`;
                    message += `  Base URL: ${p.baseUrl}\n`;
                    message += `  协议: ${p.api}\n`;
                    message += `  API Key: ${this.maskApiKey(p.apiKey)}\n\n`;
                }
                await ctx.reply(message);
            }
        }
        catch (error) {
            await ctx.reply(`❌ 读取配置失败: ${error.message || error}`);
        }
    }
    /**
     * 测试 API Key 连接
     * 用法: /testkey <provider>
     */
    async testKey(ctx) {
        const [provider] = ctx.args;
        if (!provider) {
            await ctx.reply('❌ 请指定提供商名称\n\n用法: /testkey <provider>');
            return;
        }
        try {
            await ctx.reply(`🔄 正在测试 ${provider} 连接...`);
            const config = await fs_extra_1.default.readJson(this.configPath);
            const providerConfig = config.models?.providers?.[provider];
            if (!providerConfig) {
                await ctx.reply(`❌ 提供商 "${provider}" 不存在`);
                return;
            }
            // 测试连接
            const result = await this.testConnection(providerConfig);
            if (result.success) {
                await ctx.reply('✅ 连接测试成功\n\n' +
                    `提供商: ${provider}\n` +
                    `响应时间: ${result.latency}ms\n` +
                    '状态: 正常');
            }
            else {
                await ctx.reply('❌ 连接测试失败\n\n' +
                    `提供商: ${provider}\n` +
                    `错误: ${result.error}`);
            }
        }
        catch (error) {
            await ctx.reply(`❌ 测试失败: ${error.message || error}`);
        }
    }
    /**
     * 添加模型
     * 用法: /addmodel <provider> <model-id> [context-window] [max-tokens]
     */
    async addModel(ctx) {
        // 权限检查
        if (!ctx.user.isAdmin) {
            await ctx.reply('❌ 只有管理员可以添加模型');
            return;
        }
        const [provider, modelId, contextWindow = '200000', maxTokens = '8192'] = ctx.args;
        if (!provider || !modelId) {
            await ctx.reply('❌ 参数不完整\n\n' +
                '用法: /addmodel <provider> <model-id> [context-window] [max-tokens]\n\n' +
                '示例:\n' +
                '  /addmodel default gpt-4 128000 4096\n' +
                '  /addmodel claude claude-sonnet-4-5 200000 8192');
            return;
        }
        try {
            const config = await fs_extra_1.default.readJson(this.configPath);
            const providerConfig = config.models?.providers?.[provider];
            if (!providerConfig) {
                await ctx.reply(`❌ 提供商 "${provider}" 不存在，请先使用 /setkey 配置`);
                return;
            }
            // 确保 models 数组存在
            if (!providerConfig.models) {
                providerConfig.models = [];
            }
            // 检查模型是否已存在
            const existingModel = providerConfig.models.find((m) => m.id === modelId);
            if (existingModel) {
                await ctx.reply(`❌ 模型 "${modelId}" 已存在`);
                return;
            }
            // 添加模型
            providerConfig.models.push({
                id: modelId,
                name: modelId,
                reasoning: false,
                input: ['text', 'image'],
                cost: {
                    input: 0,
                    output: 0,
                    cacheRead: 0,
                    cacheWrite: 0
                },
                contextWindow: parseInt(contextWindow),
                maxTokens: parseInt(maxTokens)
            });
            // 保存配置
            await fs_extra_1.default.writeJson(this.configPath, config, { spaces: 2 });
            await ctx.reply('✅ 模型已添加\n\n' +
                `提供商: ${provider}\n` +
                `模型 ID: ${modelId}\n` +
                `上下文窗口: ${contextWindow}\n` +
                `最大 Tokens: ${maxTokens}\n\n` +
                '配置已保存，重启服务后生效。');
        }
        catch (error) {
            await ctx.reply(`❌ 添加模型失败: ${error.message || error}`);
        }
    }
    /**
     * 删除提供商
     * 用法: /delkey <provider>
     */
    async deleteKey(ctx) {
        // 权限检查
        if (!ctx.user.isAdmin) {
            await ctx.reply('❌ 只有管理员可以删除配置');
            return;
        }
        const [provider] = ctx.args;
        if (!provider) {
            await ctx.reply('❌ 请指定提供商名称\n\n用法: /delkey <provider>');
            return;
        }
        if (provider === 'default') {
            await ctx.reply('❌ 不能删除默认提供商');
            return;
        }
        try {
            const config = await fs_extra_1.default.readJson(this.configPath);
            if (!config.models?.providers?.[provider]) {
                await ctx.reply(`❌ 提供商 "${provider}" 不存在`);
                return;
            }
            // 删除提供商
            delete config.models.providers[provider];
            // 保存配置
            await fs_extra_1.default.writeJson(this.configPath, config, { spaces: 2 });
            // 记录审计日志
            await this.permissionManager.logAudit('config:delete', ctx.user.id, { provider, resource: `provider:${provider}`, result: 'success' });
            await ctx.reply(`✅ 提供商 "${provider}" 已删除\n\n` +
                '配置已保存，重启服务后生效。');
        }
        catch (error) {
            await ctx.reply(`❌ 删除失败: ${error.message || error}`);
        }
    }
    /**
     * 查看配置摘要
     * 用法: /config
     */
    async showConfig(ctx) {
        try {
            const config = await fs_extra_1.default.readJson(this.configPath);
            const providers = Object.keys(config.models?.providers || {});
            const channels = Object.keys(config.channels || {}).filter((ch) => config.channels[ch]?.enabled !== false);
            let message = '📋 OpenClaw 配置摘要\n\n';
            message += `🤖 AI 提供商: ${providers.length} 个\n`;
            message += `  ${providers.join(', ')}\n\n`;
            message += `💬 IM 渠道: ${channels.length} 个\n`;
            message += `  ${channels.join(', ')}\n\n`;
            message += `🔧 Gateway 端口: ${config.gateway?.port || 18789}\n`;
            message += `🔐 权限管理: ${config.advancedFeatures?.permissionManager?.enabled ? '已启用' : '已禁用'}\n`;
            message += `🔄 Token 代理: ${config.advancedFeatures?.tokenProxy?.enabled ? '已启用' : '已禁用'}\n\n`;
            message += `使用 /help config 查看配置命令帮助`;
            await ctx.reply(message);
        }
        catch (error) {
            await ctx.reply(`❌ 读取配置失败: ${error.message || error}`);
        }
    }
    /**
     * 帮助信息
     */
    async showHelp(ctx) {
        const helpMessage = '📚 配置管理命令帮助\n\n' +
            '🔑 API Key 管理:\n' +
            '  /setkey <provider> <api-key> <base-url> [protocol]\n' +
            '    设置 API Key\n' +
            '  \n' +
            '  /getkey [provider]\n' +
            '    查看 API Key 配置\n' +
            '  \n' +
            '  /testkey <provider>\n' +
            '    测试 API 连接\n' +
            '  \n' +
            '  /delkey <provider>\n' +
            '    删除提供商配置\n\n' +
            '🤖 模型管理:\n' +
            '  /addmodel <provider> <model-id> [context-window] [max-tokens]\n' +
            '    添加模型\n' +
            '  \n' +
            '  /listmodels [provider]\n' +
            '    列出模型\n\n' +
            '📋 配置查看:\n' +
            '  /config\n' +
            '    查看配置摘要\n' +
            '  \n' +
            '  /help config\n' +
            '    显示此帮助信息\n\n' +
            '💡 示例:\n' +
            '  /setkey default sk-xxx... http://localhost:3000/v1\n' +
            '  /testkey default\n' +
            '  /addmodel default gpt-4 128000 4096\n' +
            '  /config';
        await ctx.reply(helpMessage);
    }
    // 辅助方法
    maskApiKey(apiKey) {
        if (!apiKey)
            return '(未设置)';
        if (apiKey.length <= 8)
            return '***';
        return apiKey.substring(0, 4) + '...' + apiKey.substring(apiKey.length - 4);
    }
    async testConnection(providerConfig) {
        const startTime = Date.now();
        try {
            const fetch = (await Promise.resolve().then(() => __importStar(require('node-fetch')))).default;
            const url = providerConfig.baseUrl.replace(/\/v1$/, '') + '/models';
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${providerConfig.apiKey}`,
                    'Content-Type': 'application/json'
                },
                timeout: 10000
            });
            const latency = Date.now() - startTime;
            if (response.ok) {
                return { success: true, latency };
            }
            else {
                return {
                    success: false,
                    error: `HTTP ${response.status}: ${response.statusText}`
                };
            }
        }
        catch (error) {
            return {
                success: false,
                error: error.message || String(error)
            };
        }
    }
}
exports.ConfigCommands = ConfigCommands;
//# sourceMappingURL=ConfigCommands.js.map