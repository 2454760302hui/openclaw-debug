/**
 * 屏幕录制器 (Screen Recorder)
 * 支持真实屏幕录制功能
 */
import { EventEmitter } from 'events';
import { ScreenRecorderConfig, RecordingOptions, RecordingResult, RecordingStatus, RecordingInfo, ScreenRecorderStatus, DependencyStatus } from '../types/screen-recorder';
export declare class ScreenRecorder extends EventEmitter {
    private config;
    private activeRecordings;
    private recordings;
    constructor(config: ScreenRecorderConfig);
    initialize(): Promise<void>;
    startRecording(options?: RecordingOptions): Promise<string>;
    private startFFmpegRecording;
    private buildFFmpegArgs;
    stopRecording(recordingId: string): Promise<RecordingResult>;
    pauseRecording(recordingId: string): Promise<void>;
    resumeRecording(recordingId: string): Promise<void>;
    getRecordingStatus(recordingId: string): RecordingStatus;
    listRecordings(): Promise<RecordingInfo[]>;
    deleteRecording(recordingId: string): Promise<void>;
    getStatus(): ScreenRecorderStatus;
    shutdown(): Promise<void>;
    checkDependencies(): Promise<DependencyStatus>;
}
export declare const screenRecorder: ScreenRecorder;
//# sourceMappingURL=ScreenRecorder.d.ts.map