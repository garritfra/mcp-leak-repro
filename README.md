# MCP Connection Leak Reproduction

Minimal MCP server to reproduce [n8n-io/n8n#25740](https://github.com/n8n-io/n8n/issues/25740) — MCP Client connections not properly closed after workflow execution.

## Setup

```bash
npm install
npm start
```

The server starts on port 3333 (override with `PORT` env var) and exposes:
- `POST/GET /mcp` — MCP endpoint (Streamable HTTP, two tools: `get_greeting` and `echo`)
- `GET /status` — Returns `{ tcpConnections, totalRequests }` using actual TCP connection count via `lsof`

## Reproducing the leak

### 1. Start the MCP server

```bash
npm start
```

### 2. Start n8n

```bash
cd /path/to/n8n && pnpm start
```

### 3. Import the test workflow

Import `workflow-mcp-leak-test.json` into n8n. It contains a Manual Trigger connected to an MCP Client node pointing at `http://localhost:3333/mcp`.

### 4. Run and observe

1. Click **Test workflow** several times
2. Check connections after each run:

```bash
curl -s http://localhost:3333/status | python3 -m json.tool
```

**Before fix:** `tcpConnections` climbs with each run, never returning to 0.

**After fix:** `tcpConnections` returns to 0 within a few seconds after each run.

### UI interactions

Opening the MCP Client node and clicking the Tool dropdown (triggers `listSearch`) or selecting a tool (triggers `resourceMapping`) also creates connections that should be cleaned up.
