import { defineAgent } from "@grok/agent-sdk";

export default defineAgent({
  description: "範例 agent：回答它在哪艘船上執行，並示範怎麼呼叫自訂工具。",
  // 內建工具只開讀檔；需要更多再加。
  tools: ["read", "grep", "glob", "ls"],
});
