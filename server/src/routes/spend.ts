import { Router } from "express";
import { parseFilters, summarize, clusterSummaries } from "../services/aggregation.js";
import { cacheKey, getOrCompute } from "../services/cache.js";

export const spendRouter = Router();

// GET /api/summary — global KPI strip values
spendRouter.get("/summary", async (req, res, next) => {
  try {
    const filters = parseFilters(req.query as never);
    const data = await getOrCompute(cacheKey("summary", filters), () => summarize(filters));
    res.json(data);
  } catch (err) {
    next(err);
  }
});

// GET /api/clusters — ClusterSummary[] for all three clusters
spendRouter.get("/clusters", async (req, res, next) => {
  try {
    const filters = parseFilters(req.query as never);
    const data = await getOrCompute(cacheKey("clusters", filters), () => clusterSummaries(filters));
    res.json(data);
  } catch (err) {
    next(err);
  }
});
