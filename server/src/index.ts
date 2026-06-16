import "dotenv/config";
import express from "express";
import cors from "cors";
import { spendRouter } from "./routes/spend.js";
import { venuesRouter } from "./routes/venues.js";

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api", spendRouter);
app.use("/api", venuesRouter);

app.use(
  (err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
);

const port = Number(process.env.PORT ?? 3001);
app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`);
});
