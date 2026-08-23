import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

const server = new Server(
  {
    name: "matrix-network-helper",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
      resources: {},
    },
  }
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "calculate_3x3_inverse",
        description: "Calculates the inverse of a 3x3 matrix given a flat array of 9 numbers in row-major order.",
        inputSchema: {
          type: "object",
          properties: {
            matrix: {
              type: "array",
              items: { type: "number" },
              minItems: 9,
              maxItems: 9,
              description: "Flat array of 9 numbers representing the 3x3 matrix.",
            },
          },
          required: ["matrix"],
        },
      },
    ],
  };
});

function invert3x3(m) {
  const det =
    m[0] * (m[4] * m[8] - m[5] * m[7]) -
    m[1] * (m[3] * m[8] - m[5] * m[6]) +
    m[2] * (m[3] * m[7] - m[4] * m[6]);

  if (det === 0) {
    throw new Error("Matrix is singular and cannot be inverted.");
  }

  const invDet = 1 / det;
  return [
    (m[4] * m[8] - m[5] * m[7]) * invDet,
    (m[2] * m[7] - m[1] * m[8]) * invDet,
    (m[1] * m[5] - m[2] * m[4]) * invDet,
    (m[5] * m[6] - m[3] * m[8]) * invDet,
    (m[0] * m[8] - m[2] * m[6]) * invDet,
    (m[2] * m[3] - m[0] * m[5]) * invDet,
    (m[3] * m[7] - m[4] * m[6]) * invDet,
    (m[1] * m[6] - m[0] * m[7]) * invDet,
    (m[0] * m[4] - m[1] * m[3]) * invDet,
  ];
}


server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name === "calculate_3x3_inverse") {
    try {
      const flatMatrix = request.params.arguments.matrix;
      const inverse = invert3x3(flatMatrix);

      return {
        content: [
          {
            type: "text",
            text: `The inverse matrix is: [${inverse.map(n => n.toFixed(4)).join(", ")}]`,
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [{ type: "text", text: error.message }],
      };
    }
  }
  throw new Error("Tool not found");
});


server.setRequestHandler(ListResourcesRequestSchema, async () => {
  return {
    resources: [
      {
        uri: "memo://networking/subnet-26",
        name: "Subnet Mask /26 Quick Reference",
        mimeType: "text/plain",
        description: "Quick breakdown of the decimal mask and ranges for a /26 network.",
      },
    ],
  };
});


server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  if (request.params.uri === "memo://networking/subnet-26") {
    return {
      contents: [
        {
          uri: "memo://networking/subnet-26",
          mimeType: "text/plain",
          text: "CIDR: /26\nSubnet Mask: 255.255.255.192\nTotal IPs per subnet: 64\nUsable Host IPs: 62",
        },
      ],
    };
  }
  throw new Error("Resource not found");
});

const transport = new StdioServerTransport();
await server.connect(transport);
console.error("Matrix & Network MCP server running on stdio");
