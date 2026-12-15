import { readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { fileURLToPath } from "node:url";
import { defineChannel, GET, POST } from "@grok/agent-sdk/channels";
import { z } from "zod";

// 這個 agent 的網頁。檔案放在 agents/<slug>/ui/，啟動時逐一登記，沒登記的路徑都是 404。
// - 網頁裡一律用相對路徑（./app.js、./ask）。
// - 要 build 的前端（React 等）把產出放進 ui/，部署前先 build 好。
// - 能打開網頁的人都能呼叫下面的路由：只提供需要的操作，輸入一律用 schema 檢查。
const UI_DIR = fileURLToPath(new URL("../../ui/", import.meta.url));
const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

const files = readdirSync(UI_DIR, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && extname(entry.name) in TYPES)
  .map((entry) => `${entry.parentPath}/${entry.name}`.replace(/\/+/g, "/").slice(UI_DIR.length));

const pages = files.map((file) =>
  GET(`/${file}`, {
    querySchema: z.object({}),
    handler: async () =>
      new Response(new Uint8Array(await readFile(UI_DIR + file)), {
        headers: { "content-type": TYPES[extname(file)]!, "cache-control": "no-cache" },
      }),
  })
);

// 回答先放在記憶體裡給網頁來拿；pod 重啟就沒了（任務紀錄仍在船上）。
type Answer = { status: "running" | "done" | "failed"; text: string };
const answers = new Map<string, Answer>();
const sessions = new Map<string, string>(); // conversation → session
function put<T>(map: Map<string, T>, key: string, value: T) {
  map.delete(key);
  map.set(key, value);
  if (map.size > 500) map.delete(map.keys().next().value!);
}
const save = (session: string, answer: Answer) => put(answers, session, answer);

export default defineChannel({
  routes: [
    ...pages,
    // 直接呼叫 agent 的工具，不經過模型，也不用額度。
    GET("/where", {
      querySchema: z.object({}),
      handler: async (_request, { callTool }) => {
        const call = await callTool("where_am_i", {});
        return call.isError
          ? Response.json({ message: call.errorMessage ?? "工具執行失敗" }, { status: 500 })
          : Response.json(call.result);
      },
    }),
    // 送出一個問題。conversation 相同就接著同一段對話。
    POST("/ask", {
      bodySchema: z.object({
        text: z.string().trim().min(1).max(4000),
        conversation: z.uuid(),
      }),
      handler: async (_request, { body, send }) => {
        // 先清掉上一題的答案再送出，網頁才不會拿到舊的。
        const known = sessions.get(body.conversation);
        if (known) save(known, { status: "running", text: "" });
        const session = await send(body.text, { continuationToken: body.conversation });
        put(sessions, body.conversation, session.id);
        // 回答可能比 send 先到，已經有狀態就不蓋掉。
        if (!answers.has(session.id)) save(session.id, { status: "running", text: "" });
        return Response.json({ session: session.id });
      },
    }),
    GET("/answer", {
      querySchema: z.object({ session: z.string().max(200) }),
      handler: async (_request, { query }) => {
        const answer = answers.get(query.session);
        return answer
          ? Response.json(answer)
          : Response.json({ status: "failed", text: "找不到這個任務，服務可能重新啟動過。" }, { status: 404 });
      },
    }),
  ],
  events: {
    "turn.started": (event) => save(event.sessionId, { status: "running", text: "" }),
    "turn.completed": (event) => save(event.sessionId, { status: "done", text: event.data.result ?? "" }),
    "turn.failed": (event) => save(event.sessionId, { status: "failed", text: event.data.message }),
    "session.failed": (event) => save(event.sessionId, { status: "failed", text: event.data.message }),
  },
});
