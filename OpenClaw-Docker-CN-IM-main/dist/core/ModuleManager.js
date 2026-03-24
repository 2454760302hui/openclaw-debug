"use strict";
/**
 * 模块管理器
 *
 * 职责：
 * - 管理所有模块的生命周期
 * - 模块依赖管理
 * - 模块启动和关闭顺序
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.globalModuleManager = exports.ModuleManager = void 0;
const ErrorHandler_1 = require("../errors/ErrorHandler");
/**
 * 模块管理器
 */
class ModuleManager {
    constructor() {
        this.modules = new Map();
        this.dependencies = new Map();
        this.initialized = false;
    }
    /**
     * 注册模块
     */
    registerModule(name, module, dependencies = []) {
        if (this.modules.has(name)) {
            throw new Error(`Module already registered: ${name}`);
        }
        this.modules.set(name, module);
        this.dependencies.set(name, dependencies);
        console.log(`[ModuleManager] 注册模块: ${name}`, {
            dependencies: dependencies.length > 0 ? dependencies : '无'
        });
    }
    /**
     * 获取模块
     */
    getModule(name) {
        const module = this.modules.get(name);
        if (!module) {
            throw new Error(`Module not found: ${name}`);
        }
        return module;
    }
    /**
     * 初始化所有模块
     */
    async initializeAll() {
        console.log('[ModuleManager] 初始化所有模块...');
        try {
            // 获取初始化顺序
            const initOrder = this.getInitializationOrder();
            // 按顺序初始化
            for (const moduleName of initOrder) {
                const module = this.modules.get(moduleName);
                if (!module) {
                    throw new Error(`Module not found: ${moduleName}`);
                }
                try {
                    await module.initialize();
                }
                catch (error) {
                    (0, ErrorHandler_1.handleError)(error, {
                        context: 'ModuleManager.initializeAll',
                        module: moduleName
                    });
                    throw error;
                }
            }
            this.initialized = true;
            console.log('[ModuleManager] 所有模块初始化成功');
        }
        catch (error) {
            (0, ErrorHandler_1.handleError)(error, { context: 'ModuleManager.initializeAll' });
            throw error;
        }
    }
    /**
     * 启动所有模块
     */
    async startAll() {
        console.log('[ModuleManager] 启动所有模块...');
        try {
            // 获取启动顺序
            const startOrder = this.getInitializationOrder();
            // 按顺序启动
            for (const moduleName of startOrder) {
                const module = this.modules.get(moduleName);
                if (!module) {
                    throw new Error(`Module not found: ${moduleName}`);
                }
                try {
                    if (module.isInitialized()) {
                        await module.start();
                    }
                }
                catch (error) {
                    (0, ErrorHandler_1.handleError)(error, {
                        context: 'ModuleManager.startAll',
                        module: moduleName
                    });
                    throw error;
                }
            }
            console.log('[ModuleManager] 所有模块启动成功');
        }
        catch (error) {
            (0, ErrorHandler_1.handleError)(error, { context: 'ModuleManager.startAll' });
            throw error;
        }
    }
    /**
     * 关闭所有模块
     */
    async shutdownAll() {
        console.log('[ModuleManager] 关闭所有模块...');
        try {
            // 获取关闭顺序（反向）
            const shutdownOrder = this.getInitializationOrder().reverse();
            // 按反向顺序关闭
            for (const moduleName of shutdownOrder) {
                const module = this.modules.get(moduleName);
                if (!module) {
                    continue;
                }
                try {
                    if (!module.isShutdown()) {
                        await module.shutdown();
                    }
                }
                catch (error) {
                    (0, ErrorHandler_1.handleError)(error, {
                        context: 'ModuleManager.shutdownAll',
                        module: moduleName
                    });
                    // 继续关闭其他模块
                }
            }
            this.initialized = false;
            console.log('[ModuleManager] 所有模块已关闭');
        }
        catch (error) {
            (0, ErrorHandler_1.handleError)(error, { context: 'ModuleManager.shutdownAll' });
            throw error;
        }
    }
    /**
     * 获取所有模块状态
     */
    getAllStatus() {
        const status = {};
        for (const [name, module] of this.modules.entries()) {
            status[name] = module.getStatus();
        }
        return status;
    }
    /**
     * 获取模块状态
     */
    getModuleStatus(name) {
        const module = this.modules.get(name);
        if (!module) {
            throw new Error(`Module not found: ${name}`);
        }
        return module.getStatus();
    }
    /**
     * 检查所有模块是否已初始化
     */
    isAllInitialized() {
        for (const module of this.modules.values()) {
            if (!module.isInitialized()) {
                return false;
            }
        }
        return true;
    }
    /**
     * 检查所有模块是否正在运行
     */
    isAllRunning() {
        for (const module of this.modules.values()) {
            if (!module.isRunning()) {
                return false;
            }
        }
        return true;
    }
    // ========== 私有方法 ==========
    /**
     * 获取初始化顺序（拓扑排序）
     */
    getInitializationOrder() {
        const visited = new Set();
        const order = [];
        const visit = (name, visiting = new Set()) => {
            if (visited.has(name)) {
                return;
            }
            if (visiting.has(name)) {
                throw new Error(`Circular dependency detected: ${name}`);
            }
            visiting.add(name);
            // 先访问依赖
            const deps = this.dependencies.get(name) || [];
            for (const dep of deps) {
                if (!this.modules.has(dep)) {
                    throw new Error(`Dependency not found: ${dep} (required by ${name})`);
                }
                visit(dep, visiting);
            }
            visiting.delete(name);
            visited.add(name);
            order.push(name);
        };
        // 访问所有模块
        for (const name of this.modules.keys()) {
            visit(name);
        }
        return order;
    }
}
exports.ModuleManager = ModuleManager;
/**
 * 全局模块管理器实例
 */
exports.globalModuleManager = new ModuleManager();
//# sourceMappingURL=ModuleManager.js.map