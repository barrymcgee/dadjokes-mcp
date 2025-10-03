# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is an MCP (Model Context Protocol) server that provides dad jokes from icanhazdadjoke.com. It's implemented as an HTTP server using the @modelcontextprotocol/sdk with Streamable HTTP transport.

## Build and Development Commands

- **Build**: `npm run build` - Compiles TypeScript to JavaScript in `./build`
- **Start**: `npm start` - Starts the HTTP server (requires build first)
- **Dev**: `npm run dev` - Builds and starts the server in one command
- **Port configuration**: Set `PORT` environment variable (defaults to 3000)
  - Example: `PORT=8080 npm start`

## Architecture

### MCP Server Structure

The application is a single-file MCP server (`src/index.ts`) that:
- Uses `StreamableHTTPServerTransport` with Express.js for HTTP communication
- Listens on `/mcp` endpoint for POST requests
- Creates a new transport per request to prevent ID collisions
- Exposes two tools via the MCP protocol:
  - `get_joke` - Returns a random dad joke
  - `get_joke_by_id` - Retrieves a specific joke by ID

### Client Configuration

To connect an MCP client to this server, add to your MCP config:

```json
{
  "mcpServers": {
    "dadjokes": {
      "type": "streamable-http",
      "url": "http://localhost:3000/mcp"
    }
  }
}
```

### API Integration

- Base API: `https://icanhazdadjoke.com`
- All requests must include `Accept: application/json` header
- Endpoint patterns:
  - Random joke: `GET /`
  - Specific joke: `GET /j/{id}`
- Response format: `{ id: string, joke: string, status: number }`

### Error Handling

- API errors are logged to console and return null from `makeDadJokesRequest`
- Tools return error messages in their content response when API calls fail
- Server errors exit with code 1

## TypeScript Configuration

- Target: ES2022 with Node16 module resolution
- Strict mode enabled
- Output directory: `./build`
- Source directory: `./src`
