// Vercel API route for /api/tools (free tools: ATS checker keywords and usage counts).
// Add new actions in server/core/toolsHandler.js, not new function files (Hobby plan cap).

import { handleTools } from '../server/core/toolsHandler.js';
import { applyCors } from '../server/core/cors.js';

export default async function handler(req, res) {
  applyCors(req, res);

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  return handleTools(req, res);
}
