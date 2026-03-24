/**
 * 屏幕录制器类型定义
 */
export interface ScreenRecorderConfig {
    enabled: boolean;
    format: 'mp4' | 'webm';
    fps: 15 | 30 | 60;
    quality: 'low' | 'medium' | 'high';
    outputDir: string;
}
export interface RecordingOptions {
    region?: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    includeAudio?: boolean;
    maxDuration?: number;
    displayId?: number;
    cropArea?: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    quality?: 'low' | 'medium' | 'high';
    fps?: 15 | 30 | 60;
    audio?: boolean;
    audioSource?: string;
}
export interface RecordingResult {
    recordingId: string;
    filePath: string;
    duration: number;
    fileSize: number;
}
export interface RecordingStatus {
    recordingId: string;
    state: 'recording' | 'paused' | 'stopped';
    startTime: Date;
    duration: number;
    pauseCount?: number;
    totalPausedDuration?: number;
}
export interface RecordingInfo {
    recordingId: string;
    filePath: string;
    createdAt: Date;
    duration: number;
    fileSize: number;
}
export interface ScreenRecorderStatus {
    isRecording: boolean;
    activeRecordings: number;
    totalRecordings: number;
}
export interface DependencyStatus {
    ffmpegAvailable: boolean;
    displayAvailable: boolean;
    audioAvailable: boolean;
    missingDependencies: string[];
}
//# sourceMappingURL=screen-recorder.d.ts.map