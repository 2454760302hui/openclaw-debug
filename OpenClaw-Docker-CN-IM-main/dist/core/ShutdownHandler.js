"use strict";
/**
 * 优雅关闭处理器
 *
 * 职责：
 * - 处理系统信号（SIGTERM, SIGINT）
 * - 协调优雅关闭
 * - 超时保护
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ShutdownHandler = void 0;
exports.getGlobalShutdownHandler = getGlobalShutdownHandler;
exports.initializeGlobalShutdownHandler = initializeGlobalShutdownHandler;
const ErrorHandler_1 = require("../errors/ErrorHandler");
/**
 * 优雅关闭处理器
 */
class ShutdownHandler {
    constructor(lifecycleManager, config = {}) {
        this.shutdownInProgress = false;
        this.lifecycleManager = lifecycleManager;
        this.config = {
            shutdownTimeout: config.shutdownTimeout ?? 30000,
            signals: config.signals ?? ['SIGTERM', 'SIGINT'],
            onShutdown: config.onShutdown ?? (() => { })
        };
    }
    /**
     * 注册信号处理器
     */
    register() {
        console.log('[ShutdownHandler] 注册信号处理器...');
        for (const signal of this.config.signals) {
            process.on(signal, () => this.handleSignal(signal));
        }
        // 处理未捕获的异常
        process.on('uncaughtException', (error) => this.handleUncaughtException(error));
        // 处理未处理的 Promise 拒绝
        process.on('unhandledRejection', (reason) => this.handleUnhandledRejection(reason));
        console.log('[ShutdownHandler] 信号处理器已注册');
    }
    /**
     * 注销信号处理器
     */
    unregister() {
        console.log('[ShutdownHandler] 注销信号处理器...');
        for (const signal of this.config.signals) {
            process.removeAllListeners(signal);
        }
        process.removeAllListeners('uncaughtException');
        process.removeAllListeners('unhandledRejection');
        console.log('[ShutdownHandler] 信号处理器已注销');
    }
    // ========== 私有方法 ==========
    /**
     * 处理信号
     */
    async handleSignal(signal) {
        console.log(`[ShutdownHandler] 收到信号: ${signal}`);
        if (this.shutdownInProgress) {
            console.warn('[ShutdownHandler] 关闭已在进行中，忽略信号');
            return;
        }
        this.shutdownInProgress = true;
        try {
            // 设置超时保护
            const timeoutHandle = setTimeout(() => {
                console.error('[ShutdownHandler] 关闭超时，强制退出');
                process.exit(1);
            }, this.config.shutdownTimeout);
            // 执行优雅关闭
            await this.lifecycleManager.shutdown();
            // 调用关闭回调
            this.config.onShutdown();
            // 清除超时
            clearTimeout(timeoutHandle);
            // 正常退出
            process.exit(0);
        }
        catch (error) {
            console.error('[ShutdownHandler] 关闭过程中出错:', error);
            process.exit(1);
        }
    }
    /**
     * 处理未捕获的异常
     */
    handleUncaughtException(error) {
        console.error('[ShutdownHandler] 未捕获的异常:', error);
        (0, ErrorHandler_1.handleError)(error, { context: 'uncaughtException' });
        // 尝试优雅关闭
        this.handleSignal('SIGTERM').catch(() => {
            process.exit(1);
        });
    }
    /**
     * 处理未处理的 Promise 拒绝
     */
    handleUnhandledRejection(reason) {
        console.error('[ShutdownHandler] 未处理的 Promise 拒绝:', reason);
        (0, ErrorHandler_1.handleError)(reason, { context: 'unhandledRejection' });
        // 尝试优雅关闭
        this.handleSignal('SIGTERM').catch(() => {
            process.exit(1);
        });
    }
}
exports.ShutdownHandler = ShutdownHandler;
/**
 * 全局优雅关闭处理器实例
 */
let globalShutdownHandler;
/**
 * 获取全局优雅关闭处理器
 */
function getGlobalShutdownHandler(lifecycleManager) {
    if (!globalShutdownHandler) {
        if (!lifecycleManager) {
            throw new Error('LifecycleManager is required to create ShutdownHandler');
        }
        globalShutdownHandler = new ShutdownHandler(lifecycleManager);
    }
    return globalShutdownHandler;
}
/**
 * 初始化全局优雅关闭处理器
 */
function initializeGlobalShutdownHandler(lifecycleManager, config) {
    globalShutdownHandler = new ShutdownHandler(lifecycleManager, config);
    globalShutdownHandler.register();
    return globalShutdownHandler;
}
//# sourceMappingURL=ShutdownHandler.js.map