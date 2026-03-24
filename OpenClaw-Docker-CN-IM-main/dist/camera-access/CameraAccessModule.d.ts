/**
 * 摄像头访问模块 (Camera Access Module)
 * 支持真实摄像头设备访问
 */
import { EventEmitter } from 'events';
import { CameraAccessConfig, CameraDevice, CaptureOptions, ImageResult, StreamOptions, CameraParameters, CameraAccessStatus } from '../types/camera-access';
export declare class CameraAccessModule extends EventEmitter {
    private config;
    private cameras;
    private activeStreams;
    constructor(config: CameraAccessConfig);
    initialize(): Promise<void>;
    listCameras(): Promise<CameraDevice[]>;
    captureImage(cameraId: string, options?: CaptureOptions): Promise<ImageResult>;
    private captureWithFFmpeg;
    startVideoStream(cameraId: string, options?: StreamOptions): Promise<string>;
    private startFFmpegStream;
    stopVideoStream(streamId: string): Promise<void>;
    getVideoFrame(streamId: string): Promise<Buffer>;
    setCameraParameters(cameraId: string, params: CameraParameters): Promise<void>;
    private setV4L2Parameters;
    getStatus(): CameraAccessStatus;
    shutdown(): Promise<void>;
    private enumerateCameras;
    private findLinuxVideoDevices;
    private findMacOSVideoDevices;
}
export declare const cameraAccessModule: CameraAccessModule;
//# sourceMappingURL=CameraAccessModule.d.ts.map