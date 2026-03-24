#!/usr/bin/env node
"use strict";
/**
 * 生成主密码工具
 * 用于生成和管理加密主密码
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const SecureStorage_1 = require("../security/SecureStorage");
const chalk_1 = __importDefault(require("chalk"));
const inquirer_1 = __importDefault(require("inquirer"));
async function main() {
    console.log(chalk_1.default.blue.bold('\n🔑 OpenClaw 主密码生成工具\n'));
    const { action } = await inquirer_1.default.prompt([
        {
            type: 'list',
            name: 'action',
            message: '请选择操作:',
            choices: [
                { name: '生成新的主密码', value: 'generate' },
                { name: '使用自定义主密码', value: 'custom' },
                { name: '退出', value: 'exit' }
            ]
        }
    ]);
    if (action === 'exit') {
        console.log(chalk_1.default.yellow('\n👋 再见！\n'));
        return;
    }
    let masterPassword;
    if (action === 'generate') {
        const { length } = await inquirer_1.default.prompt([
            {
                type: 'number',
                name: 'length',
                message: '密码长度:',
                default: 32,
                validate: (input) => {
                    if (input < 16) {
                        return '密码长度至少为 16';
                    }
                    return true;
                }
            }
        ]);
        masterPassword = SecureStorage_1.SecureStorage.generateMasterPassword(length);
        console.log(chalk_1.default.green(`\n✅ 已生成主密码:\n`));
        console.log(chalk_1.default.cyan(masterPassword));
    }
    else {
        const { password, confirm } = await inquirer_1.default.prompt([
            {
                type: 'password',
                name: 'password',
                message: '请输入主密码:',
                validate: (input) => {
                    if (input.length < 16) {
                        return '密码长度至少为 16';
                    }
                    return true;
                }
            },
            {
                type: 'password',
                name: 'confirm',
                message: '请再次输入主密码:',
                validate: (input, answers) => {
                    if (input !== answers.password) {
                        return '两次输入的密码不一致';
                    }
                    return true;
                }
            }
        ]);
        masterPassword = password;
    }
    // 询问是否保存到文件
    const { saveToFile } = await inquirer_1.default.prompt([
        {
            type: 'confirm',
            name: 'saveToFile',
            message: '是否保存到密钥文件？',
            default: true
        }
    ]);
    if (saveToFile) {
        try {
            await SecureStorage_1.SecureStorage.createMasterKeyFile(masterPassword);
            console.log(chalk_1.default.green('\n✅ 主密码已保存到 ~/.openclaw/.master.key\n'));
            console.log(chalk_1.default.yellow('⚠️  请妥善保管此文件，建议设置文件权限为 600\n'));
            console.log(chalk_1.default.gray('提示: chmod 600 ~/.openclaw/.master.key\n'));
        }
        catch (error) {
            console.error(chalk_1.default.red(`\n❌ 保存失败: ${error.message || error}\n`));
            process.exit(1);
        }
    }
    else {
        console.log(chalk_1.default.yellow('\n⚠️  主密码未保存，请手动设置环境变量:\n'));
        console.log(chalk_1.default.cyan(`export OPENCLAW_MASTER_PASSWORD="${masterPassword}"\n`));
    }
    console.log(chalk_1.default.green('✅ 完成！\n'));
}
if (require.main === module) {
    main().catch((error) => {
        console.error(chalk_1.default.red(`\n❌ 错误: ${error.message}\n`));
        process.exit(1);
    });
}
//# sourceMappingURL=generate-master-key.js.map