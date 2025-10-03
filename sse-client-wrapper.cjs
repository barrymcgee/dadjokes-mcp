#!/usr/bin/env node

const https = require('https');
const http = require('http');

const SSE_URL = process.argv[2] || 'https://dadjokes-restless-field-2789.fly.dev/sse';

function connectSSE() {
  const url = new URL(SSE_URL);
  const client = url.protocol === 'https:' ? https : http;

  const req = client.request(url, {
    method: 'GET',
    headers: {
      'Accept': 'text/event-stream',
      'Cache-Control': 'no-cache',
    }
  }, (res) => {
    console.error('Connected to SSE server');

    let dataBuffer = '';

    res.on('data', (chunk) => {
      const text = chunk.toString();
      const lines = text.split('\n');

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data.trim()) {
            // Write MCP responses to stdout
            process.stdout.write(data + '\n');
          }
        }
      }
    });

    res.on('end', () => {
      console.error('SSE connection ended');
      process.exit(1);
    });

    res.on('error', (err) => {
      console.error('Response error:', err.message);
      process.exit(1);
    });
  });

  req.on('error', (err) => {
    console.error('Connection error:', err.message);
    process.exit(1);
  });

  // Handle stdin - send MCP requests to server through the same connection
  let stdinBuffer = '';

  process.stdin.on('data', (chunk) => {
    stdinBuffer += chunk.toString();
    const lines = stdinBuffer.split('\n');
    stdinBuffer = lines.pop() || '';

    for (const line of lines) {
      if (line.trim()) {
        // Send to server via request body
        req.write(line + '\n');
      }
    }
  });

  process.stdin.on('end', () => {
    req.end();
    process.exit(0);
  });

  // Keep connection open but end the request headers
  // This allows the response to start streaming while we can still write to request body
  req.flushHeaders();
}

connectSSE();
