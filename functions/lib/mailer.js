"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConsoleMailer = void 0;
class ConsoleMailer {
    async send(input) { console.log(`[BriefReady] To ${input.to}: Brief ${input.briefId}, code ${input.code}, link ${input.link}`); }
}
exports.ConsoleMailer = ConsoleMailer;
