import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import express from "express";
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
// Set up Express and HTTP transport
const app = express();
app.use(express.json());
// Handler for both POST and GET requests
const handleMcpRequest = async (req, res) => {
    // Create a new transport for each request to prevent request ID collisions
    const transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
        enableJsonResponse: true,
    });
    res.on("close", () => {
        transport.close();
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
};
app.post("/mcp", handleMcpRequest);
app.get("/mcp", handleMcpRequest);
const port = parseInt(process.env.PORT || "3000");
app.listen(port, () => {
    console.log(`Dad Jokes MCP Server running on http://localhost:${port}/mcp`);
}).on("error", (error) => {
    console.error("Server error:", error);
    process.exit(1);
});
