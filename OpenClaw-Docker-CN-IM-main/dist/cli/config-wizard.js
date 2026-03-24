#!/usr/bin/env node
"use strict";
/**
 * OpenClaw 配置向导
 * 交互式命令行配置工具
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConfigWizard = void 0;
const inquirer_1 = __importDefault(require("inquirer"));
const fs_extra_1 = __importDefault(require("fs-extra"));
const chalk_1 = __importDefault(require("chalk"));
class ConfigWizard {
    constructor(configPath = '/home/node/.openclaw/openclaw.json') {
        this.configPath = configPath;
    }
    async run() {
        console.log(chalk_1.default.blue.bold('\n🚀 OpenClaw 配置向导\n'));
        try {
            // 检查配置文件是否存在
            const configExists = await fs_extra_1.default.pathExists(this.configPath);
            if (configExists) {
                const { action } = await inquirer_1.default.prompt([
                    {
                        type: 'list',
                        name: 'action',
                        message: '配置文件已存在，请选择操作:',
                        choices: [
                            { name: '添加新提供商', value: 'add' },
                            { name: '修改现有提供商', value: 'edit' },
                            { name: '删除提供商', value: 'delete' },
                            { name: '查看配置', value: 'view' },
                            { name: '退出', value: 'exit' }
                        ]
                    }
                ]);
                switch (action) {
                    case 'add':
                        await this.addProvider();
                        break;
                    case 'edit':
                        await this.editProvider();
                        break;
                    case 'delete':
                        await this.deleteProvider();
                        break;
                    case 'view':
                        await this.viewConfig();
                        break;
                    case 'exit':
                        console.log(chalk_1.default.yellow('\n👋 再见！\n'));
                        return;
                }
            }
            else {
                console.log(chalk_1.default.yellow('⚠️  配置文件不存在，将创建新配置\n'));
                await this.createNewConfig();
            }
            console.log(chalk_1.default.green.bold('\n✅ 配置完成！\n'));
            console.log(chalk_1.default.gray('提示: 重启 OpenClaw 服务以应用新配置\n'));
        }
        catch (error) {
            console.error(chalk_1.default.red(`\n❌ 配置失败: ${error.message || error}\n`));
            process.exit(1);
        }
    }
    async addProvider() {
        console.log(chalk_1.default.cyan('\n📝 添加新提供商\n'));
        const provider = await this.promptProviderConfig();
        const config = await fs_extra_1.default.readJson(this.configPath);
        // 确保结构存在
        if (!config.models)
            config.models = {};
        if (!config.models.providers)
            config.models.providers = {};
        // 检查是否已存在
        if (config.models.providers[provider.name]) {
            const { overwrite } = await inquirer_1.default.prompt([
                {
                    type: 'confirm',
                    name: 'overwrite',
                    message: `提供商 "${provider.name}" 已存在，是否覆盖？`,
                    default: false
                }
            ]);
            if (!overwrite) {
                console.log(chalk_1.default.yellow('\n⚠️  已取消\n'));
                return;
            }
        }
        // 添加提供商
        config.models.providers[provider.name] = {
            apiKey: provider.apiKey,
            baseUrl: provider.baseUrl,
            api: provider.protocol,
            models: [
                {
                    id: provider.modelId,
                    name: provider.modelId,
                    reasoning: false,
                    input: ['text', 'image'],
                    cost: {
                        input: 0,
                        output: 0,
                        cacheRead: 0,
                        cacheWrite: 0
                    },
                    contextWindow: provider.contextWindow,
                    maxTokens: provider.maxTokens
                }
            ]
        };
        // 保存配置
        await fs_extra_1.default.writeJson(this.configPath, config, { spaces: 2 });
        console.log(chalk_1.default.green(`\n✅ 提供商 "${provider.name}" 已添加\n`));
    }
    async editProvider() {
        const config = await fs_extra_1.default.readJson(this.configPath);
        const providers = Object.keys(config.models?.providers || {});
        if (providers.length === 0) {
            console.log(chalk_1.default.yellow('\n⚠️  没有配置的提供商\n'));
            return;
        }
        const { providerName } = await inquirer_1.default.prompt([
            {
                type: 'list',
                name: 'providerName',
                message: '选择要修改的提供商:',
                choices: providers
            }
        ]);
        const currentConfig = config.models.providers[providerName];
        console.log(chalk_1.default.cyan(`\n📝 修改提供商: ${providerName}\n`));
        console.log(chalk_1.default.gray('提示: 直接回车保持原值\n'));
        const answers = await inquirer_1.default.prompt([
            {
                type: 'input',
                name: 'apiKey',
                message: 'API Key:',
                default: currentConfig.apiKey
            },
            {
                type: 'input',
                name: 'baseUrl',
                message: 'Base URL:',
                default: currentConfig.baseUrl
            },
            {
                type: 'list',
                name: 'protocol',
                message: 'API 协议:',
                choices: [
                    { name: 'OpenAI Completions', value: 'openai-completions' },
                    { name: 'Anthropic Messages', value: 'anthropic-messages' }
                ],
                default: currentConfig.api
            }
        ]);
        // 更新配置
        config.models.providers[providerName] = {
            ...currentConfig,
            apiKey: answers.apiKey,
            baseUrl: answers.baseUrl,
            api: answers.protocol
        };
        // 保存配置
        await fs_extra_1.default.writeJson(this.configPath, config, { spaces: 2 });
        console.log(chalk_1.default.green(`\n✅ 提供商 "${providerName}" 已更新\n`));
    }
    async deleteProvider() {
        const config = await fs_extra_1.default.readJson(this.configPath);
        const providers = Object.keys(config.models?.providers || {}).filter(p => p !== 'default');
        if (providers.length === 0) {
            console.log(chalk_1.default.yellow('\n⚠️  没有可删除的提供商（default 不能删除）\n'));
            return;
        }
        const { providerName } = await inquirer_1.default.prompt([
            {
                type: 'list',
                name: 'providerName',
                message: '选择要删除的提供商:',
                choices: providers
            }
        ]);
        const { confirm } = await inquirer_1.default.prompt([
            {
                type: 'confirm',
                name: 'confirm',
                message: `确定要删除提供商 "${providerName}"？`,
                default: false
            }
        ]);
        if (!confirm) {
            console.log(chalk_1.default.yellow('\n⚠️  已取消\n'));
            return;
        }
        // 删除提供商
        delete config.models.providers[providerName];
        // 保存配置
        await fs_extra_1.default.writeJson(this.configPath, config, { spaces: 2 });
        console.log(chalk_1.default.green(`\n✅ 提供商 "${providerName}" 已删除\n`));
    }
    async viewConfig() {
        const config = await fs_extra_1.default.readJson(this.configPath);
        const providers = config.models?.providers || {};
        console.log(chalk_1.default.cyan('\n📋 当前配置:\n'));
        for (const [name, providerConfig] of Object.entries(providers)) {
            console.log(chalk_1.default.bold(`\n${name}:`));
            console.log(`  Base URL: ${providerConfig.baseUrl}`);
            console.log(`  协议: ${providerConfig.api}`);
            console.log(`  API Key: ${this.maskApiKey(providerConfig.apiKey)}`);
            console.log(`  模型数量: ${providerConfig.models?.length || 0}`);
        }
        console.log();
    }
    async createNewConfig() {
        console.log(chalk_1.default.cyan('📝 创建新配置\n'));
        const provider = await this.promptProviderConfig('default');
        const config = {
            meta: {
                lastTouchedVersion: '2026.3.8',
                lastTouchedAt: new Date().toISOString()
            },
            models: {
                mode: 'merge',
                providers: {
                    [provider.name]: {
                        apiKey: provider.apiKey,
                        baseUrl: provider.baseUrl,
                        api: provider.protocol,
                        models: [
                            {
                                id: provider.modelId,
                                name: provider.modelId,
                                reasoning: false,
                                input: ['text', 'image'],
                                cost: {
                                    input: 0,
                                    output: 0,
                                    cacheRead: 0,
                                    cacheWrite: 0
                                },
                                contextWindow: provider.contextWindow,
                                maxTokens: provider.maxTokens
                            }
                        ]
                    }
                }
            },
            agents: {
                defaults: {
                    model: {
                        primary: `${provider.name}/${provider.modelId}`
                    },
                    workspace: '/home/node/.openclaw/workspace'
                }
            }
        };
        // 保存配置
        await fs_extra_1.default.writeJson(this.configPath, config, { spaces: 2 });
        console.log(chalk_1.default.green('\n✅ 配置文件已创建\n'));
    }
    async promptProviderConfig(defaultName = '') {
        const answers = await inquirer_1.default.prompt([
            {
                type: 'input',
                name: 'name',
                message: '提供商名称:',
                default: defaultName || 'default',
                validate: (input) => {
                    if (!input || input.trim().length === 0) {
                        return '提供商名称不能为空';
                    }
                    if (!/^[a-z0-9-]+$/.test(input)) {
                        return '提供商名称只能包含小写字母、数字和连字符';
                    }
                    return true;
                }
            },
            {
                type: 'password',
                name: 'apiKey',
                message: 'API Key:',
                validate: (input) => {
                    if (!input || input.trim().length === 0) {
                        return 'API Key 不能为空';
                    }
                    return true;
                }
            },
            {
                type: 'input',
                name: 'baseUrl',
                message: 'Base URL:',
                default: 'http://localhost:3000/v1',
                validate: (input) => {
                    try {
                        new URL(input);
                        return true;
                    }
                    catch {
                        return '请输入有效的 URL';
                    }
                }
            },
            {
                type: 'list',
                name: 'protocol',
                message: 'API 协议:',
                choices: [
                    { name: 'OpenAI Completions (推荐)', value: 'openai-completions' },
                    { name: 'Anthropic Messages (Claude)', value: 'anthropic-messages' }
                ],
                default: 'openai-completions'
            },
            {
                type: 'input',
                name: 'modelId',
                message: '模型 ID:',
                default: 'gpt-4',
                validate: (input) => {
                    if (!input || input.trim().length === 0) {
                        return '模型 ID 不能为空';
                    }
                    return true;
                }
            },
            {
                type: 'number',
                name: 'contextWindow',
                message: '上下文窗口大小:',
                default: 200000,
                validate: (input) => {
                    if (input <= 0) {
                        return '上下文窗口必须大于 0';
                    }
                    return true;
                }
            },
            {
                type: 'number',
                name: 'maxTokens',
                message: '最大输出 Tokens:',
                default: 8192,
                validate: (input) => {
                    if (input <= 0) {
                        return '最大 Tokens 必须大于 0';
                    }
                    return true;
                }
            }
        ]);
        return answers;
    }
    maskApiKey(apiKey) {
        if (!apiKey)
            return '(未设置)';
        if (apiKey.length <= 8)
            return '***';
        return apiKey.substring(0, 4) + '...' + apiKey.substring(apiKey.length - 4);
    }
}
exports.ConfigWizard = ConfigWizard;
// 主程序
if (require.main === module) {
    const wizard = new ConfigWizard();
    wizard.run().catch((error) => {
        console.error(chalk_1.default.red(`\n❌ 错误: ${error.message}\n`));
        process.exit(1);
    });
}
//# sourceMappingURL=config-wizard.js.map