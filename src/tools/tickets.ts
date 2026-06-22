import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { AxurClient } from "../client.js";

const TicketActions = z.enum(["list", "get", "bulk_get", "history", "types"]);

const TicketsInput = z.object({
  action: TicketActions.describe(
    "Action to perform: list (search/filter tickets), get (single ticket by key), bulk_get (multiple tickets by keys), history (ticket history), types (supported ticket types)"
  ),
  ticketKey: z.string().optional().describe("Ticket key (required for get, history)"),
  ticketKeys: z.string().optional().describe("Comma-separated ticket keys (required for bulk_get)"),
  filter: z.string().optional().describe(
    "Query filter for list action. Example: 'current.type=phishing&current.status=open&current.open.date=ge2024-01-01'"
  ),
  page: z.number().optional().describe("Page number (default 1)"),
  pageSize: z.number().optional().describe("Page size (default 50)"),
  sortBy: z.string().optional().describe("Sort field. Example: 'ticket.creation.date'"),
  order: z.enum(["asc", "desc"]).optional().describe("Sort order"),
  timezone: z.string().optional().describe("UTC offset. Example: '-03:00' or 'Z'"),
  include: z.string().optional().describe(
    "Fields to include for list/get: 'fields,snapshots,texts,attachments'. Default is all."
  ),
});

export function registerTicketsTool(server: McpServer, client: AxurClient) {
  server.tool(
    "tickets",
    "Search, retrieve, and inspect Axur platform tickets. Actions: list (filter/search tickets), get (single ticket), bulk_get (multiple tickets by keys), history (ticket change history), types (list supported ticket types).",
    TicketsInput.shape,
    async (input) => {
      const { action } = input;

      let result: unknown;

      switch (action) {
        case "list": {
          const params: Record<string, string | undefined> = {
            page: input.page?.toString(),
            pageSize: input.pageSize?.toString(),
            sortBy: input.sortBy,
            order: input.order,
            timezone: input.timezone,
            include: input.include,
          };

          const path = input.filter
            ? `/tickets-api/tickets?${input.filter}`
            : "/tickets-api/tickets";

          result = await client.get(path, params);
          break;
        }

        case "get": {
          if (!input.ticketKey) throw new Error("ticketKey is required for 'get' action");
          result = await client.get(`/tickets-api/ticket/${input.ticketKey}`, {
            timezone: input.timezone,
            include: input.include,
          });
          break;
        }

        case "bulk_get": {
          if (!input.ticketKeys) throw new Error("ticketKeys is required for 'bulk_get' action");
          result = await client.get("/tickets-api/ticket", {
            keys: input.ticketKeys,
            timezone: input.timezone,
            include: input.include,
          });
          break;
        }

        case "history": {
          if (!input.ticketKey) throw new Error("ticketKey is required for 'history' action");
          result = await client.get(`/tickets-api/ticket-history/${input.ticketKey}`, {
            timezone: input.timezone,
            include: input.include,
          });
          break;
        }

        case "types": {
          result = await client.get("/tickets-core/fields/types");
          break;
        }
      }

      return {
        content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
      };
    }
  );
}
