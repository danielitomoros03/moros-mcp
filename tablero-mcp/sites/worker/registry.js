import { z } from 'zod'

// Adapter for Sites' stateless tool discovery, using the same schemas as the CLI.
export class McpServer {
  tools = new Map()
  registerTool(name, options, call) {
    const input = z.strictObject(options.inputSchema ?? {})
    const { title, description, annotations } = options
    this.tools.set(name, { name, title, description, annotations, input, call })
  }
  list() {
    return Array.from(this.tools.values(), ({input, call, ...tool}) => ({
      ...tool, inputSchema: z.toJSONSchema(input, { target: 'draft-7' })
    }))
  }
}
