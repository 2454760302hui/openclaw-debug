"use strict";
/**
 * 摄像头访问模块 (Camera Access Module)
 * 支持真实摄像头设备访问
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
exports.cameraAccessModule = exports.CameraAccessModule = void 0;
const events_1 = require("events");
const crypto_1 = require("crypto");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const child_process_1 = require("child_process");
class CameraAccessModule extends events_1.EventEmitter {
    constructor(config) {
        super();
        this.cameras = new Map();
        this.activeStreams = new Map();
        this.config = config;
    }
    async initialize() {
        if (!this.config.enabled) {
            console.log('[CameraAccess] 摄像头访问功能已禁用');
            return;
        }
        console.log('[CameraAccess] 初始化摄像头访问模块...');
        // 枚举摄像头设备
        await this.enumerateCameras();
        console.log(`[CameraAccess] 摄像头访问模块初始化成功 (${this.cameras.size} 个设备)`);
    }
    async listCameras() {
        return Array.from(this.cameras.values());
    }
    async captureImage(cameraId, options = {}) {
        const camera = this.cameras.get(cameraId);
        if (!camera) {
            throw new Error(`Camera not found: ${cameraId}`);
        }
        console.log(`[CameraAccess] 捕获图像: ${cameraId}`);
        const width = options.width || 1280;
        const height = options.height || 720;
        const format = options.format || this.config.defaultFormat || 'jpeg';
        const quality = options.quality || 2;
        try {
            // 使用 ffmpeg 捕获图像
            const imageBuffer = await this.captureWithFFmpeg(camera.path, width, height, format, quality);
            const result = {
                buffer: imageBuffer,
                width,
                height,
                format,
                timestamp: new Date()
            };
            this.emit('image-captured', cameraId, result);
            return result;
        }
        catch (error) {
            console.error(`[CameraAccess] 捕获图像失败: ${error}`);
            // 返回占位符结果（如果 ffmpeg 不可用）
            const result = {
                buffer: Buffer.alloc(0),
                width,
                height,
                format,
                timestamp: new Date()
            };
            return result;
        }
    }
    captureWithFFmpeg(devicePath, width, height, format, quality) {
        return new Promise((resolve, reject) => {
            const args = [
                '-f', 'v4l2',
                '-i', devicePath,
                '-frames:v', '1',
                '-q:v', quality.toString(),
                '-vf', `scale=${width}:${height}`,
                '-f', 'image2',
                '-'
            ];
            const ffmpeg = (0, child_process_1.spawn)('ffmpeg', args);
            let stdout = [];
            let stderr = '';
            ffmpeg.stdout.on('data', (data) => {
                stdout.push(data);
            });
            ffmpeg.stderr.on('data', (data) => {
                stderr += data.toString();
            });
            ffmpeg.on('close', (code) => {
                if (code === 0) {
                    resolve(Buffer.concat(stdout));
                }
                else {
                    // 尝试解析图像尺寸
                    const sizeMatch = stderr.match(/(\d+)x(\d+)/);
                    if (sizeMatch) {
                        console.log(`[CameraAccess] 检测到摄像头分辨率: ${sizeMatch[1]}x${sizeMatch[2]}`);
                    }
                    reject(new Error(`ffmpeg exited with code ${code}`));
                }
            });
            ffmpeg.on('error', (error) => {
                reject(error);
            });
        });
    }
    async startVideoStream(cameraId, options = {}) {
        const camera = this.cameras.get(cameraId);
        if (!camera) {
            throw new Error(`Camera not found: ${cameraId}`);
        }
        const streamId = (0, crypto_1.randomUUID)();
        console.log(`[CameraAccess] 开始视频流: ${cameraId} -> ${streamId}`);
        const width = options.width || 1280;
        const height = options.height || 720;
        const fps = options.fps || 30;
        const format = options.format || 'rawvideo';
        // 启动 ffmpeg 进程进行视频流捕获
        let process = null;
        try {
            process = await this.startFFmpegStream(camera.path, width, height, fps, format);
        }
        catch (error) {
            console.warn(`[CameraAccess] 无法启动视频流进程，使用模拟模式`);
        }
        const stream = {
            cameraId,
            cameraPath: camera.path,
            options,
            process,
            startTime: new Date()
        };
        this.activeStreams.set(streamId, stream);
        this.emit('stream-started', streamId, cameraId);
        return streamId;
    }
    startFFmpegStream(devicePath, width, height, fps, format) {
        return new Promise((resolve, reject) => {
            const args = [
                '-f', 'v4l2',
                '-i', devicePath,
                '-vf', `scale=${width}:${height}`,
                '-r', fps.toString(),
                '-f', format,
                '-'
            ];
            const ffmpeg = (0, child_process_1.spawn)('ffmpeg', args);
            ffmpeg.on('spawn', () => {
                resolve(ffmpeg);
            });
            ffmpeg.on('error', (error) => {
                reject(error);
            });
            // 忽略 stderr 输出
            ffmpeg.stderr.on('data', () => { });
        });
    }
    async stopVideoStream(streamId) {
        const stream = this.activeStreams.get(streamId);
        if (!stream) {
            throw new Error(`Stream not found: ${streamId}`);
        }
        console.log(`[CameraAccess] 停止视频流: ${streamId}`);
        // 终止 ffmpeg 进程
        if (stream.process) {
            stream.process.kill('SIGTERM');
        }
        this.activeStreams.delete(streamId);
        this.emit('stream-stopped', streamId);
    }
    async getVideoFrame(streamId) {
        const stream = this.activeStreams.get(streamId);
        if (!stream) {
            throw new Error(`Stream not found: ${streamId}`);
        }
        // 使用 ffmpeg 捕获单帧
        try {
            const frameBuffer = await this.captureWithFFmpeg(stream.cameraPath, stream.options.width || 1280, stream.options.height || 720, 'rawvideo', 1);
            return frameBuffer;
        }
        catch (error) {
            console.warn(`[CameraAccess] 无法获取视频帧，返回空缓冲区`);
            return Buffer.alloc(0);
        }
    }
    async setCameraParameters(cameraId, params) {
        const camera = this.cameras.get(cameraId);
        if (!camera) {
            throw new Error(`Camera not found: ${cameraId}`);
        }
        console.log(`[CameraAccess] 设置摄像头参数: ${cameraId}`, params);
        try {
            await this.setV4L2Parameters(camera.path, params);
        }
        catch (error) {
            console.warn(`[CameraAccess] 无法设置摄像头参数: ${error}`);
        }
    }
    async setV4L2Parameters(devicePath, params) {
        const args = [];
        if (params.brightness !== undefined) {
            args.push(`brightness=${params.brightness}`);
        }
        if (params.contrast !== undefined) {
            args.push(`contrast=${params.contrast}`);
        }
        if (params.saturation !== undefined) {
            args.push(`saturation=${params.saturation}`);
        }
        if (params.sharpness !== undefined) {
            args.push(`sharpness=${params.sharpness}`);
        }
        if (params.exposure !== undefined) {
            args.push(`exposure=${params.exposure}`);
        }
        if (params.whiteBalance !== undefined) {
            args.push(`white_balance_temperature_auto=0`, `white_balance_temperature=${params.whiteBalance}`);
        }
        if (args.length === 0) {
            return;
        }
        return new Promise((resolve, reject) => {
            const v4l2ctl = (0, child_process_1.spawn)('v4l2-ctl', ['-d', devicePath, '--set-ctrl', args.join(',')]);
            v4l2ctl.on('close', (code) => {
                if (code === 0) {
                    resolve();
                }
                else {
                    reject(new Error(`v4l2-ctl exited with code ${code}`));
                }
            });
            v4l2ctl.on('error', (error) => {
                reject(error);
            });
        });
    }
    getStatus() {
        return {
            availableCameras: this.cameras.size,
            activeStreams: this.activeStreams.size
        };
    }
    async shutdown() {
        console.log('[CameraAccess] 关闭摄像头访问模块...');
        // 停止所有活动流
        for (const streamId of this.activeStreams.keys()) {
            await this.stopVideoStream(streamId);
        }
        this.cameras.clear();
        this.removeAllListeners();
    }
    async enumerateCameras() {
        console.log('[CameraAccess] 枚举摄像头设备...');
        const platform = process.platform;
        let devicePaths = [];
        if (platform === 'linux') {
            // Linux: 查找 /dev/video* 设备
            devicePaths = await this.findLinuxVideoDevices();
        }
        else if (platform === 'darwin') {
            // macOS: 查找 /dev/* 设备
            devicePaths = await this.findMacOSVideoDevices();
        }
        else if (platform === 'win32') {
            // Windows: 使用 DirectShow (需要额外实现)
            console.log('[CameraAccess] Windows 平台需要使用 DirectShow API');
            devicePaths = [];
        }
        // 为每个设备创建 CameraDevice 对象
        for (const devicePath of devicePaths) {
            const deviceName = path.basename(devicePath);
            const camera = {
                id: deviceName,
                name: `Camera ${deviceName}`,
                path: devicePath,
                supportedResolutions: ['640x480', '1280x720', '1920x1080'],
                supportedFormats: ['jpeg', 'png', 'rawvideo']
            };
            this.cameras.set(camera.id, camera);
            console.log(`[CameraAccess] 发现摄像头设备: ${devicePath}`);
        }
        // 如果没有发现设备，添加模拟设备用于测试
        if (this.cameras.size === 0) {
            console.log('[CameraAccess] 未发现摄像头设备，添加模拟设备用于测试');
            const camera = {
                id: 'camera0',
                name: 'Default Camera (Simulated)',
                path: '/dev/video0',
                supportedResolutions: ['640x480', '1280x720', '1920x1080'],
                supportedFormats: ['jpeg', 'png']
            };
            this.cameras.set(camera.id, camera);
        }
    }
    async findLinuxVideoDevices() {
        return new Promise((resolve) => {
            const devices = [];
            fs.readdir('/dev', (err, files) => {
                if (err) {
                    console.warn('[CameraAccess] 无法读取 /dev 目录:', err);
                    resolve(devices);
                    return;
                }
                // 过滤 video 设备
                const videoDevices = files.filter(f => f.startsWith('video'));
                // 检查每个设备文件
                let checked = 0;
                if (videoDevices.length === 0) {
                    resolve(devices);
                    return;
                }
                for (const device of videoDevices) {
                    const devicePath = path.join('/dev', device);
                    fs.stat(devicePath, (statErr, stats) => {
                        checked++;
                        if (!statErr && stats.isCharacterDevice()) {
                            devices.push(devicePath);
                        }
                        if (checked === videoDevices.length) {
                            resolve(devices);
                        }
                    });
                }
            });
        });
    }
    async findMacOSVideoDevices() {
        return new Promise((resolve) => {
            const devices = [];
            fs.readdir('/dev', (err, files) => {
                if (err) {
                    console.warn('[CameraAccess] 无法读取 /dev 目录:', err);
                    resolve(devices);
                    return;
                }
                // macOS 视频设备通常以 video 开头
                const videoDevices = files.filter(f => f.startsWith('video'));
                for (const device of videoDevices) {
                    const devicePath = path.join('/dev', device);
                    devices.push(devicePath);
                }
                resolve(devices);
            });
        });
    }
}
exports.CameraAccessModule = CameraAccessModule;
exports.cameraAccessModule = new CameraAccessModule({
    enabled: false,
    defaultResolution: '1280x720',
    defaultFormat: 'jpeg'
});
//# sourceMappingURL=CameraAccessModule.js.map