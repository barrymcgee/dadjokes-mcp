#!/usr/bin/env node
import { spawn } from "child_process";
import { createInterface } from "readline";
// ANSI color codes for output
const colors = {
    reset: "\x1b[0m",
    green: "\x1b[32m",
    blue: "\x1b[34m",
    yellow: "\x1b[33m",
    red: "\x1b[31m",
    cyan: "\x1b[36m",
};
class MCPTestClient {
    serverProcess;
    rl;
    messageId = 1;
    constructor() {
        console.log(`${colors.cyan}🧪 MCP Test Client Starting...${colors.reset}\n`);
    }
    async start() {
        // Start the MCP server as a subprocess
        this.serverProcess = spawn("node", ["build/index.js"], {
            stdio: ["pipe", "pipe", "inherit"],
        });
        // Create readline interface for server stdout
        this.rl = createInterface({
            input: this.serverProcess.stdout,
            crlfDelay: Infinity,
        });
        // Handle server output
        this.rl.on("line", (line) => {
            try {
                const response = JSON.parse(line);
                this.handleResponse(response);
            }
            catch (e) {
                // Not JSON, ignore
            }
        });
        // Handle server exit
        this.serverProcess.on("exit", (code) => {
            console.log(`${colors.yellow}Server exited with code ${code}${colors.reset}`);
            process.exit(code);
        });
        // Run tests
        await this.runTests();
    }
    handleResponse(response) {
        console.log(`${colors.blue}📥 Response:${colors.reset}`);
        console.log(JSON.stringify(response, null, 2));
        console.log("");
    }
    sendMessage(message) {
        console.log(`${colors.green}📤 Sending:${colors.reset}`);
        console.log(JSON.stringify(message, null, 2));
        console.log("");
        this.serverProcess.stdin.write(JSON.stringify(message) + "\n");
    }
    async sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
    async runTests() {
        console.log(`${colors.cyan}═══════════════════════════════════════════${colors.reset}`);
        console.log(`${colors.cyan}   Running MCP Server Tests${colors.reset}`);
        console.log(`${colors.cyan}═══════════════════════════════════════════${colors.reset}\n`);
        // Test 1: Initialize
        console.log(`${colors.yellow}Test 1: Initialize Connection${colors.reset}`);
        this.sendMessage({
            jsonrpc: "2.0",
            id: this.messageId++,
            method: "initialize",
            params: {
                protocolVersion: "2024-11-05",
                capabilities: {},
                clientInfo: {
                    name: "test-client",
                    version: "1.0.0",
                },
            },
        });
        await this.sleep(1000);
        // Test 2: List available tools
        console.log(`${colors.yellow}Test 2: List Available Tools${colors.reset}`);
        this.sendMessage({
            jsonrpc: "2.0",
            id: this.messageId++,
            method: "tools/list",
            params: {},
        });
        await this.sleep(1000);
        // Test 3: Get a random joke
        console.log(`${colors.yellow}Test 3: Get Random Dad Joke${colors.reset}`);
        this.sendMessage({
            jsonrpc: "2.0",
            id: this.messageId++,
            method: "tools/call",
            params: {
                name: "get_joke",
                arguments: {},
            },
        });
        await this.sleep(2000);
        // Test 4: Get a specific joke by ID
        console.log(`${colors.yellow}Test 4: Get Joke by ID (R7UfaahVfFd)${colors.reset}`);
        this.sendMessage({
            jsonrpc: "2.0",
            id: this.messageId++,
            method: "tools/call",
            params: {
                name: "get_joke_by_id",
                arguments: {
                    id: "R7UfaahVfFd",
                },
            },
        });
        await this.sleep(2000);
        // Test 5: Ping (if supported)
        console.log(`${colors.yellow}Test 5: Ping${colors.reset}`);
        this.sendMessage({
            jsonrpc: "2.0",
            id: this.messageId++,
            method: "ping",
            params: {},
        });
        await this.sleep(1000);
        console.log(`${colors.cyan}═══════════════════════════════════════════${colors.reset}`);
        console.log(`${colors.green}✅ Tests Complete!${colors.reset}`);
        console.log(`${colors.cyan}═══════════════════════════════════════════${colors.reset}\n`);
        // Clean shutdown
        this.serverProcess.kill();
        process.exit(0);
    }
}
// Run the test client
const client = new MCPTestClient();
client.start().catch((error) => {
    console.error(`${colors.red}Error:${colors.reset}`, error);
    process.exit(1);
});
