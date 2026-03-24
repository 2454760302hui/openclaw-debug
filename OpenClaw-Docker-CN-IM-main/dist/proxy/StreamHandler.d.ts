import * as http from 'http';
import { Readable } from 'stream';
/**
 * 流式响应处理器
 * 支持Server-Sent Events (SSE)和其他流式数据转发
 */
export declare class StreamHandler {
    private logger;
    constructor();
    /**
     * 处理流式响应
     * 将源流转发到目标响应
     */
    forwardStream(sourceStream: Readable, res: http.ServerResponse, headers?: Record<string, string>): Promise<void>;
    /**
     * 创建SSE消息
     */
    createSSEMessage(data: any, eventType?: string): string;
    /**
     * 发送SSE消息
     */
    sendSSEMessage(res: http.ServerResponse, data: any, eventType?: string): void;
    /**
     * 处理流式错误
     */
    handleStreamError(res: http.ServerResponse, error: any): void;
    /**
     * 检查是否是流式请求
     */
    isStreamRequest(headers: Record<string, string>): boolean;
    /**
     * 创建可读流包装器
     */
    createReadableWrapper(data: string | Buffer): Readable;
}
//# sourceMappingURL=StreamHandler.d.ts.map