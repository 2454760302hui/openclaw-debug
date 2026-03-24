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
import { EventEmitter } from 'events';
export interface VoiceWakeConfig {
    enabled: boolean;
    wakeWord: string;
    sensitivity: 'low' | 'medium' | 'high';
    language: 'zh-CN' | 'en-US';
    audioDevice?: string;
}
export interface VoiceWakeStatus {
    isListening: boolean;
    lastWakeTime?: Date;
    errorCount: number;
}
export declare class VoiceWakeModule extends EventEmitter {
    private config;
    private isListening;
    private lastWakeTime?;
    private errorCount;
    private wakeCallback?;
    constructor();
    /**
     * 初始化模块
     */
    initialize(config: VoiceWakeConfig): Promise<void>;
    /**
     * 启动监听
     */
    startListening(): Promise<void>;
    /**
     * 停止监听
     */
    stopListening(): Promise<void>;
    /**
     * 设置唤醒回调
     */
    onWakeDetected(callback: () => void): void;
    /**
     * 更新配置
     */
    updateConfig(config: Partial<VoiceWakeConfig>): Promise<void>;
    /**
     * 获取状态
     */
    getStatus(): VoiceWakeStatus;
    /**
     * 关闭模块
     */
    shutdown(): Promise<void>;
    /**
     * 检查音频设备可用性（占位符）
     */
    private checkAudioDeviceAvailability;
    /**
     * 启动音频捕获（占位符）
     */
    private startAudioCapture;
    /**
     * 停止音频捕获（占位符）
     */
    private stopAudioCapture;
    /**
     * 模拟唤醒词检测（仅用于开发测试）
     */
    private simulateWakeDetection;
}
export declare const voiceWakeModule: VoiceWakeModule;
//# sourceMappingURL=VoiceWakeModule.d.ts.map