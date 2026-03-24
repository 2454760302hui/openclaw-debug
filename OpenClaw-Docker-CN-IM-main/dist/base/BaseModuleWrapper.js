"use strict";
/**
 * 基础模块包装器
 *
 * 职责：
 * - 提供统一的生命周期管理
 * - 统一的错误处理
 * - 统一的日志记录
 * - 模板方法模式
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseModuleWrapper = exports.ModuleState = void 0;
const events_1 = require("events");
const OpenClawError_1 = require("../errors/OpenClawError");
const ErrorHandler_1 = require("../errors/ErrorHandler");
/**
 * 模块状态
 */
var ModuleState;
(function (ModuleState) {
    ModuleState["UNINITIALIZED"] = "UNINITIALIZED";
    ModuleState["INITIALIZING"] = "INITIALIZING";
    ModuleState["INITIALIZED"] = "INITIALIZED";
    ModuleState["RUNNING"] = "RUNNING";
    ModuleState["SHUTTING_DOWN"] = "SHUTTING_DOWN";
    ModuleState["SHUTDOWN"] = "SHUTDOWN";
    ModuleState["ERROR"] = "ERROR";
})(ModuleState || (exports.ModuleState = ModuleState = {}));
/**
 * 基础模块包装器
 */
class BaseModuleWrapper extends events_1.EventEmitter {
    constructor(config, moduleName = 'BaseModule') {
        super();
        this.state = ModuleState.UNINITIALIZED;
        this.config = config;
        this.moduleName = config.name || moduleName;
    }
    /**
     * 初始化模块（模板方法）
     */
    async initialize() {
        if (this.state !== ModuleState.UNINITIALIZED) {
            throw new Error(`Cannot initialize module in state: ${this.state}`);
        }
        this.setState(ModuleState.INITIALIZING);
        try {
            // 检查是否启用
            if (!this.config.enabled) {
                console.log(`[${this.moduleName}] 模块已禁用`);
                this.setState(ModuleState.INITIALIZED);
                return;
            }
            // 执行初始化前钩子
            await this.beforeInitialize();
            // 执行初始化
            await this.doInitialize();
            // 执行初始化后钩子
            await this.afterInitialize();
            this.initializeTime = new Date();
            this.setState(ModuleState.INITIALIZED);
            console.log(`[${this.moduleName}] 模块初始化成功`);
            this.emit('initialized');
        }
        catch (error) {
            this.handleError(error, 'initialize');
            this.setState(ModuleState.ERROR);
            throw error;
        }
    }
    /**
     * 启动模块
     */
    async start() {
        if (this.state !== ModuleState.INITIALIZED) {
            throw new Error(`Cannot start module in state: ${this.state}`);
        }
        if (!this.config.enabled) {
            console.log(`[${this.moduleName}] 模块已禁用，跳过启动`);
            return;
        }
        try {
            // 执行启动前钩子
            await this.beforeStart();
            // 执行启动
            await this.doStart();
            // 执行启动后钩子
            await this.afterStart();
            this.setState(ModuleState.RUNNING);
            console.log(`[${this.moduleName}] 模块启动成功`);
            this.emit('started');
        }
        catch (error) {
            this.handleError(error, 'start');
            this.setState(ModuleState.ERROR);
            throw error;
        }
    }
    /**
     * 关闭模块
     */
    async shutdown() {
        if (this.state === ModuleState.SHUTDOWN || this.state === ModuleState.UNINITIALIZED) {
            return;
        }
        this.setState(ModuleState.SHUTTING_DOWN);
        try {
            // 执行关闭前钩子
            await this.beforeShutdown();
            // 执行关闭
            await this.doShutdown();
            // 执行关闭后钩子
            await this.afterShutdown();
            this.setState(ModuleState.SHUTDOWN);
            console.log(`[${this.moduleName}] 模块已关闭`);
            this.emit('shutdown');
        }
        catch (error) {
            this.handleError(error, 'shutdown');
            this.setState(ModuleState.ERROR);
            throw error;
        }
        finally {
            this.removeAllListeners();
        }
    }
    /**
     * 获取模块状态
     */
    getStatus() {
        const uptime = this.initializeTime ? Date.now() - this.initializeTime.getTime() : undefined;
        return {
            name: this.moduleName,
            state: this.state,
            initialized: this.state !== ModuleState.UNINITIALIZED && this.state !== ModuleState.INITIALIZING,
            running: this.state === ModuleState.RUNNING,
            uptime,
            lastError: this.lastError,
            lastErrorTime: this.lastErrorTime
        };
    }
    /**
     * 检查模块是否已初始化
     */
    isInitialized() {
        return this.state !== ModuleState.UNINITIALIZED && this.state !== ModuleState.INITIALIZING;
    }
    /**
     * 检查模块是否正在运行
     */
    isRunning() {
        return this.state === ModuleState.RUNNING;
    }
    /**
     * 检查模块是否已关闭
     */
    isShutdown() {
        return this.state === ModuleState.SHUTDOWN;
    }
    // ========== 模板方法（子类可覆盖） ==========
    /**
     * 初始化前钩子
     */
    async beforeInitialize() {
        // 子类可覆盖
    }
    /**
     * 初始化后钩子
     */
    async afterInitialize() {
        // 子类可覆盖
    }
    /**
     * 启动前钩子
     */
    async beforeStart() {
        // 子类可覆盖
    }
    /**
     * 执行启动（子类可覆盖）
     */
    async doStart() {
        // 默认实现：无操作
    }
    /**
     * 启动后钩子
     */
    async afterStart() {
        // 子类可覆盖
    }
    /**
     * 关闭前钩子
     */
    async beforeShutdown() {
        // 子类可覆盖
    }
    /**
     * 执行关闭（子类可覆盖）
     */
    async doShutdown() {
        // 默认实现：无操作
    }
    /**
     * 关闭后钩子
     */
    async afterShutdown() {
        // 子类可覆盖
    }
    // ========== 保护方法 ==========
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
     * 处理错误
     */
    handleError(error, context) {
        const openClawError = (0, ErrorHandler_1.handleError)(error, {
            module: this.moduleName,
            context,
            state: this.state
        });
        this.lastError = openClawError;
        this.lastErrorTime = new Date();
        this.emit('error', openClawError);
        return openClawError;
    }
    /**
     * 记录日志
     */
    log(level, message, data) {
        const timestamp = new Date().toISOString();
        const logMessage = `[${timestamp}] [${this.moduleName}] ${message}`;
        switch (level) {
            case 'debug':
                console.debug(logMessage, data);
                break;
            case 'info':
                console.log(logMessage, data);
                break;
            case 'warn':
                console.warn(logMessage, data);
                break;
            case 'error':
                console.error(logMessage, data);
                break;
        }
    }
    /**
     * 确保模块已初始化
     */
    ensureInitialized() {
        if (!this.isInitialized()) {
            throw new OpenClawError_1.OpenClawError(`Module ${this.moduleName} is not initialized`, OpenClawError_1.ErrorCode.INTERNAL_ERROR, OpenClawError_1.ErrorSeverity.HIGH);
        }
    }
    /**
     * 确保模块正在运行
     */
    ensureRunning() {
        if (!this.isRunning()) {
            throw new OpenClawError_1.OpenClawError(`Module ${this.moduleName} is not running`, OpenClawError_1.ErrorCode.INTERNAL_ERROR, OpenClawError_1.ErrorSeverity.HIGH);
        }
    }
}
exports.BaseModuleWrapper = BaseModuleWrapper;
//# sourceMappingURL=BaseModuleWrapper.js.map