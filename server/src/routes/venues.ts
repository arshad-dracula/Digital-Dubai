import { Router } from "express";
import { aggregateVenues, parseFilters } from "../services/aggregation.js";
import { cacheKey, getOrCompute } from "../services/cache.js";

export const venuesRouter = Router();

// GET /api/venues — AggregatedVenue[] sorted per FilterState.sort_by
venuesRouter.get("/venues", async (req, res, next) => {
  try {
    const filters = parseFilters(req.query as never);
    const cluster = req.query.cluster ? String(req.query.cluster) : undefined;
    const sortBy = req.query.sort_by === "tx_count" ? "tx_count" : "total_spend";
    const key = cacheKey("venues", { filters, cluster, sortBy });
    const data = await getOrCompute(key, () => aggregateVenues(filters, { cluster, sortBy }));
    res.json(data);
  } catch (err) {
    next(err);
  }
});

// GET /api/venue/:id — full AggregatedVenue detail for the right panel
venuesRouter.get("/venue/:id", async (req, res, next) => {
  try {
    const filters = parseFilters(req.query as never);
    const key = cacheKey("venue", { filters, id: req.params.id });
    const data = await getOrCompute(key, async () => {
      const [venue] = await aggregateVenues(filters, { venueId: req.params.id });
      return venue ?? null;
    });
    if (!data) {
      res.status(404).json({ error: "venue not found or no transactions match filters" });
      return;
    }
    res.json(data);
  } catch (err) {
    next(err);
  }
});
