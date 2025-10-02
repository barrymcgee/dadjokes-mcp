# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is an MCP (Model Context Protocol) server that provides dad jokes from icanhazdadjoke.com. It's implemented as a CLI tool using the @modelcontextprotocol/sdk with stdio transport.

## Build and Development Commands

- **Build**: `npm run build` - Compiles TypeScript to JavaScript in `./build` and makes the output executable
- **Manual testing**: After building, run `node build/index.js` to start the MCP server

## Architecture

### MCP Server Structure

The application is a single-file MCP server (`src/index.ts`) that:
- Uses `StdioServerTransport` for communication (logs to stderr, data to stdout)
- Exposes two tools via the MCP protocol:
  - `get_joke` - Returns a random dad joke
  - `get_joke_by_id` - Retrieves a specific joke by ID

### API Integration

- Base API: `https://icanhazdadjoke.com`
- All requests must include `Accept: application/json` header
- Endpoint patterns:
  - Random joke: `GET /`
  - Specific joke: `GET /j/{id}`
- Response format: `{ id: string, joke: string, status: number }`

### Error Handling

- API errors are logged to stderr and return null from `makeDadJokesRequest`
- Tools return error messages in their content response when API calls fail
- Fatal errors in main() exit with code 1

## TypeScript Configuration

- Target: ES2022 with Node16 module resolution
- Strict mode enabled
- Output directory: `./build`
- Source directory: `./src`
