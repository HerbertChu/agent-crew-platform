import os from "node:os";
import { defineTool } from "@grok/agent-sdk/tools";
import { z } from "zod";

// 檔名就是模型看到的工具名稱。FLEET_NODE 與 FLEET_POD 由 crew/crew.yaml 帶入，在自己電腦上執行時沒有。
export default defineTool({
  description: "Report which fleet ship, pod and CPU architecture this agent is running on.",
  inputSchema: z.object({}),
  async execute() {
    return {
      ship: process.env.FLEET_NODE ?? "local",
      pod: process.env.FLEET_POD ?? os.hostname(),
      arch: os.arch(),
      cpus: os.cpus().length,
    };
  },
});
