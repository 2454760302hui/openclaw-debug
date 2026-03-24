#!/usr/bin/env node
"use strict";
/**
 * 配对请求批准 CLI 工具
 * Pairing Request Approval CLI Tool
 *
 * 用于批准设备配对请求
 * 需要管理员权限
 */
Object.defineProperty(exports, "__esModule", { value: true });
const DevicePairingService_1 = require("../device-pairing/DevicePairingService");
const ConfigManager_1 = require("../config/ConfigManager");
async function main() {
    const args = process.argv.slice(2);
    if (args.length === 0) {
        console.log('用法: approve-pairing <command> [options]');
        console.log('');
        console.log('命令:');
        console.log('  list              列出所有待处理的配对请求');
        console.log('  approve <id>      批准指定的配对请求');
        console.log('  reject <id>       拒绝指定的配对请求');
        console.log('  devices           列出所有已配对设备');
        console.log('  revoke <id>       撤销指定设备的配对');
        console.log('');
        console.log('示例:');
        console.log('  approve-pairing list');
        console.log('  approve-pairing approve abc123');
        console.log('  approve-pairing devices');
        process.exit(0);
    }
    const command = args[0];
    try {
        // 加载配置
        const config = await ConfigManager_1.configManager.loadConfig();
        const devicePairingConfig = config.advancedFeatures?.devicePairing;
        if (!devicePairingConfig?.enabled) {
            console.error('错误: 设备配对功能未启用');
            process.exit(1);
        }
        // 初始化服务
        await DevicePairingService_1.devicePairingService.initialize();
        switch (command) {
            case 'list':
                await listPendingRequests();
                break;
            case 'approve':
                if (args.length < 2) {
                    console.error('错误: 请指定请求 ID');
                    process.exit(1);
                }
                await approveRequest(args[1]);
                break;
            case 'reject':
                if (args.length < 2) {
                    console.error('错误: 请指定请求 ID');
                    process.exit(1);
                }
                console.log('拒绝功能尚未实现');
                break;
            case 'devices':
                await listDevices();
                break;
            case 'revoke':
                if (args.length < 2) {
                    console.error('错误: 请指定设备 ID');
                    process.exit(1);
                }
                await revokeDevice(args[1]);
                break;
            default:
                console.error(`错误: 未知命令 "${command}"`);
                process.exit(1);
        }
    }
    catch (error) {
        console.error('错误:', error instanceof Error ? error.message : String(error));
        process.exit(1);
    }
}
async function listPendingRequests() {
    const requests = await DevicePairingService_1.devicePairingService.listPendingRequests();
    if (requests.length === 0) {
        console.log('没有待处理的配对请求');
        return;
    }
    console.log(`待处理的配对请求 (${requests.length}):`);
    console.log('');
    for (const request of requests) {
        console.log(`请求 ID: ${request.requestId}`);
        console.log(`  设备名称: ${request.deviceName}`);
        console.log(`  设备类型: ${request.deviceType}`);
        console.log(`  平台: ${request.devicePlatform}`);
        console.log(`  创建时间: ${request.createdAt.toLocaleString()}`);
        console.log(`  过期时间: ${request.expiresAt.toLocaleString()}`);
        console.log('');
    }
}
async function approveRequest(requestId) {
    console.log(`批准配对请求: ${requestId}`);
    await DevicePairingService_1.devicePairingService.approvePairingRequest(requestId, 'admin');
    console.log('配对请求已批准');
}
async function listDevices() {
    const devices = await DevicePairingService_1.devicePairingService.listPairedDevices();
    if (devices.length === 0) {
        console.log('没有已配对设备');
        return;
    }
    console.log(`已配对设备 (${devices.length}):`);
    console.log('');
    for (const device of devices) {
        console.log(`设备 ID: ${device.deviceId}`);
        console.log(`  名称: ${device.name}`);
        console.log(`  类型: ${device.type}`);
        console.log(`  平台: ${device.platform}`);
        console.log(`  配对时间: ${device.pairedAt.toLocaleString()}`);
        console.log(`  最后在线: ${device.lastSeen.toLocaleString()}`);
        console.log(`  状态: ${device.status}`);
        console.log('');
    }
}
async function revokeDevice(deviceId) {
    console.log(`撤销设备: ${deviceId}`);
    await DevicePairingService_1.devicePairingService.revokeDevice(deviceId);
    console.log('设备已撤销');
}
main();
//# sourceMappingURL=approve-pairing.js.map