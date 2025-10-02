import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
const DAD_JOKES_API_BASE = "https://icanhazdadjoke.com";
// Helper function for making dad jokes API requests
async function makeDadJokesRequest(url) {
    const headers = {
        Accept: "application/json",
    };
    try {
        const response = await fetch(url, { headers });
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return (await response.json());
    }
    catch (error) {
        console.error("Error making dad jokes request:", error);
        return null;
    }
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
server.tool("get_joke", "Get a random dad joke", {}, async () => {
    const jokeData = await makeDadJokesRequest(DAD_JOKES_API_BASE);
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
});
server.tool("get_joke_by_id", "Get a specific dad joke by ID", {
    id: z.string().describe("The ID of the joke to retrieve"),
}, async ({ id }) => {
    const jokeData = await makeDadJokesRequest(`${DAD_JOKES_API_BASE}/j/${id}`);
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
});
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("Dad Jokes MCP Server running on stdio");
}
main().catch((error) => {
    console.error("Fatal error in main():", error);
    process.exit(1);
});
