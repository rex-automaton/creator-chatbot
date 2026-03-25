import express from "express";
import { runIngestion } from "./ingest.js";

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3001;
const WORKER_API_SECRET = process.env.WORKER_API_SECRET;

// Auth middleware
function requireAuth(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  if (!WORKER_API_SECRET) {
    // No secret configured — skip auth (useful for local dev without secret)
    next();
    return;
  }
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token || token !== WORKER_API_SECRET) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
}

// Health check
app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Ingest trigger endpoint
app.post("/ingest", requireAuth, (req, res) => {
  const { creatorId } = req.body as { creatorId?: string };

  if (!creatorId || typeof creatorId !== "string") {
    res.status(400).json({ error: "creatorId is required" });
    return;
  }

  // Respond immediately and run ingestion async
  res.json({ status: "started", creatorId });

  runIngestion(creatorId).catch((err) => {
    console.error(`[server] Ingestion error for ${creatorId}:`, err);
  });
});

app.listen(PORT, () => {
  console.log(`[worker] Server running on port ${PORT}`);
});
