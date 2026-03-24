"use strict";
/**
 * 语音唤醒模块 (Voice Wake Module)
 *
 * 职责：监听音频输入，检测唤醒词并激活 OpenClaw Gateway
 *
 * 技术选型：
 * - 使用 Porcupine (Picovoice) 作为唤醒词检测引擎（支持中英文，离线运行）
 * - 使用 node-record-lpcm16 进行音频捕获
 * - 在 Docker 中通过 PulseAudio 或 ALSA 访问音频设备
 *
 * 注意：当前为 MVP 简化实现，使用占位符模拟核心功能
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.voiceWakeModule = exports.VoiceWakeModule = void 0;
const events_1 = require("events");
class VoiceWakeModule extends events_1.EventEmitter {
    constructor() {
        super();
        this.isListening = false;
        this.errorCount = 0;
        this.config = {
            enabled: false,
            wakeWord: 'OpenClaw',
            sensitivity: 'medium',
            language: 'zh-CN'
        };
    }
    /**
     * 初始化模块
     */
    async initialize(config) {
        console.log('[VoiceWake] 初始化语音唤醒模块...');
        this.config = { ...this.config, ...config };
        if (!this.config.enabled) {
            console.log('[VoiceWake] 语音唤醒功能已禁用');
            return;
        }
        try {
            // MVP 简化实现：检查音频设备可用性（占位符）
            await this.checkAudioDeviceAvailability();
            console.log('[VoiceWake] 语音唤醒模块初始化成功');
            console.log(`[VoiceWake] 唤醒词: ${this.config.wakeWord}`);
            console.log(`[VoiceWake] 灵敏度: ${this.config.sensitivity}`);
            console.log(`[VoiceWake] 语言: ${this.config.language}`);
        }
        catch (error) {
            this.errorCount++;
            console.error('[VoiceWake] 初始化失败:', error);
            throw error;
        }
    }
    /**
     * 启动监听
     */
    async startListening() {
        if (!this.config.enabled) {
            console.log('[VoiceWake] 语音唤醒功能未启用，跳过启动');
            return;
        }
        if (this.isListening) {
            console.log('[VoiceWake] 已在监听中');
            return;
        }
        try {
            console.log('[VoiceWake] 开始监听唤醒词...');
            // MVP 简化实现：模拟启动音频监听（占位符）
            await this.startAudioCapture();
            this.isListening = true;
            this.emit('listening-started');
            console.log('[VoiceWake] 监听已启动');
        }
        catch (error) {
            this.errorCount++;
            console.error('[VoiceWake] 启动监听失败:', error);
            throw error;
        }
    }
    /**
     * 停止监听
     */
    async stopListening() {
        if (!this.isListening) {
            console.log('[VoiceWake] 未在监听中');
            return;
        }
        try {
            console.log('[VoiceWake] 停止监听...');
            // MVP 简化实现：模拟停止音频监听（占位符）
            await this.stopAudioCapture();
            this.isListening = false;
            this.emit('listening-stopped');
            console.log('[VoiceWake] 监听已停止');
        }
        catch (error) {
            this.errorCount++;
            console.error('[VoiceWake] 停止监听失败:', error);
            throw error;
        }
    }
    /**
     * 设置唤醒回调
     */
    onWakeDetected(callback) {
        this.wakeCallback = callback;
        this.on('wake-detected', callback);
    }
    /**
     * 更新配置
     */
    async updateConfig(config) {
        console.log('[VoiceWake] 更新配置...');
        const wasListening = this.isListening;
        // 如果正在监听，先停止
        if (wasListening) {
            await this.stopListening();
        }
        // 更新配置
        this.config = { ...this.config, ...config };
        console.log('[VoiceWake] 配置已更新');
        // 如果之前在监听，重新启动
        if (wasListening && this.config.enabled) {
            await this.startListening();
        }
    }
    /**
     * 获取状态
     */
    getStatus() {
        return {
            isListening: this.isListening,
            lastWakeTime: this.lastWakeTime,
            errorCount: this.errorCount
        };
    }
    /**
     * 关闭模块
     */
    async shutdown() {
        console.log('[VoiceWake] 关闭语音唤醒模块...');
        if (this.isListening) {
            await this.stopListening();
        }
        this.removeAllListeners();
        console.log('[VoiceWake] 语音唤醒模块已关闭');
    }
    // ========== 私有方法（MVP 占位符实现） ==========
    /**
     * 检查音频设备可用性（占位符）
     */
    async checkAudioDeviceAvailability() {
        // MVP 简化实现：模拟检查音频设备
        // 实际实现需要：
        // 1. 检查 /dev/snd 设备是否存在
        // 2. 检查 PulseAudio/ALSA 是否可用
        // 3. 检查音频设备权限
        console.log('[VoiceWake] 检查音频设备可用性（占位符）');
        // 模拟异步操作
        await new Promise(resolve => setTimeout(resolve, 100));
    }
    /**
     * 启动音频捕获（占位符）
     */
    async startAudioCapture() {
        // MVP 简化实现：模拟启动音频捕获
        // 实际实现需要：
        // 1. 使用 node-record-lpcm16 捕获音频
        // 2. 初始化 Porcupine 唤醒词检测引擎
        // 3. 将音频流传递给 Porcupine 进行检测
        // 4. 监听唤醒词检测事件
        console.log('[VoiceWake] 启动音频捕获（占位符）');
        // 模拟异步操作
        await new Promise(resolve => setTimeout(resolve, 100));
        // MVP 简化实现：模拟唤醒词检测（仅用于测试）
        // 实际实现中，这应该由 Porcupine 引擎触发
        if (process.env.NODE_ENV === 'development') {
            this.simulateWakeDetection();
        }
    }
    /**
     * 停止音频捕获（占位符）
     */
    async stopAudioCapture() {
        // MVP 简化实现：模拟停止音频捕获
        // 实际实现需要：
        // 1. 停止音频流捕获
        // 2. 释放 Porcupine 引擎资源
        // 3. 清理事件监听器
        console.log('[VoiceWake] 停止音频捕获（占位符）');
        // 模拟异步操作
        await new Promise(resolve => setTimeout(resolve, 100));
    }
    /**
     * 模拟唤醒词检测（仅用于开发测试）
     */
    simulateWakeDetection() {
        // 仅在开发环境中模拟唤醒词检测
        // 每 30 秒触发一次唤醒事件（用于测试）
        const interval = setInterval(() => {
            if (!this.isListening) {
                clearInterval(interval);
                return;
            }
            console.log(`[VoiceWake] 检测到唤醒词: ${this.config.wakeWord}`);
            this.lastWakeTime = new Date();
            this.emit('wake-detected');
        }, 30000);
    }
}
exports.VoiceWakeModule = VoiceWakeModule;
// 导出单例实例
exports.voiceWakeModule = new VoiceWakeModule();
//# sourceMappingURL=VoiceWakeModule.js.map