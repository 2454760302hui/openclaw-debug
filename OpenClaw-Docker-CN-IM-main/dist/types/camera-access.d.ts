/**
 * 摄像头访问模块类型定义
 */
export interface CameraAccessConfig {
    enabled: boolean;
    defaultResolution: string;
    defaultFormat: 'jpeg' | 'png';
}
export interface CameraDevice {
    id: string;
    name: string;
    path: string;
    supportedResolutions: string[];
    supportedFormats: string[];
}
export interface CaptureOptions {
    width?: number;
    height?: number;
    resolution?: string;
    format?: 'jpeg' | 'png';
    quality?: number;
}
export interface ImageResult {
    buffer: Buffer;
    width: number;
    height: number;
    format: string;
    timestamp: Date;
}
export interface StreamOptions {
    width?: number;
    height?: number;
    resolution?: string;
    fps?: number;
    format?: string;
}
export interface CameraParameters {
    brightness?: number;
    contrast?: number;
    saturation?: number;
    sharpness?: number;
    exposure?: number;
    whiteBalance?: number;
    autoFocus?: boolean;
}
export interface CameraAccessStatus {
    availableCameras: number;
    activeStreams: number;
}
//# sourceMappingURL=camera-access.d.ts.map