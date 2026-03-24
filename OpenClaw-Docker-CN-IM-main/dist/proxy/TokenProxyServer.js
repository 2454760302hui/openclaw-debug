"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.TokenProxyServer = void 0;
const http = __importStar(require("http"));
const https = __importStar(require("https"));
const url_1 = require("url");
const StreamHandler_1 = require("./StreamHandler");
const LoadBalancer_1 = require("./LoadBalancer");
const Logger_1 = require("../utils/Logger");
/**
 * Token代理HTTP服务器
 * 负责接收HTTP请求，转发到AIClient-2-API，并返回响应
 * 支持负载均衡、流式响应、故障转移
 */
class TokenProxyServer {
    constructor(tokenProxy, config) {
        this.server = null;
        this.loadBalancer = null;
        this.requestCount = 0;
        this.errorCount = 0;
        this.activeConnections = 0;
        this.tokenProxy = tokenProxy;
        this.streamHandler = new StreamHandler_1.StreamHandler();
        this.config = {
            host: 'localhost',
            requestTimeout: 30000,
            maxRequestSize: 10 * 1024 * 1024, // 10MB
            enableLoadBalancing: true,
            loadBalancing: true,
            loadBalancingStrategy: 'round-robin',
            ...config,
        };
        this.logger = new Logger_1.Logger('TokenProxyServer');
        // 初始化负载均衡器
        if (this.config.enableLoadBalancing || this.config.loadBalancing) {
            this.loadBalancer = new LoadBalancer_1.LoadBalancer({
                strategy: this.config.loadBalancingStrategy || 'round-robin',
            });
        }
    }
    /**
     * 初始化Token代理服务器
     */
    async initialize() {
        console.log('[TokenProxyServer] Initializing token proxy server...');
        // 初始化令牌验证
        // 设置代理路由
        // 如果启用则配置负载均衡
        console.log('[TokenProxyServer] Token proxy server initialized');
    }
    /**
     * 启动HTTP服务器
     */
    async start() {
        return new Promise((resolve, reject) => {
            try {
                const requestHandler = this.handleRequest.bind(this);
                if (this.config.https && this.config.certPath && this.config.keyPath) {
                    const fs = require('fs');
                    const cert = fs.readFileSync(this.config.certPath);
                    const key = fs.readFileSync(this.config.keyPath);
                    this.server = https.createServer({ cert, key }, requestHandler);
                }
                else {
                    this.server = http.createServer(requestHandler);
                }
                this.server.on('error', (error) => {
                    this.logger.error('Server error', error);
                    reject(error);
                });
                this.server.listen(this.config.port, this.config.host, () => {
                    this.logger.info(`Token proxy server listening on ${this.config.host}:${this.config.port}`);
                    resolve();
                });
            }
            catch (error) {
                reject(error);
            }
        });
    }
    /**
     * 停止HTTP服务器
     */
    async stop() {
        return new Promise((resolve, reject) => {
            if (!this.server) {
                resolve();
                return;
            }
            this.server.close((error) => {
                if (error) {
                    reject(error);
                }
                else {
                    this.logger.info('Token proxy server stopped');
                    resolve();
                }
            });
        });
    }
    /**
     * 处理HTTP请求
     */
    async handleRequest(req, res) {
        this.activeConnections++;
        const startTime = Date.now();
        const context = {
            method: req.method || 'GET',
            path: req.url || '/',
            headers: req.headers,
            timestamp: startTime,
        };
        try {
            // 验证请求方法
            if (!['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'HEAD', 'OPTIONS'].includes(context.method)) {
                this.sendError(res, 405, 'Method Not Allowed');
                return;
            }
            // 处理OPTIONS请求
            if (context.method === 'OPTIONS') {
                res.writeHead(200, {
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, PATCH',
                    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
                });
                res.end();
                return;
            }
            // 读取请求体
            const body = await this.readRequestBody(req);
            if (body === null) {
                this.sendError(res, 413, 'Payload Too Large');
                return;
            }
            context.body = body;
            // 检查是否是流式请求
            const isStream = this.streamHandler.isStreamRequest(context.headers);
            // 转发请求
            const response = await this.forwardRequest(context, isStream);
            // 发送响应
            if (isStream && response.stream) {
                await this.streamHandler.forwardStream(response.stream, res, response.headers);
            }
            else {
                this.sendResponse(res, response, startTime);
            }
            this.requestCount++;
        }
        catch (error) {
            this.errorCount++;
            this.logger.error('Request handling error', error);
            this.sendError(res, 500, 'Internal Server Error');
        }
        finally {
            this.activeConnections--;
        }
    }
    /**
     * 读取请求体
     */
    readRequestBody(req) {
        return new Promise((resolve) => {
            const chunks = [];
            let size = 0;
            req.on('data', (chunk) => {
                size += chunk.length;
                if (size > this.config.maxRequestSize) {
                    req.pause();
                    resolve(null);
                    return;
                }
                chunks.push(chunk);
            });
            req.on('end', () => {
                resolve(Buffer.concat(chunks));
            });
            req.on('error', () => {
                resolve(null);
            });
            // 设置超时
            setTimeout(() => {
                req.pause();
                resolve(null);
            }, this.config.requestTimeout);
        });
    }
    /**
     * 转发请求到AIClient-2-API
     */
    async forwardRequest(context, isStream = false) {
        try {
            // 解析URL
            const url = new url_1.URL(context.path, `http://${this.config.host}:${this.config.port}`);
            const targetPath = url.pathname + url.search;
            // 准备请求头
            const headers = {};
            for (const [key, value] of Object.entries(context.headers)) {
                if (!['host', 'connection', 'content-length', 'transfer-encoding'].includes(key.toLowerCase())) {
                    headers[key] = value;
                }
            }
            // 构建API请求
            const apiRequest = {
                method: context.method,
                path: targetPath,
                headers,
                body: context.body?.toString('utf-8'),
                stream: isStream,
            };
            // 通过TokenProxy转发
            const response = await this.tokenProxy.proxyRequest(apiRequest);
            return {
                statusCode: response.statusCode || 200,
                headers: response.headers || {},
                body: response.body,
                stream: response.stream,
            };
        }
        catch (error) {
            this.logger.error('Forward request error', error);
            throw error;
        }
    }
    /**
     * 发送响应
     */
    sendResponse(res, response, startTime) {
        const duration = Date.now() - startTime;
        // 设置响应头
        res.writeHead(response.statusCode, response.headers);
        // 发送响应体
        if (response.body) {
            if (typeof response.body === 'string') {
                res.end(response.body);
            }
            else if (Buffer.isBuffer(response.body)) {
                res.end(response.body);
            }
            else {
                res.end(JSON.stringify(response.body));
            }
        }
        else {
            res.end();
        }
        this.logger.debug(`Request completed in ${duration}ms`);
    }
    /**
     * 发送错误响应
     */
    sendError(res, statusCode, message) {
        res.writeHead(statusCode, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
            error: message,
            statusCode,
        }));
    }
    /**
     * 获取服务器统计信息
     */
    getStatistics() {
        return {
            requestCount: this.requestCount,
            errorCount: this.errorCount,
            errorRate: this.requestCount > 0 ? this.errorCount / this.requestCount : 0,
            activeConnections: this.activeConnections,
            loadBalancer: this.loadBalancer?.getStatistics(),
        };
    }
    /**
     * 获取服务器状态
     */
    getStatus() {
        return {
            running: this.server !== null,
            port: this.config.port,
            host: this.config.host,
            activeConnections: this.activeConnections,
            requestCount: this.requestCount,
            errorCount: this.errorCount,
        };
    }
}
exports.TokenProxyServer = TokenProxyServer;
//# sourceMappingURL=TokenProxyServer.js.map