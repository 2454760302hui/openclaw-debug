"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StreamHandler = void 0;
const stream_1 = require("stream");
const Logger_1 = require("../utils/Logger");
/**
 * 流式响应处理器
 * 支持Server-Sent Events (SSE)和其他流式数据转发
 */
class StreamHandler {
    constructor() {
        this.logger = new Logger_1.Logger('StreamHandler');
    }
    /**
     * 处理流式响应
     * 将源流转发到目标响应
     */
    async forwardStream(sourceStream, res, headers) {
        return new Promise((resolve, reject) => {
            try {
                // 设置响应头
                const responseHeaders = {
                    'Content-Type': 'text/event-stream',
                    'Cache-Control': 'no-cache',
                    'Connection': 'keep-alive',
                    'Access-Control-Allow-Origin': '*',
                    ...headers,
                };
                res.writeHead(200, responseHeaders);
                // 转发数据
                sourceStream.on('data', (chunk) => {
                    try {
                        res.write(chunk);
                    }
                    catch (error) {
                        this.logger.error('Error writing to response', error);
                        reject(error);
                    }
                });
                sourceStream.on('end', () => {
                    res.end();
                    resolve();
                });
                sourceStream.on('error', (error) => {
                    this.logger.error('Stream error', error);
                    if (!res.headersSent) {
                        res.writeHead(500, { 'Content-Type': 'application/json' });
                    }
                    res.end(JSON.stringify({ error: 'Stream error' }));
                    reject(error);
                });
                // 处理响应关闭
                res.on('close', () => {
                    sourceStream.destroy();
                });
                res.on('error', (error) => {
                    this.logger.error('Response error', error);
                    sourceStream.destroy();
                    reject(error);
                });
            }
            catch (error) {
                reject(error);
            }
        });
    }
    /**
     * 创建SSE消息
     */
    createSSEMessage(data, eventType) {
        let message = '';
        if (eventType) {
            message += `event: ${eventType}\n`;
        }
        if (typeof data === 'string') {
            message += `data: ${data}\n`;
        }
        else {
            message += `data: ${JSON.stringify(data)}\n`;
        }
        message += '\n';
        return message;
    }
    /**
     * 发送SSE消息
     */
    sendSSEMessage(res, data, eventType) {
        const message = this.createSSEMessage(data, eventType);
        res.write(message);
    }
    /**
     * 处理流式错误
     */
    handleStreamError(res, error) {
        if (!res.headersSent) {
            res.writeHead(500, {
                'Content-Type': 'application/json',
            });
        }
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        res.end(JSON.stringify({
            error: errorMessage,
            statusCode: 500,
        }));
    }
    /**
     * 检查是否是流式请求
     */
    isStreamRequest(headers) {
        const accept = headers['accept'] || '';
        return (accept.includes('text/event-stream') ||
            accept.includes('application/stream+json') ||
            headers['x-stream'] === 'true');
    }
    /**
     * 创建可读流包装器
     */
    createReadableWrapper(data) {
        const readable = new stream_1.Readable();
        readable.push(data);
        readable.push(null);
        return readable;
    }
}
exports.StreamHandler = StreamHandler;
//# sourceMappingURL=StreamHandler.js.map