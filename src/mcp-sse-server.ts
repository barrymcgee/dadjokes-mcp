#!/usr/bin/env node
import { createServer, IncomingMessage, ServerResponse } from "http";
import { spawn, ChildProcess } from "child_process";

const PORT = process.env.PORT || 8080;
const sessions = new Map<string, ChildProcess>();

console.error(`Starting MCP SSE server on port ${PORT}`);

const server = createServer((req: IncomingMessage, res: ServerResponse) => {
  // Handle CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(200);
    res.end();
    return;
  }

  // SSE endpoint - this is where client connects to receive messages
  if (req.method === "GET" && (req.url === "/" || req.url === "/sse")) {
    console.error(`New SSE connection from ${req.socket.remoteAddress}`);

    // Set SSE headers
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
    });

    // Generate session ID
    const sessionId = Math.random().toString(36).substring(7);

    // Start MCP server process
    const mcp: ChildProcess = spawn("node", ["build/index.js"], {
      stdio: ["pipe", "pipe", "inherit"],
      env: { ...process.env }
    });

    sessions.set(sessionId, mcp);

    // CRITICAL: Send the endpoint event first - this tells the client where to POST
    // The endpoint must be a full URL, not a relative path
    const endpointUrl = `https://dadjokes-restless-field-2789.fly.dev/message/${sessionId}`;
    const endpointMessage = {
      type: "endpoint",
      endpoint: endpointUrl
    };
    res.write(`event: endpoint\ndata: ${JSON.stringify(endpointMessage)}\n\n`);
    console.error(`Sent endpoint event: ${JSON.stringify(endpointMessage)}`);

    // Forward MCP stdout to SSE as message events
    mcp.stdout?.on("data", (data: Buffer) => {
      const lines = data.toString().split("\n");
      for (const line of lines) {
        if (line.trim()) {
          console.error("MCP -> Client:", line);
          // Send as message event
          res.write(`event: message\ndata: ${line}\n\n`);
        }
      }
    });

    // Handle client disconnect
    req.on("close", () => {
      console.error(`Client disconnected (session: ${sessionId})`);
      mcp.kill();
      sessions.delete(sessionId);
    });

    mcp.on("exit", (code) => {
      console.error(`MCP process exited with code ${code} (session: ${sessionId})`);
      sessions.delete(sessionId);
      res.end();
    });

    mcp.on("error", (err) => {
      console.error(`MCP process error (session: ${sessionId}):`, err);
      sessions.delete(sessionId);
      res.end();
    });

  }
  // Message endpoint - this is where client POSTs messages
  else if (req.method === "POST" && req.url?.startsWith("/message/")) {
    const sessionId = req.url.split("/")[2];
    const mcp = sessions.get(sessionId);

    if (!mcp) {
      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Session not found" }));
      return;
    }

    let body = "";
    req.on("data", (chunk) => {
      body += chunk.toString();
    });
    req.on("end", () => {
      console.error(`Client -> MCP (session: ${sessionId}):`, body);

      // Send the message to the MCP server via stdin
      mcp.stdin?.write(body + "\n");

      // Respond to the client
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "ok" }));
    });
  }
  else {
    res.writeHead(404);
    res.end("Not Found");
  }
});

server.listen(PORT, () => {
  console.error(`MCP SSE server listening on port ${PORT}`);
  console.error(`SSE endpoint: http://localhost:${PORT}/sse`);
  console.error(`Message endpoint: http://localhost:${PORT}/message/{sessionId}`);
});