#!/usr/bin/env node

import "dotenv/config";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { AxurClient } from "./client.js";
import { registerTicketsTool } from "./tools/tickets.js";
import { registerTicketDetailsTool } from "./tools/ticket-details.js";
import { registerTicketStatsTool } from "./tools/ticket-stats.js";

const token = process.env.AXUR_API_TOKEN;
if (!token) {
  console.error("AXUR_API_TOKEN environment variable is required");
  process.exit(1);
}

const client = new AxurClient(token);

const server = new McpServer({
  name: "axur-mcp",
  version: "1.0.0",
});

registerTicketsTool(server, client);
registerTicketDetailsTool(server, client);
registerTicketStatsTool(server, client);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
