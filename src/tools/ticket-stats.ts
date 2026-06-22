import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { AxurClient } from "../client.js";

const StatsActions = z.enum([
  "count_by_status",
  "incident_by_type",
  "takedown_metrics",
  "internal_treatment",
  "takedown_uptime",
  "treatment_uptime",
  "global_median",
  "global_mean",
  "segment_median",
  "segment_mean",
]);

const TicketStatsInput = z.object({
  action: StatsActions.describe(
    "Stats action: count_by_status, incident_by_type, takedown_metrics, internal_treatment, takedown_uptime, treatment_uptime, global_median, global_mean, segment_median, segment_mean"
  ),
  from: z.string().optional().describe("Start date (YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss). Required for most actions. Max 90-day range."),
  to: z.string().optional().describe("End date (YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss). Required for all actions."),
  status: z.string().optional().describe("Ticket status for count_by_status: open, quarantine, incident, treatment, closed"),
  customer: z.string().optional().describe("Customer name filter"),
  ticketTypes: z.string().optional().describe("Comma-separated ticket types. Example: 'phishing,paid-search'"),
  assets: z.string().optional().describe("Asset key filter"),
  timezone: z.string().optional().describe("UTC offset. Example: '-03:00'"),
});

const STATS_PATHS: Record<string, string> = {
  count_by_status: "/tickets-api/stats/customer",
  incident_by_type: "/tickets-api/stats/incident/count/ticket-types",
  takedown_metrics: "/tickets-api/stats/takedown",
  internal_treatment: "/tickets-api/stats/internal-treatment",
  takedown_uptime: "/tickets-api/stats/takedown/uptime",
  treatment_uptime: "/tickets-api/stats/internal-treatment/uptime",
  global_median: "/tickets-api/stats/incident/customer/global/median",
  global_mean: "/tickets-api/stats/incident/customer/global/mean",
  segment_median: "/tickets-api/stats/incident/customer/market-segment/median",
  segment_mean: "/tickets-api/stats/incident/customer/market-segment/mean",
};

export function registerTicketStatsTool(server: McpServer, client: AxurClient) {
  server.tool(
    "ticket_stats",
    "Retrieve Axur ticket statistics: counts by status, incidents by threat type, takedown/treatment metrics and uptime, global and market-segment incident medians/means. Note: from/to date range must not exceed 90 days.",
    TicketStatsInput.shape,
    async (input) => {
      const path = STATS_PATHS[input.action];
      if (!path) throw new Error(`Unknown stats action: ${input.action}`);

      const params: Record<string, string | undefined> = {
        from: input.from,
        to: input.to,
        status: input.status,
        customer: input.customer,
        ticketTypes: input.ticketTypes,
        assets: input.assets,
        timezone: input.timezone,
      };

      const result = await client.get(path, params);

      return {
        content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
      };
    }
  );
}
