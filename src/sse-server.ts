#!/usr/bin/env node
import { createServer, IncomingMessage, ServerResponse } from "http";
import { spawn, ChildProcess } from "child_process";

const PORT = process.env.PORT || 8080;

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

  // Handle root endpoint for SSE
  if (req.url === "/" || req.url === "/sse") {
    console.error(`New SSE connection from ${req.socket.remoteAddress}`);

    // Set SSE headers
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
    });

    // Start the MCP server
    const mcp: ChildProcess = spawn("node", ["build/index.js"], {
      stdio: ["pipe", "pipe", "inherit"],
      env: { ...process.env }
    });

    // Send initial message to trigger MCP
    const initMessage = JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2024-11-05",
        capabilities: {},
        clientInfo: {
          name: "mcp-sse-client",
          version: "1.0.0"
        }
      }
    });

    mcp.stdin?.write(initMessage + "\n");
    console.error("Sent initialize message to MCP server");

    // Forward MCP stdout to SSE
    mcp.stdout?.on("data", (data: Buffer) => {
      const lines = data.toString().split("\n");
      for (const line of lines) {
        if (line.trim()) {
          console.error("MCP -> Client:", line);
          res.write(`data: ${line}\n\n`);
        }
      }
    });

    // Handle client disconnect
    req.on("close", () => {
      console.error("Client disconnected");
      mcp.kill();
    });

    mcp.on("exit", (code) => {
      console.error(`MCP process exited with code ${code}`);
      res.end();
    });

    mcp.on("error", (err) => {
      console.error("MCP process error:", err);
      res.end();
    });

  } else if (req.method === "POST" && req.url === "/message") {
    // Handle POST messages from client to send to MCP
    let body = "";
    req.on("data", (chunk) => {
      body += chunk.toString();
    });
    req.on("end", () => {
      console.error("Client -> MCP:", body);
      // Find the active MCP process and send the message
      // This is simplified - in production you'd manage sessions
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ status: "ok" }));
    });
  } else {
    res.writeHead(404);
    res.end("Not Found");
  }
});

server.listen(PORT, () => {
  console.error(`MCP SSE server listening on port ${PORT}`);
});