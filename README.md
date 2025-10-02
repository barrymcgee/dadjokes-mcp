# Dad Jokes MCP Server

A Model Context Protocol (MCP) server that provides dad jokes from [icanhazdadjoke.com](https://icanhazdadjoke.com). This server can run locally via stdio or remotely on Fly.io.

## Features

- **get_joke** - Fetches a random dad joke
- **get_joke_by_id** - Retrieves a specific dad joke by ID

## Installation

### Option 1: Using with Claude Desktop (Local)

1. Build the server:
   ```bash
   npm install
   npm run build
   ```

2. Add to your Claude Desktop configuration file:

   **macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
   **Windows:** `%APPDATA%\Claude\claude_desktop_config.json`

   ```json
   {
     "mcpServers": {
       "dadjokes": {
         "command": "node",
         "args": ["/absolute/path/to/dadjokes/build/index.js"]
       }
     }
   }
   ```

3. Restart Claude Desktop

### Option 2: Using with Claude Code (Remote via Fly.io)

The server is already deployed at: **https://dadjokes-restless-field-2789.fly.dev**

Add to your Claude Code MCP configuration:

```bash
fly mcp add dadjokes --server https://dadjokes-restless-field-2789.fly.dev
```

Or manually configure in your Claude Code settings:

**macOS:** `~/Library/Application Support/Claude/claude_code_config.json`

```json
{
  "mcpServers": {
    "dadjokes": {
      "url": "https://dadjokes-restless-field-2789.fly.dev"
    }
  }
}
```

## Development

### Build
```bash
npm run build
```

### Test Locally
```bash
npm run build
node build/index.js
```

The server will start and listen for MCP protocol messages on stdio.

## Deployment to Fly.io

The server is deployed using `fly mcp wrap` which converts the stdio MCP server to HTTP/SSE for remote access.

### Deploy Your Own Instance

1. Install [flyctl](https://fly.io/docs/flyctl/install/)
2. Authenticate: `fly auth login`
3. Deploy: `fly deploy`

The Dockerfile automatically:
- Builds the TypeScript code
- Wraps the stdio server with `fly mcp wrap` for HTTP access
- Configures auto-stop/auto-start to minimize costs

## Project Structure

- `src/index.ts` - Main MCP server implementation
- `build/` - Compiled JavaScript output
- `Dockerfile` - Multi-stage build for Fly.io deployment
- `fly.toml` - Fly.io configuration

## API

The server connects to the [icanhazdadjoke.com API](https://icanhazdadjoke.com/api) which provides:
- Random jokes via `GET /`
- Specific jokes via `GET /j/{id}`

All requests include `Accept: application/json` header.

## License

ISC
