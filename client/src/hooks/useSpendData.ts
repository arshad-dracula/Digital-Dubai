import { useEffect } from "react";
import { useFilterStore, filtersToQuery } from "../store/filterStore";
import { useVenueStore } from "../store/venueStore";
import type { AggregatedVenue, ClusterSummary, GlobalSummary } from "../types";
import { MOCK_VENUES, applyFilters, getMockSummary, getMockClusters } from "../data/mockData";
import type { FilterState } from "../types";
import { useMockDataOnly } from "../config/runtime";

function mockFallback(filters: FilterState) {
  const venues = applyFilters(MOCK_VENUES, filters)
    .sort((a, b) => b.total_spend - a.total_spend);
  const clusters = getMockClusters(venues);
  const summary = getMockSummary(venues);
  return { venues, clusters, summary };
}

export function useSpendData() {
  const filters = useFilterStore((s) => s.filters);
  const { setVenues, setClusters, setSummary, setLoading, activeVenue, setActiveVenue } =
    useVenueStore();

  useEffect(() => {
    const qs = filtersToQuery(filters);
    setLoading(true);

    if (useMockDataOnly()) {
      const { venues, clusters, summary } = mockFallback(filters);
      setVenues(venues);
      setClusters(clusters);
      setSummary(summary);
      setLoading(false);
      return;
    }

    const controller = new AbortController();

    const get = <T,>(url: string): Promise<T> =>
      fetch(url, { signal: controller.signal }).then((r) => {
        if (!r.ok) throw new Error(`${url} → ${r.status}`);
        return r.json() as Promise<T>;
      });

    Promise.all([
      get<AggregatedVenue[]>(`/api/venues?${qs}&sort_by=${filters.sort_by}`),
      get<ClusterSummary[]>(`/api/clusters?${qs}`),
      get<GlobalSummary>(`/api/summary?${qs}`),
      activeVenue
        ? get<AggregatedVenue | null>(`/api/venue/${activeVenue.venue_id}?${qs}`).catch(() => null)
        : Promise.resolve(undefined),
    ])
      .then(([venues, clusters, summary, refreshedVenue]) => {
        setVenues(venues);
        setClusters(clusters);
        setSummary(summary);
        if (refreshedVenue !== undefined) setActiveVenue(refreshedVenue);
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        // API unavailable — use mock data so UI stays functional
        const { venues, clusters, summary } = mockFallback(filters);
        setVenues(venues);
        setClusters(clusters);
        setSummary(summary);
      })
      .finally(() => setLoading(false));

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, activeVenue?.venue_id]);
}
