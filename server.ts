import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";

const SCORES_FILE = path.join(process.cwd(), "scores.json");

function getScores() {
  if (!fs.existsSync(SCORES_FILE)) {
    return [];
  }
  try {
    const data = fs.readFileSync(SCORES_FILE, "utf-8");
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
}

function saveScore(scoreData: any) {
  const scores = getScores();
  scores.push({
    ...scoreData,
    timestamp: new Date().toISOString()
  });
  // Keep only top 100
  scores.sort((a, b) => b.correct - a.correct);
  const topScores = scores.slice(0, 100);
  
  fs.writeFileSync(SCORES_FILE, JSON.stringify(topScores, null, 2));
  return topScores;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API routes FIRST
  app.get("/api/scores", (req, res) => {
    res.json(getScores());
  });

  app.post("/api/scores", (req, res) => {
    const { name, correct, total } = req.body;
    if (!name || correct === undefined || total === undefined) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    
    const newScores = saveScore({ name, correct, total });
    res.json(newScores);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
