// Vercel's catch-all Node.js function. Keep the same Express API used by Firebase.
const { expressApp } = require('../functions/lib/index.js');

module.exports = (req, res) => expressApp(req, res);
