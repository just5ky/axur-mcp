import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { AxurClient } from "../client.js";

const DetailActions = z.enum(["fields", "texts", "snapshots", "attachments", "lifecycle", "takedown", "timeline"]);

const TicketDetailsInput = z.object({
  action: DetailActions.describe(
    "Action: fields (ticket field values), texts (comments/descriptions/evidence), snapshots (detection snapshots — domain, ISP, content), attachments (list attachments for a detection), lifecycle (available state transitions), takedown (takedown options), timeline (ticket timeline history)"
  ),
  ticketKey: z.string().describe("Ticket key (required for all actions)"),
  detectionIndex: z.number().optional().describe("Detection index (required for snapshots and attachments, default 0)"),
});

export function registerTicketDetailsTool(server: McpServer, client: AxurClient) {
  server.tool(
    "ticket_details",
    "Retrieve detailed ticket information from Axur: field values, texts/comments, detection snapshots, attachments, lifecycle transitions, takedown options, and timeline.",
    TicketDetailsInput.shape,
    async (input) => {
      const { action, ticketKey } = input;
      const detectionIndex = input.detectionIndex ?? 0;

      let result: unknown;

      switch (action) {
        case "fields":
          result = await client.get(`/tickets-core/tickets/${ticketKey}`);
          break;

        case "texts":
          result = await client.get(`/tickets-texts/texts/tickets/${ticketKey}`);
          break;

        case "snapshots":
          result = await client.get(
            `/tickets-snapshots/snapshots/tickets/${ticketKey}/detections/${detectionIndex}/merge`
          );
          break;

        case "attachments":
          result = await client.get(
            `/tickets-attachments/attachments/tickets/${ticketKey}/detections/${detectionIndex}`
          );
          break;

        case "lifecycle":
          result = await client.get(`/tickets-lifecycle/lifecycle/tickets/${ticketKey}/transitions`);
          break;

        case "takedown":
          result = await client.get(`/tickets-takedown/takedown/tickets/${ticketKey}`);
          break;

        case "timeline":
          result = await client.get(`/tickets-timeline/timelines/ticket-history/${ticketKey}`);
          break;
      }

      return {
        content: [{ type: "text" as const, text: JSON.stringify(result, null, 2) }],
      };
    }
  );
}
