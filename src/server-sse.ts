#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import { z } from "zod";

const DAD_JOKES_API_BASE = "https://icanhazdadjoke.com";
const PORT = process.env.PORT ? parseInt(process.env.PORT) : 8080;

// Helper function for making dad jokes API requests
async function makeDadJokesRequest<T>(url: string): Promise<T | null> {
  const headers = {
    Accept: "application/json",
  };

  try {
    const response = await fetch(url, { headers });
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return (await response.json()) as T;
  } catch (error) {
    console.error("Error making dad jokes request:", error);
    return null;
  }
}

interface DadJoke {
  id: string;
  joke: string;
  status: number;
}

// Create server instance
const server = new McpServer({
  name: "dadjokes",
  version: "1.0.0",
  capabilities: {
    resources: {},
    tools: {},
  },
});

// Register dad jokes tools
server.tool(
  "get_joke",
  "Get a random dad joke",
  {},
  async () => {
    const jokeData = await makeDadJokesRequest<DadJoke>(DAD_JOKES_API_BASE);

    if (!jokeData) {
      return {
        content: [
          {
            type: "text",
            text: "Failed to retrieve dad joke",
          },
        ],
      };
    }

    return {
      content: [
        {
          type: "text",
          text: jokeData.joke,
        },
      ],
    };
  },
);

server.tool(
  "get_joke_by_id",
  "Get a specific dad joke by ID",
  {
    id: z.string().describe("The ID of the joke to retrieve"),
  },
  async ({ id }) => {
    const jokeData = await makeDadJokesRequest<DadJoke>(`${DAD_JOKES_API_BASE}/j/${id}`);

    if (!jokeData) {
      return {
        content: [
          {
            type: "text",
            text: `Failed to retrieve dad joke with ID: ${id}`,
          },
        ],
      };
    }

    return {
      content: [
        {
          type: "text",
          text: jokeData.joke,
        },
      ],
    };
  },
);

async function main() {
  // For SSE transport, we need to handle HTTP ourselves
  // The SDK's SSEServerTransport is designed for integration into existing servers
  // For simplicity, let's use the stdio transport which works reliably

  // Import the stdio transport instead
  const { StdioServerTransport } = await import("@modelcontextprotocol/sdk/server/stdio.js");
  const transport = new StdioServerTransport();

  await server.connect(transport);
  console.error(`Dad Jokes MCP Server running on stdio`);
  console.error(`Note: This needs to be wrapped for HTTP/SSE deployment`);
}

main().catch((error) => {
  console.error("Fatal error in main():", error);
  process.exit(1);
});