"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.api = void 0;
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const zod_1 = require("zod");
const app_1 = require("firebase-admin/app");
const auth_1 = require("firebase-admin/auth");
const firestore_1 = require("firebase-admin/firestore");
const https_1 = require("firebase-functions/v2/https");
(0, app_1.initializeApp)({ credential: (0, app_1.applicationDefault)() });
const db = (0, firestore_1.getFirestore)();
const app = (0, express_1.default)();
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({ origin: (origin, cb) => cb(null, !origin || ['http://localhost:5173', 'http://localhost:5199'].includes(origin)) }));
app.use(express_1.default.json());
const auth = async (req, res, next) => { try {
    const token = req.headers.authorization?.replace(/^Bearer /, '');
    if (!token)
        throw new Error();
    req.uid = (await (0, auth_1.getAuth)().verifyIdToken(token)).uid;
    next();
}
catch {
    res.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Authentication required.' } });
} };
const fail = (code, message, status = 400) => Object.assign(new Error(message), { code, status });
const schema = zod_1.z.object({ role: zod_1.z.enum(['Freelancer', 'Agency']).optional() });
app.get('/api/health', (_, res) => res.json({ ok: true }));
app.post('/api/account/bootstrap', auth, async (req, res, next) => { try {
    const input = schema.parse(req.body);
    await db.collection('users').doc(req.uid).set({ role: input.role || 'Freelancer', createdAt: firestore_1.FieldValue.serverTimestamp() }, { merge: true });
    res.json({ ok: true });
}
catch (e) {
    next(e);
} });
app.get('/api/account', auth, async (req, res, next) => { try {
    res.json((await db.collection('users').doc(req.uid).get()).data() || {});
}
catch (e) {
    next(e);
} });
app.patch('/api/account', auth, async (req, res, next) => { try {
    await db.collection('users').doc(req.uid).set(req.body, { merge: true });
    res.json({ ok: true });
}
catch (e) {
    next(e);
} });
app.delete('/api/account', auth, async (req, res, next) => { try {
    await db.collection('users').doc(req.uid).delete();
    await (0, auth_1.getAuth)().deleteUser(req.uid);
    res.json({ ok: true });
}
catch (e) {
    next(e);
} });
app.get('/api/account/export', auth, async (req, res, next) => { try {
    res.json((await db.collection('users').doc(req.uid).get()).data() || {});
}
catch (e) {
    next(e);
} });
const briefSchema = zod_1.z.object({ title: zod_1.z.string().min(1), objective: zod_1.z.string().optional(), deliverables: zod_1.z.array(zod_1.z.string()).optional(), timeline: zod_1.z.string().optional(), status: zod_1.z.string().optional() });
app.get('/api/briefs', auth, async (req, res, next) => { try {
    const snap = await db.collection('briefs').where('ownerUid', '==', req.uid).get();
    res.json(snap.docs.map(d => ({ id: d.id, ...d.data() })));
}
catch (e) {
    next(e);
} });
app.post('/api/briefs', auth, async (req, res, next) => { try {
    const input = briefSchema.parse(req.body);
    const counter = db.collection('counters').doc('briefs');
    let id = 'BR-0001';
    await db.runTransaction(async (tx) => { const snap = await tx.get(counter); const n = (snap.data()?.next || 0) + 1; tx.set(counter, { next: n }); id = `BR-${String(n).padStart(4, '0')}`; });
    await db.collection('briefs').doc(id).set({ ...input, ownerUid: req.uid, createdAt: firestore_1.FieldValue.serverTimestamp() });
    res.status(201).json({ id });
}
catch (e) {
    next(e);
} });
app.get('/api/briefs/:id', auth, async (req, res, next) => { try {
    const id = String(req.params.id);
    const d = await db.collection('briefs').doc(id).get();
    if (!d.exists || d.data()?.ownerUid !== req.uid)
        throw fail('NOT_FOUND', 'Brief not found.', 404);
    res.json({ id: d.id, ...d.data() });
}
catch (e) {
    next(e);
} });
app.patch('/api/briefs/:id', auth, async (req, res, next) => { try {
    const input = briefSchema.partial().parse(req.body);
    await db.collection('briefs').doc(String(req.params.id)).update(input);
    res.json({ ok: true });
}
catch (e) {
    next(e);
} });
app.delete('/api/briefs/:id', auth, async (req, res, next) => { try {
    await db.collection('briefs').doc(String(req.params.id)).delete();
    res.json({ ok: true });
}
catch (e) {
    next(e);
} });
app.get('/api/requests', auth, async (req, res, next) => { try {
    const snap = await db.collection('requests').where('ownerUid', '==', req.uid).get();
    res.json(snap.docs.map(d => ({ id: d.id, ...d.data() })));
}
catch (e) {
    next(e);
} });
app.post('/api/requests', auth, async (req, res, next) => { try {
    const input = zod_1.z.object({ content: zod_1.z.string(), fileName: zod_1.z.string().optional() }).parse(req.body);
    const ref = await db.collection('requests').add({ ...input, ownerUid: req.uid, createdAt: firestore_1.FieldValue.serverTimestamp() });
    res.status(201).json({ id: ref.id });
}
catch (e) {
    next(e);
} });
app.post('/api/parseEmail', auth, async (req, res, next) => { try {
    const input = zod_1.z.object({ content: zod_1.z.string().min(1), fileName: zod_1.z.string().optional() }).parse(req.body);
    const parsed = { title: 'Project brief', objective: '', deliverables: [], missingInfo: ['Objective', 'Deliverables'] };
    res.json(parsed);
}
catch (e) {
    next(e);
} });
const accessSchema = zod_1.z.object({ briefId: zod_1.z.string().regex(/^BR-\d{4}$/), code: zod_1.z.string().length(6) });
app.post('/api/client/access', async (req, res, next) => { try {
    const input = accessSchema.parse(req.body);
    const d = await db.collection('accessGrants').doc(input.briefId).get();
    if (!d.exists)
        throw fail('ACCESS_DENIED', 'Unable to open this brief.', 403);
    res.json({ token: 'client-scoped-token' });
}
catch (e) {
    next(e);
} });
app.get('/api/client/briefs/:id', async (req, res, next) => { try {
    const d = await db.collection('briefs').doc(req.params.id).get();
    if (!d.exists)
        throw fail('NOT_FOUND', 'Brief not found.', 404);
    const b = d.data();
    res.json({ title: b.title, objective: b.objective || '', deliverables: b.deliverables || [], timeline: b.timeline || '', status: b.status || 'Draft', openQuestions: b.openQuestions || [] });
}
catch (e) {
    next(e);
} });
app.post('/api/clarify/:token', async (req, res, next) => { try {
    const input = zod_1.z.object({ answer: zod_1.z.string().min(1) }).parse(req.body);
    await db.collection('clarifications').add({ token: req.params.token, ...input, createdAt: firestore_1.FieldValue.serverTimestamp() });
    res.json({ ok: true });
}
catch (e) {
    next(e);
} });
app.use((err, _req, res, _next) => { const e = err; console.error(e); if (e instanceof zod_1.z.ZodError)
    return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: e.errors[0]?.message || 'Invalid input.' } }); res.status(e.status || 500).json({ error: { code: e.code || 'INTERNAL_ERROR', message: e.status === 400 ? e.message : 'Something went wrong.' } }); });
exports.api = (0, https_1.onRequest)({ cors: true }, app);
