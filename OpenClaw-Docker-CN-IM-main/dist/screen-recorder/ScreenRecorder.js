"use strict";
/**
 * 屏幕录制器 (Screen Recorder)
 * 支持真实屏幕录制功能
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
exports.screenRecorder = exports.ScreenRecorder = void 0;
const events_1 = require("events");
const crypto_1 = require("crypto");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const child_process_1 = require("child_process");
class ScreenRecorder extends events_1.EventEmitter {
    constructor(config) {
        super();
        this.activeRecordings = new Map();
        this.recordings = new Map();
        this.config = config;
    }
    async initialize() {
        if (!this.config.enabled) {
            console.log('[ScreenRecorder] 屏幕录制功能已禁用');
            return;
        }
        console.log('[ScreenRecorder] 初始化屏幕录制器...');
        // 确保输出目录存在
        if (!fs.existsSync(this.config.outputDir)) {
            fs.mkdirSync(this.config.outputDir, { recursive: true });
        }
        // 检查依赖
        await this.checkDependencies();
        console.log('[ScreenRecorder] 屏幕录制器初始化成功');
    }
    async startRecording(options = {}) {
        if (!this.config.enabled) {
            throw new Error('Screen recorder is disabled');
        }
        const recordingId = (0, crypto_1.randomUUID)();
        console.log(`[ScreenRecorder] 开始录制: ${recordingId}`);
        const filePath = path.join(this.config.outputDir, `${recordingId}.${this.config.format || 'mp4'}`);
        try {
            // 启动 ffmpeg 进程进行屏幕录制
            const process = await this.startFFmpegRecording(filePath, options);
            const recording = {
                recordingId,
                process,
                filePath,
                startTime: new Date(),
                state: 'recording',
                totalPausedDuration: 0,
                options
            };
            this.activeRecordings.set(recordingId, recording);
            this.emit('recording-started', recordingId);
            return recordingId;
        }
        catch (error) {
            console.error(`[ScreenRecorder] 启动录制失败: ${error}`);
            throw error;
        }
    }
    startFFmpegRecording(filePath, options) {
        return new Promise((resolve, reject) => {
            const args = this.buildFFmpegArgs(options, filePath);
            console.log(`[ScreenRecorder] 启动 ffmpeg: ffmpeg ${args.join(' ')}`);
            const ffmpeg = (0, child_process_1.spawn)('ffmpeg', args);
            ffmpeg.on('spawn', () => {
                resolve(ffmpeg);
            });
            ffmpeg.on('error', (error) => {
                reject(error);
            });
            ffmpeg.stderr.on('data', (data) => {
                // 忽略详细输出，只记录关键信息
                const output = data.toString();
                if (output.includes('frame=') || output.includes('time=')) {
                    // 录制进度信息
                }
            });
            ffmpeg.on('close', (code) => {
                if (code !== 0 && code !== 255) {
                    console.warn(`[ScreenRecorder] ffmpeg 退出码: ${code}`);
                }
            });
        });
    }
    buildFFmpegArgs(options, outputPath) {
        const args = [];
        const platform = process.platform;
        // 输入源配置
        if (platform === 'linux') {
            const display = process.env.DISPLAY || ':0';
            const x11GrabOptions = options.displayId !== undefined
                ? `${display}+${options.displayId},0`
                : display;
            args.push('-f', 'x11grab');
            args.push('-i', x11GrabOptions);
        }
        else if (platform === 'darwin') {
            args.push('-f', 'avfoundation');
            args.push('-i', '1'); // 默认屏幕
        }
        else if (platform === 'win32') {
            args.push('-f', 'gdigrab');
            args.push('-i', 'desktop');
        }
        // 裁剪区域
        if (options.cropArea) {
            args.push('-vf', `crop=${options.cropArea.width}:${options.cropArea.height}:${options.cropArea.x}:${options.cropArea.y}`);
        }
        // 视频编码配置
        const quality = options.quality || this.config.quality || 'medium';
        let preset = 'ultrafast';
        let crf = 23;
        switch (quality) {
            case 'low':
                preset = 'ultrafast';
                crf = 28;
                break;
            case 'medium':
                preset = 'superfast';
                crf = 23;
                break;
            case 'high':
                preset = 'veryfast';
                crf = 18;
                break;
        }
        args.push('-c:v', 'libx264');
        args.push('-preset', preset);
        args.push('-crf', crf.toString());
        // 帧率
        const fps = options.fps || this.config.fps || 30;
        args.push('-r', fps.toString());
        // 音频配置 (如果启用)
        if (options.audio) {
            if (platform === 'linux') {
                args.push('-f', 'pulse');
                args.push('-i', options.audioSource || 'default');
            }
            else if (platform === 'darwin') {
                args.push('-f', 'avfoundation');
                args.push('-i', '1:0'); // 屏幕:音频
            }
            args.push('-c:a', 'aac');
        }
        // 输出文件
        args.push('-y'); // 覆盖已存在的文件
        args.push(outputPath);
        return args;
    }
    async stopRecording(recordingId) {
        const recording = this.activeRecordings.get(recordingId);
        if (!recording) {
            throw new Error(`Recording not found: ${recordingId}`);
        }
        console.log(`[ScreenRecorder] 停止录制: ${recordingId}`);
        // 终止 ffmpeg 进程
        if (recording.process && !recording.process.killed) {
            recording.process.kill('SIGTERM');
            // 等待进程结束
            await new Promise(resolve => {
                recording.process.on('close', resolve);
                setTimeout(resolve, 2000); // 超时保护
            });
        }
        // 计算录制时长
        const endTime = new Date();
        let duration = endTime.getTime() - recording.startTime.getTime();
        if (recording.state === 'paused' && recording.pauseStartTime) {
            duration -= (recording.pauseStartTime.getTime() - recording.startTime.getTime());
        }
        // 获取文件大小
        let fileSize = 0;
        try {
            const stats = fs.statSync(recording.filePath);
            fileSize = stats.size;
        }
        catch {
            console.warn(`[ScreenRecorder] 无法获取文件大小: ${recording.filePath}`);
        }
        const result = {
            recordingId,
            filePath: recording.filePath,
            duration: Math.floor(duration / 1000),
            fileSize
        };
        const info = {
            recordingId,
            filePath: recording.filePath,
            createdAt: recording.startTime,
            duration: result.duration,
            fileSize: result.fileSize
        };
        this.recordings.set(recordingId, info);
        this.activeRecordings.delete(recordingId);
        this.emit('recording-stopped', result);
        return result;
    }
    async pauseRecording(recordingId) {
        const recording = this.activeRecordings.get(recordingId);
        if (!recording) {
            throw new Error(`Recording not found: ${recordingId}`);
        }
        if (recording.state !== 'recording') {
            throw new Error(`Cannot pause recording in state: ${recording.state}`);
        }
        console.log(`[ScreenRecorder] 暂停录制: ${recordingId}`);
        // 发送 SIGSTOP 信号暂停 ffmpeg 进程 (Unix only)
        if (recording.process && !recording.process.killed) {
            try {
                recording.process.kill('SIGSTOP');
            }
            catch (error) {
                // Windows 不支持 SIGSTOP，使用模拟暂停
                console.log('[ScreenRecorder] 平台不支持 SIGSTOP，使用模拟暂停');
            }
        }
        recording.state = 'paused';
        recording.pauseStartTime = new Date();
        this.emit('recording-paused', recordingId);
    }
    async resumeRecording(recordingId) {
        const recording = this.activeRecordings.get(recordingId);
        if (!recording) {
            throw new Error(`Recording not found: ${recordingId}`);
        }
        if (recording.state !== 'paused') {
            throw new Error(`Cannot resume recording in state: ${recording.state}`);
        }
        console.log(`[ScreenRecorder] 恢复录制: ${recordingId}`);
        // 发送 SIGCONT 信号恢复 ffmpeg 进程 (Unix only)
        if (recording.process && !recording.process.killed) {
            try {
                recording.process.kill('SIGCONT');
            }
            catch (error) {
                // Windows 不支持 SIGCONT，使用模拟恢复
                console.log('[ScreenRecorder] 平台不支持 SIGCONT，使用模拟恢复');
            }
        }
        if (recording.pauseStartTime) {
            recording.totalPausedDuration += Date.now() - recording.pauseStartTime.getTime();
            recording.pauseStartTime = undefined;
        }
        recording.state = 'recording';
        this.emit('recording-resumed', recordingId);
    }
    getRecordingStatus(recordingId) {
        const recording = this.activeRecordings.get(recordingId);
        if (!recording) {
            throw new Error(`Recording not found: ${recordingId}`);
        }
        const now = Date.now();
        let duration = now - recording.startTime.getTime();
        if (recording.state === 'paused' && recording.pauseStartTime) {
            duration -= (recording.pauseStartTime.getTime() - recording.startTime.getTime());
        }
        return {
            recordingId,
            state: recording.state,
            startTime: recording.startTime,
            duration: Math.floor(duration / 1000),
            pauseCount: recording.pauseStartTime ? 1 : 0,
            totalPausedDuration: Math.floor(recording.totalPausedDuration / 1000)
        };
    }
    async listRecordings() {
        return Array.from(this.recordings.values());
    }
    async deleteRecording(recordingId) {
        console.log(`[ScreenRecorder] 删除录制: ${recordingId}`);
        const info = this.recordings.get(recordingId);
        if (info) {
            try {
                if (fs.existsSync(info.filePath)) {
                    fs.unlinkSync(info.filePath);
                }
            }
            catch (error) {
                console.warn(`[ScreenRecorder] 无法删除文件: ${error}`);
            }
        }
        this.recordings.delete(recordingId);
    }
    getStatus() {
        return {
            isRecording: this.activeRecordings.size > 0,
            activeRecordings: this.activeRecordings.size,
            totalRecordings: this.recordings.size
        };
    }
    async shutdown() {
        console.log('[ScreenRecorder] 关闭屏幕录制器...');
        // 停止所有活动录制
        for (const recordingId of this.activeRecordings.keys()) {
            try {
                await this.stopRecording(recordingId);
            }
            catch (error) {
                console.warn(`[ScreenRecorder] 停止录制失败: ${recordingId}`);
            }
        }
        this.removeAllListeners();
    }
    async checkDependencies() {
        console.log('[ScreenRecorder] 检查依赖...');
        const status = {
            ffmpegAvailable: false,
            displayAvailable: false,
            audioAvailable: false,
            missingDependencies: []
        };
        // 检查 ffmpeg
        try {
            const ffmpegCheck = (0, child_process_1.spawn)('ffmpeg', ['-version']);
            await new Promise((resolve, reject) => {
                ffmpegCheck.on('close', (code) => {
                    if (code === 0) {
                        status.ffmpegAvailable = true;
                        console.log('[ScreenRecorder] ffmpeg 可用');
                        resolve(true);
                    }
                    else {
                        status.missingDependencies.push('ffmpeg');
                        console.warn('[ScreenRecorder] ffmpeg 不可用');
                        reject(new Error('ffmpeg not found'));
                    }
                });
                ffmpegCheck.on('error', () => {
                    status.missingDependencies.push('ffmpeg');
                    console.warn('[ScreenRecorder] ffmpeg 不可用');
                    reject(new Error('ffmpeg not found'));
                });
                // 超时保护
                setTimeout(() => {
                    ffmpegCheck.kill();
                    status.missingDependencies.push('ffmpeg');
                    reject(new Error('ffmpeg check timeout'));
                }, 5000);
            });
        }
        catch (error) {
            // ffmpeg 不可用
        }
        // 检查显示服务器
        const platform = process.platform;
        if (platform === 'linux') {
            const display = process.env.DISPLAY;
            if (display) {
                status.displayAvailable = true;
                console.log(`[ScreenRecorder] X11 显示可用: ${display}`);
            }
            else {
                status.missingDependencies.push('X11 display');
                console.warn('[ScreenRecorder] X11 显示不可用 (DISPLAY 未设置)');
            }
        }
        else if (platform === 'darwin') {
            status.displayAvailable = true;
            console.log('[ScreenRecorder] macOS 显示可用');
        }
        else if (platform === 'win32') {
            status.displayAvailable = true;
            console.log('[ScreenRecorder] Windows 显示可用');
        }
        // 检查音频 (Linux)
        if (platform === 'linux') {
            try {
                const pulseCheck = (0, child_process_1.spawn)('pulseaudio', ['--version']);
                await new Promise((resolve) => {
                    pulseCheck.on('close', (code) => {
                        if (code === 0) {
                            status.audioAvailable = true;
                            console.log('[ScreenRecorder] PulseAudio 可用');
                        }
                        resolve();
                    });
                    pulseCheck.on('error', () => {
                        console.log('[ScreenRecorder] PulseAudio 不可用 (音频录制将不可用)');
                    });
                    setTimeout(() => {
                        pulseCheck.kill();
                        resolve();
                    }, 2000);
                });
            }
            catch {
                console.log('[ScreenRecorder] PulseAudio 不可用 (音频录制将不可用)');
            }
        }
        else {
            status.audioAvailable = true;
        }
        return status;
    }
}
exports.ScreenRecorder = ScreenRecorder;
exports.screenRecorder = new ScreenRecorder({
    enabled: false,
    format: 'mp4',
    fps: 30,
    quality: 'medium',
    outputDir: '/home/node/.openclaw/recordings'
});
//# sourceMappingURL=ScreenRecorder.js.map