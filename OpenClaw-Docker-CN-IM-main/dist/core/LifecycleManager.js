"use strict";
/**
 * 生命周期管理器
 *
 * 职责：
 * - 管理应用程序的生命周期
 * - 协调初始化、启动、关闭
 * - 优雅关闭处理
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.LifecycleManager = exports.ApplicationState = void 0;
exports.getGlobalLifecycleManager = getGlobalLifecycleManager;
exports.initializeGlobalLifecycleManager = initializeGlobalLifecycleManager;
const ErrorHandler_1 = require("../errors/ErrorHandler");
/**
 * 应用程序状态
 */
var ApplicationState;
(function (ApplicationState) {
    ApplicationState["UNINITIALIZED"] = "UNINITIALIZED";
    ApplicationState["INITIALIZING"] = "INITIALIZING";
    ApplicationState["INITIALIZED"] = "INITIALIZED";
    ApplicationState["STARTING"] = "STARTING";
    ApplicationState["RUNNING"] = "RUNNING";
    ApplicationState["SHUTTING_DOWN"] = "SHUTTING_DOWN";
    ApplicationState["SHUTDOWN"] = "SHUTDOWN";
    ApplicationState["ERROR"] = "ERROR";
})(ApplicationState || (exports.ApplicationState = ApplicationState = {}));
/**
 * 生命周期管理器
 */
class LifecycleManager {
    constructor(moduleManager) {
        this.state = ApplicationState.UNINITIALIZED;
        this.callbacks = new Map();
        this.moduleManager = moduleManager;
    }
    /**
     * 初始化应用程序
     */
    async initialize() {
        console.log('[LifecycleManager] 初始化应用程序...');
        if (this.state !== ApplicationState.UNINITIALIZED) {
            throw new Error(`Cannot initialize in state: ${this.state}`);
        }
        this.setState(ApplicationState.INITIALIZING);
        try {
            // 初始化所有模块
            await this.moduleManager.initializeAll();
            this.setState(ApplicationState.INITIALIZED);
            this.emit('initialized');
            console.log('[LifecycleManager] 应用程序初始化成功');
        }
        catch (error) {
            this.setState(ApplicationState.ERROR);
            this.emit('error', error);
            (0, ErrorHandler_1.handleError)(error, { context: 'LifecycleManager.initialize' });
            throw error;
        }
    }
    /**
     * 启动应用程序
     */
    async start() {
        console.log('[LifecycleManager] 启动应用程序...');
        if (this.state !== ApplicationState.INITIALIZED) {
            throw new Error(`Cannot start in state: ${this.state}`);
        }
        this.setState(ApplicationState.STARTING);
        this.startTime = new Date();
        try {
            // 启动所有模块
            await this.moduleManager.startAll();
            this.setState(ApplicationState.RUNNING);
            this.emit('started');
            console.log('[LifecycleManager] 应用程序启动成功');
        }
        catch (error) {
            this.setState(ApplicationState.ERROR);
            this.emit('error', error);
            (0, ErrorHandler_1.handleError)(error, { context: 'LifecycleManager.start' });
            throw error;
        }
    }
    /**
     * 关闭应用程序
     */
    async shutdown() {
        console.log('[LifecycleManager] 关闭应用程序...');
        if (this.state === ApplicationState.SHUTDOWN || this.state === ApplicationState.UNINITIALIZED) {
            return;
        }
        this.setState(ApplicationState.SHUTTING_DOWN);
        this.shutdownTime = new Date();
        try {
            // 关闭所有模块
            await this.moduleManager.shutdownAll();
            this.setState(ApplicationState.SHUTDOWN);
            this.emit('shutdown');
            console.log('[LifecycleManager] 应用程序已关闭');
        }
        catch (error) {
            this.setState(ApplicationState.ERROR);
            this.emit('error', error);
            (0, ErrorHandler_1.handleError)(error, { context: 'LifecycleManager.shutdown' });
            throw error;
        }
        finally {
            this.clearCallbacks();
        }
    }
    /**
     * 获取应用程序状态
     */
    getState() {
        return this.state;
    }
    /**
     * 获取运行时间（毫秒）
     */
    getUptime() {
        if (!this.startTime) {
            return 0;
        }
        return Date.now() - this.startTime.getTime();
    }
    /**
     * 检查应用程序是否正在运行
     */
    isRunning() {
        return this.state === ApplicationState.RUNNING;
    }
    /**
     * 检查应用程序是否已初始化
     */
    isInitialized() {
        return this.state !== ApplicationState.UNINITIALIZED && this.state !== ApplicationState.INITIALIZING;
    }
    /**
     * 注册生命周期事件监听器
     */
    on(event, callback) {
        if (!this.callbacks.has(event)) {
            this.callbacks.set(event, []);
        }
        this.callbacks.get(event).push(callback);
    }
    /**
     * 注销生命周期事件监听器
     */
    off(event, callback) {
        const callbacks = this.callbacks.get(event);
        if (!callbacks) {
            return;
        }
        const index = callbacks.indexOf(callback);
        if (index !== -1) {
            callbacks.splice(index, 1);
        }
    }
    /**
     * 获取模块管理器
     */
    getModuleManager() {
        return this.moduleManager;
    }
    // ========== 私有方法 ==========
    /**
     * 设置状态
     */
    setState(newState) {
        if (this.state !== newState) {
            const oldState = this.state;
            this.state = newState;
            this.emit('state-changed', { oldState, newState });
        }
    }
    /**
     * 发送事件
     */
    emit(event, data) {
        const callbacks = this.callbacks.get(event);
        if (!callbacks) {
            return;
        }
        for (const callback of callbacks) {
            try {
                callback(event, data);
            }
            catch (error) {
                console.error(`[LifecycleManager] 事件处理器错误: ${event}`, error);
            }
        }
    }
    /**
     * 清除所有回调
     */
    clearCallbacks() {
        this.callbacks.clear();
    }
}
exports.LifecycleManager = LifecycleManager;
/**
 * 全局生命周期管理器实例
 */
let globalLifecycleManager;
/**
 * 获取全局生命周期管理器
 */
function getGlobalLifecycleManager(moduleManager) {
    if (!globalLifecycleManager) {
        if (!moduleManager) {
            throw new Error('ModuleManager is required to create LifecycleManager');
        }
        globalLifecycleManager = new LifecycleManager(moduleManager);
    }
    return globalLifecycleManager;
}
/**
 * 初始化全局生命周期管理器
 */
function initializeGlobalLifecycleManager(moduleManager) {
    globalLifecycleManager = new LifecycleManager(moduleManager);
    return globalLifecycleManager;
}
//# sourceMappingURL=LifecycleManager.js.map