"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MockEmailParser = void 0;
class MockEmailParser {
    async parse({ content }) { const name = content.match(/(?:hi|hello|dear)\s+([a-z]+(?:\s+[a-z]+)?)/i)?.[1] || ''; const objective = content.match(/(?:looking for|need|project)\s+([^.!?]+)/i)?.[1]?.trim() || ''; const missingInfo = []; if (!objective)
        missingInfo.push('Objective'); if (!/deliverable|website|campaign|report|design/i.test(content))
        missingInfo.push('Deliverables'); return { title: name ? `${name}'s project` : 'Project brief', objective, deliverables: [], missingInfo }; }
}
exports.MockEmailParser = MockEmailParser;
