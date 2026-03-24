/**
 * 安全存储模块
 * 提供 API Key 加密存储功能
 */
export interface EncryptionConfig {
    algorithm: string;
    keyDerivation: {
        iterations: number;
        keyLength: number;
        digest: string;
    };
}
export declare class SecureStorage {
    private algorithm;
    private masterKey;
    private keyDerivationConfig;
    constructor(masterPassword?: string);
    /**
     * 加密文本
     */
    encrypt(plaintext: string): string;
    /**
     * 解密文本
     */
    decrypt(ciphertext: string): string;
    /**
     * 加密对象中的敏感字段
     */
    encryptObject(obj: any, sensitiveFields: string[]): any;
    /**
     * 解密对象中的敏感字段
     */
    decryptObject(obj: any, sensitiveFields: string[]): any;
    /**
     * 加密配置文件
     */
    encryptConfigFile(configPath: string, sensitiveFields: string[]): Promise<void>;
    /**
     * 解密配置文件
     */
    decryptConfigFile(configPath: string, sensitiveFields: string[]): Promise<any>;
    /**
     * 递归加密配置对象
     */
    private encryptConfigRecursive;
    /**
     * 递归解密配置对象
     */
    private decryptConfigRecursive;
    /**
     * 从密码派生密钥
     */
    private deriveKey;
    /**
     * 加载主密码
     */
    private loadMasterPassword;
    /**
     * 生成随机主密码
     */
    static generateMasterPassword(length?: number): string;
    /**
     * 创建主密码文件
     */
    static createMasterKeyFile(password?: string): Promise<string>;
}
/**
 * 配置加密工具类
 */
export declare class ConfigEncryption {
    private secureStorage;
    private sensitiveFields;
    constructor(masterPassword?: string);
    /**
     * 加密配置文件
     */
    encryptConfig(configPath: string): Promise<void>;
    /**
     * 解密配置文件
     */
    decryptConfig(configPath: string): Promise<any>;
    /**
     * 检查配置是否已加密
     */
    isEncrypted(configPath: string): Promise<boolean>;
    private hasEncryptedFields;
}
//# sourceMappingURL=SecureStorage.d.ts.map