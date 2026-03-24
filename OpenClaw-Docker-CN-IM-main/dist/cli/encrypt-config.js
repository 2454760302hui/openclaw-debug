#!/usr/bin/env node
"use strict";
/**
 * 配置加密工具
 * 用于加密 openclaw.json 中的敏感信息
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const SecureStorage_1 = require("../security/SecureStorage");
const chalk_1 = __importDefault(require("chalk"));
const inquirer_1 = __importDefault(require("inquirer"));
async function main() {
    console.log(chalk_1.default.blue.bold('\n🔐 OpenClaw 配置加密工具\n'));
    const { configPath } = await inquirer_1.default.prompt([
        {
            type: 'input',
            name: 'configPath',
            message: '配置文件路径:',
            default: '/home/node/.openclaw/openclaw.json'
        }
    ]);
    const encryption = new SecureStorage_1.ConfigEncryption();
    // 检查是否已加密
    const isEncrypted = await encryption.isEncrypted(configPath);
    if (isEncrypted) {
        console.log(chalk_1.default.yellow('\n⚠️  配置文件已加密\n'));
        const { action } = await inquirer_1.default.prompt([
            {
                type: 'list',
                name: 'action',
                message: '请选择操作:',
                choices: [
                    { name: '解密配置', value: 'decrypt' },
                    { name: '重新加密', value: 'reencrypt' },
                    { name: '退出', value: 'exit' }
                ]
            }
        ]);
        if (action === 'exit') {
            console.log(chalk_1.default.yellow('\n👋 再见！\n'));
            return;
        }
        if (action === 'decrypt') {
            try {
                const decrypted = await encryption.decryptConfig(configPath);
                console.log(chalk_1.default.green('\n✅ 配置已解密\n'));
                console.log(JSON.stringify(decrypted, null, 2));
            }
            catch (error) {
                console.error(chalk_1.default.red(`\n❌ 解密失败: ${error.message}\n`));
                process.exit(1);
            }
            return;
        }
    }
    // 加密配置
    try {
        await encryption.encryptConfig(configPath);
        console.log(chalk_1.default.green('\n✅ 配置已加密\n'));
        console.log(chalk_1.default.gray('提示: 请妥善保管主密码，丢失将无法解密配置\n'));
    }
    catch (error) {
        console.error(chalk_1.default.red(`\n❌ 加密失败: ${error.message || error}\n`));
        process.exit(1);
    }
}
if (require.main === module) {
    main().catch((error) => {
        console.error(chalk_1.default.red(`\n❌ 错误: ${error.message || error}\n`));
        process.exit(1);
    });
}
//# sourceMappingURL=encrypt-config.js.map