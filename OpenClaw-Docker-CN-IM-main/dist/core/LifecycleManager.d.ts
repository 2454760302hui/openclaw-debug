/**
 * 生命周期管理器
 *
 * 职责：
 * - 管理应用程序的生命周期
 * - 协调初始化、启动、关闭
 * - 优雅关闭处理
 */
import { ModuleManager } from './ModuleManager';
/**
 * 应用程序状态
 */
export declare enum ApplicationState {
    UNINITIALIZED = "UNINITIALIZED",
    INITIALIZING = "INITIALIZING",
    INITIALIZED = "INITIALIZED",
    STARTING = "STARTING",
    RUNNING = "RUNNING",
    SHUTTING_DOWN = "SHUTTING_DOWN",
    SHUTDOWN = "SHUTDOWN",
    ERROR = "ERROR"
}
/**
 * 生命周期事件
 */
export type LifecycleEvent = 'initialized' | 'started' | 'shutdown' | 'error' | 'state-changed';
/**
 * 生命周期回调
 */
export type LifecycleCallback = (event: LifecycleEvent, data?: any) => void;
/**
 * 生命周期管理器
 */
export declare class LifecycleManager {
    private moduleManager;
    private state;
    private callbacks;
    private startTime?;
    private shutdownTime?;
    constructor(moduleManager: ModuleManager);
    /**
     * 初始化应用程序
     */
    initialize(): Promise<void>;
    /**
     * 启动应用程序
     */
    start(): Promise<void>;
    /**
     * 关闭应用程序
     */
    shutdown(): Promise<void>;
    /**
     * 获取应用程序状态
     */
    getState(): ApplicationState;
    /**
     * 获取运行时间（毫秒）
     */
    getUptime(): number;
    /**
     * 检查应用程序是否正在运行
     */
    isRunning(): boolean;
    /**
     * 检查应用程序是否已初始化
     */
    isInitialized(): boolean;
    /**
     * 注册生命周期事件监听器
     */
    on(event: LifecycleEvent, callback: LifecycleCallback): void;
    /**
     * 注销生命周期事件监听器
     */
    off(event: LifecycleEvent, callback: LifecycleCallback): void;
    /**
     * 获取模块管理器
     */
    getModuleManager(): ModuleManager;
    /**
     * 设置状态
     */
    private setState;
    /**
     * 发送事件
     */
    private emit;
    /**
     * 清除所有回调
     */
    private clearCallbacks;
}
/**
 * 获取全局生命周期管理器
 */
export declare function getGlobalLifecycleManager(moduleManager?: ModuleManager): LifecycleManager;
/**
 * 初始化全局生命周期管理器
 */
export declare function initializeGlobalLifecycleManager(moduleManager: ModuleManager): LifecycleManager;
//# sourceMappingURL=LifecycleManager.d.ts.map