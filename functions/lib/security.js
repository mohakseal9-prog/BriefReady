"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RateLimiter = void 0;
exports.hashCode = hashCode;
exports.checkCode = checkCode;
exports.generateCode = generateCode;
const crypto_1 = require("crypto");
function hashCode(code) { return (0, crypto_1.createHash)('sha256').update(code).digest(); }
function checkCode(code, hash) { return (0, crypto_1.timingSafeEqual)(hashCode(code), hash); }
function generateCode() { return (0, crypto_1.randomBytes)(3).toString('hex').toUpperCase(); }
class RateLimiter {
    limit;
    windowMs;
    hits = new Map();
    constructor(limit, windowMs) {
        this.limit = limit;
        this.windowMs = windowMs;
    }
    check(key) { const now = Date.now(); const hit = this.hits.get(key); if (!hit || hit.reset <= now) {
        this.hits.set(key, { count: 1, reset: now + this.windowMs });
        return true;
    } if (hit.count >= this.limit)
        return false; hit.count++; return true; }
}
exports.RateLimiter = RateLimiter;
