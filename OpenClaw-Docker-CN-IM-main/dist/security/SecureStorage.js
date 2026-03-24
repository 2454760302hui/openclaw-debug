"use strict";
/**
 * 安全存储模块
 * 提供 API Key 加密存储功能
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConfigEncryption = exports.SecureStorage = void 0;
const crypto_1 = __importDefault(require("crypto"));
const fs_extra_1 = __importDefault(require("fs-extra"));
const path_1 = __importDefault(require("path"));
class SecureStorage {
    constructor(masterPassword) {
        this.algorithm = 'aes-256-gcm';
        this.keyDerivationConfig = {
            iterations: 100000,
            keyLength: 32,
            digest: 'sha256'
        };
        // 如果没有提供主密码，从环境变量或文件读取
        const password = masterPassword || this.loadMasterPassword();
        this.masterKey = this.deriveKey(password);
    }
    /**
     * 加密文本
     */
    encrypt(plaintext) {
        try {
            // 生成随机 IV
            const iv = crypto_1.default.randomBytes(16);
            // 创建加密器 (cast to CipherGCM for getAuthTag support)
            const cipher = crypto_1.default.createCipheriv(this.algorithm, this.masterKey, iv);
            // 加密数据
            let encrypted = cipher.update(plaintext, 'utf8');
            encrypted = Buffer.concat([encrypted, cipher.final()]);
            // 获取认证标签
            const authTag = cipher.getAuthTag();
            // 组合: IV + AuthTag + 加密数据
            const result = Buffer.concat([iv, authTag, encrypted]);
            // 返回 Base64 编码
            return result.toString('base64');
        }
        catch (error) {
            throw new Error(`加密失败: ${error.message}`);
        }
    }
    /**
     * 解密文本
     */
    decrypt(ciphertext) {
        try {
            // Base64 解码
            const buffer = Buffer.from(ciphertext, 'base64');
            // 提取 IV、AuthTag 和加密数据
            const iv = buffer.slice(0, 16);
            const authTag = buffer.slice(16, 32);
            const encrypted = buffer.slice(32);
            // 创建解密器 (cast to DecipherGCM for setAuthTag support)
            const decipher = crypto_1.default.createDecipheriv(this.algorithm, this.masterKey, iv);
            decipher.setAuthTag(authTag);
            // 解密数据
            let decrypted = decipher.update(encrypted);
            decrypted = Buffer.concat([decrypted, decipher.final()]);
            return decrypted.toString('utf8');
        }
        catch (error) {
            throw new Error(`解密失败: ${error.message}`);
        }
    }
    /**
     * 加密对象中的敏感字段
     */
    encryptObject(obj, sensitiveFields) {
        const result = { ...obj };
        for (const field of sensitiveFields) {
            if (result[field]) {
                result[field] = this.encrypt(result[field]);
                result[`${field}_encrypted`] = true;
            }
        }
        return result;
    }
    /**
     * 解密对象中的敏感字段
     */
    decryptObject(obj, sensitiveFields) {
        const result = { ...obj };
        for (const field of sensitiveFields) {
            if (result[field] && result[`${field}_encrypted`]) {
                result[field] = this.decrypt(result[field]);
                delete result[`${field}_encrypted`];
            }
        }
        return result;
    }
    /**
     * 加密配置文件
     */
    async encryptConfigFile(configPath, sensitiveFields) {
        try {
            // 读取配置
            const config = await fs_extra_1.default.readJson(configPath);
            // 加密敏感字段
            const encryptedConfig = this.encryptConfigRecursive(config, sensitiveFields);
            // 保存加密后的配置
            await fs_extra_1.default.writeJson(configPath, encryptedConfig, { spaces: 2 });
        }
        catch (error) {
            throw new Error(`加密配置文件失败: ${error.message}`);
        }
    }
    /**
     * 解密配置文件
     */
    async decryptConfigFile(configPath, sensitiveFields) {
        try {
            // 读取配置
            const config = await fs_extra_1.default.readJson(configPath);
            // 解密敏感字段
            return this.decryptConfigRecursive(config, sensitiveFields);
        }
        catch (error) {
            throw new Error(`解密配置文件失败: ${error.message}`);
        }
    }
    /**
     * 递归加密配置对象
     */
    encryptConfigRecursive(obj, sensitiveFields) {
        if (typeof obj !== 'object' || obj === null) {
            return obj;
        }
        if (Array.isArray(obj)) {
            return obj.map(item => this.encryptConfigRecursive(item, sensitiveFields));
        }
        const result = {};
        for (const [key, value] of Object.entries(obj)) {
            if (sensitiveFields.includes(key) && typeof value === 'string') {
                // 加密敏感字段
                result[key] = this.encrypt(value);
                result[`${key}_encrypted`] = true;
            }
            else if (typeof value === 'object') {
                // 递归处理嵌套对象
                result[key] = this.encryptConfigRecursive(value, sensitiveFields);
            }
            else {
                result[key] = value;
            }
        }
        return result;
    }
    /**
     * 递归解密配置对象
     */
    decryptConfigRecursive(obj, sensitiveFields) {
        if (typeof obj !== 'object' || obj === null) {
            return obj;
        }
        if (Array.isArray(obj)) {
            return obj.map(item => this.decryptConfigRecursive(item, sensitiveFields));
        }
        const result = {};
        for (const [key, value] of Object.entries(obj)) {
            if (sensitiveFields.includes(key) && obj[`${key}_encrypted`]) {
                // 解密敏感字段
                result[key] = this.decrypt(value);
            }
            else if (typeof value === 'object') {
                // 递归处理嵌套对象
                result[key] = this.decryptConfigRecursive(value, sensitiveFields);
            }
            else if (!key.endsWith('_encrypted')) {
                result[key] = value;
            }
        }
        return result;
    }
    /**
     * 从密码派生密钥
     */
    deriveKey(password) {
        // 使用固定的 salt（在生产环境中应该使用随机 salt 并存储）
        const salt = crypto_1.default.createHash('sha256').update('openclaw-secure-storage').digest();
        return crypto_1.default.pbkdf2Sync(password, salt, this.keyDerivationConfig.iterations, this.keyDerivationConfig.keyLength, this.keyDerivationConfig.digest);
    }
    /**
     * 加载主密码
     */
    loadMasterPassword() {
        // 1. 尝试从环境变量读取
        if (process.env.OPENCLAW_MASTER_PASSWORD) {
            return process.env.OPENCLAW_MASTER_PASSWORD;
        }
        // 2. 尝试从密钥文件读取
        const keyFilePath = path_1.default.join(process.env.HOME || '/home/node', '.openclaw', '.master.key');
        if (fs_extra_1.default.existsSync(keyFilePath)) {
            return fs_extra_1.default.readFileSync(keyFilePath, 'utf8').trim();
        }
        // 3. 使用默认密码（不安全，仅用于开发）
        console.warn('⚠️  警告: 使用默认主密码，请设置 OPENCLAW_MASTER_PASSWORD 环境变量或创建 .master.key 文件');
        return 'openclaw-default-master-password-change-me';
    }
    /**
     * 生成随机主密码
     */
    static generateMasterPassword(length = 32) {
        return crypto_1.default.randomBytes(length).toString('base64');
    }
    /**
     * 创建主密码文件
     */
    static async createMasterKeyFile(password) {
        const keyFilePath = path_1.default.join(process.env.HOME || '/home/node', '.openclaw', '.master.key');
        const masterPassword = password || this.generateMasterPassword();
        // 确保目录存在
        await fs_extra_1.default.ensureDir(path_1.default.dirname(keyFilePath));
        // 写入密钥文件
        await fs_extra_1.default.writeFile(keyFilePath, masterPassword, { mode: 0o600 });
        console.log(`✅ 主密码文件已创建: ${keyFilePath}`);
        console.log(`⚠️  请妥善保管此文件，丢失将无法解密数据`);
        return masterPassword;
    }
}
exports.SecureStorage = SecureStorage;
/**
 * 配置加密工具类
 */
class ConfigEncryption {
    constructor(masterPassword) {
        this.sensitiveFields = [
            'apiKey',
            'token',
            'secret',
            'password',
            'clientSecret',
            'appSecret',
            'encodingAesKey',
            'corpSecret'
        ];
        this.secureStorage = new SecureStorage(masterPassword);
    }
    /**
     * 加密配置文件
     */
    async encryptConfig(configPath) {
        await this.secureStorage.encryptConfigFile(configPath, this.sensitiveFields);
        console.log(`✅ 配置文件已加密: ${configPath}`);
    }
    /**
     * 解密配置文件
     */
    async decryptConfig(configPath) {
        return await this.secureStorage.decryptConfigFile(configPath, this.sensitiveFields);
    }
    /**
     * 检查配置是否已加密
     */
    async isEncrypted(configPath) {
        try {
            const config = await fs_extra_1.default.readJson(configPath);
            return this.hasEncryptedFields(config);
        }
        catch {
            return false;
        }
    }
    hasEncryptedFields(obj) {
        if (typeof obj !== 'object' || obj === null) {
            return false;
        }
        for (const [key, value] of Object.entries(obj)) {
            if (key.endsWith('_encrypted')) {
                return true;
            }
            if (typeof value === 'object' && this.hasEncryptedFields(value)) {
                return true;
            }
        }
        return false;
    }
}
exports.ConfigEncryption = ConfigEncryption;
//# sourceMappingURL=SecureStorage.js.map