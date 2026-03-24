#!/usr/bin/env node
"use strict";
/**
 * OpenClaw 配置解密工具
 * 解密配置文件中的敏感信息
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.decryptConfig = main;
const fs_extra_1 = __importDefault(require("fs-extra"));
const path_1 = __importDefault(require("path"));
const chalk_1 = __importDefault(require("chalk"));
const SecureStorage_1 = require("../security/SecureStorage");
async function main() {
    console.log(chalk_1.default.blue.bold('\n🔓 OpenClaw 配置解密工具\n'));
    try {
        // 配置文件路径
        const configPath = process.env.CONFIG_PATH || path_1.default.join(process.env.HOME || '/home/node', '.openclaw', 'openclaw.json');
        // 检查配置文件是否存在
        if (!await fs_extra_1.default.pathExists(configPath)) {
            console.error(chalk_1.default.red(`\n❌ 配置文件不存在: ${configPath}\n`));
            process.exit(1);
        }
        console.log(chalk_1.default.gray(`正在读取配置文件: ${configPath}`));
        // 创建配置加密实例
        const configEncryption = new SecureStorage_1.ConfigEncryption();
        // 检查是否已加密
        const isEncrypted = await configEncryption.isEncrypted(configPath);
        if (!isEncrypted) {
            console.log(chalk_1.default.yellow('\n⚠️  配置文件未加密\n'));
            // 显示配置内容
            const config = await fs_extra_1.default.readJson(configPath);
            console.log(chalk_1.default.cyan('当前配置:'));
            console.log(JSON.stringify(config, null, 2));
            console.log();
            process.exit(0);
        }
        console.log(chalk_1.default.gray('正在解密敏感字段...'));
        // 解密配置
        const decryptedConfig = await configEncryption.decryptConfig(configPath);
        console.log(chalk_1.default.green('\n✅ 配置已解密\n'));
        // 统计解密的字段
        const sensitiveFields = ['apiKey', 'token', 'secret', 'password'];
        const decryptedFields = countDecryptedFields(decryptedConfig, sensitiveFields);
        console.log(chalk_1.default.cyan('解密的字段:'));
        for (const [field, count] of Object.entries(decryptedFields)) {
            if (count > 0) {
                console.log(chalk_1.default.gray(`  - ${field} (${count} 个)`));
            }
        }
        console.log();
        // 显示解密后的配置
        console.log(chalk_1.default.cyan('解密后的配置:'));
        console.log(JSON.stringify(decryptedConfig, null, 2));
        console.log();
        console.log(chalk_1.default.yellow('⚠️  注意: 解密后的配置仅用于查看，不会保存到文件'));
        console.log(chalk_1.default.gray('提示: 配置文件仍然保持加密状态\n'));
    }
    catch (error) {
        console.error(chalk_1.default.red(`\n❌ 解密失败: ${error.message || error}\n`));
        if (error.message?.includes('解密失败')) {
            console.log(chalk_1.default.yellow('可能的原因:'));
            console.log(chalk_1.default.gray('  1. 主密码不正确'));
            console.log(chalk_1.default.gray('  2. 配置文件已损坏'));
            console.log(chalk_1.default.gray('  3. 加密算法不匹配'));
            console.log();
            console.log(chalk_1.default.cyan('解决方案:'));
            console.log(chalk_1.default.gray('  1. 检查环境变量 OPENCLAW_MASTER_PASSWORD'));
            console.log(chalk_1.default.gray('  2. 检查密钥文件 ~/.openclaw/.master.key'));
            console.log(chalk_1.default.gray('  3. 如果密码丢失，需要重新配置\n'));
        }
        process.exit(1);
    }
}
/**
 * 统计解密的字段数量
 */
function countDecryptedFields(obj, fields) {
    const counts = {};
    for (const field of fields) {
        counts[field] = 0;
    }
    function traverse(obj) {
        if (typeof obj !== 'object' || obj === null) {
            return;
        }
        if (Array.isArray(obj)) {
            for (const item of obj) {
                traverse(item);
            }
            return;
        }
        for (const [key, value] of Object.entries(obj)) {
            if (fields.includes(key) && typeof value === 'string') {
                counts[key]++;
            }
            if (typeof value === 'object') {
                traverse(value);
            }
        }
    }
    traverse(obj);
    return counts;
}
// 主程序
if (require.main === module) {
    main().catch((error) => {
        console.error(chalk_1.default.red(`\n❌ 错误: ${error.message}\n`));
        process.exit(1);
    });
}
//# sourceMappingURL=decrypt-config.js.map