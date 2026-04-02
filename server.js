import express from "express";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";
import { execSync } from "child_process";

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3333;
let totalRequests = 0;

function createServer() {
  const server = new McpServer({ name: "leak-repro-test", version: "1.0.0" });

  server.tool("get_greeting", "Returns a greeting message", {}, async () => ({
    content: [
      { type: "text", text: "Hello from the MCP test server!" },
    ],
  }));

  server.tool(
    "echo",
    "Echoes back the input",
    { message: z.string() },
    async ({ message }) => ({
      content: [{ type: "text", text: `Echo: ${message}` }],
    }),
  );

  return server;
}

app.all("/mcp", async (req, res) => {
  totalRequests++;
  const reqId = totalRequests;
  console.log(`[${new Date().toISOString()}] #${reqId} ${req.method} request`);

  const server = createServer();
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
});

app.get("/status", (_req, res) => {
  try {
    const count = execSync(`lsof -i :${PORT} 2>/dev/null | grep ESTAB | wc -l`)
      .toString()
      .trim();
    // Subtract 2 for this status request's own connections
    const tcpConnections = Math.max(0, parseInt(count) - 2);
    res.json({ tcpConnections, totalRequests });
  } catch {
    res.json({ tcpConnections: -1, totalRequests });
  }
});

app.listen(PORT, () => {
  console.log(`MCP test server running at http://localhost:${PORT}/mcp`);
  console.log(`Status endpoint:          http://localhost:${PORT}/status`);
});
