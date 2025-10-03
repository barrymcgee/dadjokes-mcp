#!/usr/bin/env node
import { spawn } from "child_process";
import { createServer } from "http";

const PORT = process.env.PORT || 8080;
const MCP_COMMAND = process.argv[2] || "node";
const MCP_ARGS = process.argv.slice(3);

console.error(`Starting HTTP/SSE wrapper on port ${PORT}`);
console.error(`MCP command: ${MCP_COMMAND} ${MCP_ARGS.join(" ")}`);

const server = createServer((req, res) => {
  // Handle CORS
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(200);
    res.end();
    return;
  }

  // Only handle SSE endpoint
  if (req.url !== "/sse" && req.url !== "/") {
    res.writeHead(404);
    res.end("Not Found");
    return;
  }

  console.error(`New connection from ${req.socket.remoteAddress}`);

  // Set SSE headers
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });

  // Spawn MCP server process
  const mcp = spawn(MCP_COMMAND, MCP_ARGS, {
    stdio: ["pipe", "pipe", "inherit"],
  });

  let buffer = "";

  // Forward MCP stdout to SSE
  mcp.stdout.on("data", (data) => {
    buffer += data.toString();
    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      if (line.trim()) {
        res.write(`data: ${line}\n\n`);
      }
    }
  });

  // Handle client messages
  let reqBuffer = "";
  req.on("data", (chunk) => {
    reqBuffer += chunk.toString();
    const lines = reqBuffer.split("\n");
    reqBuffer = lines.pop() || "";

    for (const line of lines) {
      if (line.trim()) {
        mcp.stdin.write(line + "\n");
      }
    }
  });

  // Cleanup on disconnect
  req.on("close", () => {
    console.error("Client disconnected");
    mcp.kill();
    res.end();
  });

  mcp.on("error", (err) => {
    console.error("MCP process error:", err);
    res.end();
  });

  mcp.on("exit", (code) => {
    console.error(`MCP process exited with code ${code}`);
    res.end();
  });
});

server.listen(PORT, () => {
  console.error(`HTTP/SSE server listening on port ${PORT}`);
});
