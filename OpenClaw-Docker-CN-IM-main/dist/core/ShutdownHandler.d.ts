/**
 * 优雅关闭处理器
 *
 * 职责：
 * - 处理系统信号（SIGTERM, SIGINT）
 * - 协调优雅关闭
 * - 超时保护
 */
import { LifecycleManager } from './LifecycleManager';
/**
 * 优雅关闭配置
 */
export interface ShutdownHandlerConfig {
    shutdownTimeout?: number;
    signals?: NodeJS.Signals[];
    onShutdown?: () => void;
}
/**
 * 优雅关闭处理器
 */
export declare class ShutdownHandler {
    private lifecycleManager;
    private config;
    private shutdownInProgress;
    constructor(lifecycleManager: LifecycleManager, config?: ShutdownHandlerConfig);
    /**
     * 注册信号处理器
     */
    register(): void;
    /**
     * 注销信号处理器
     */
    unregister(): void;
    /**
     * 处理信号
     */
    private handleSignal;
    /**
     * 处理未捕获的异常
     */
    private handleUncaughtException;
    /**
     * 处理未处理的 Promise 拒绝
     */
    private handleUnhandledRejection;
}
/**
 * 获取全局优雅关闭处理器
 */
export declare function getGlobalShutdownHandler(lifecycleManager?: LifecycleManager): ShutdownHandler;
/**
 * 初始化全局优雅关闭处理器
 */
export declare function initializeGlobalShutdownHandler(lifecycleManager: LifecycleManager, config?: ShutdownHandlerConfig): ShutdownHandler;
//# sourceMappingURL=ShutdownHandler.d.ts.map