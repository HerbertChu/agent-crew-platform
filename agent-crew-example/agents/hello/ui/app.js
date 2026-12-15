const log = document.querySelector("#log");
const form = document.querySelector("#form");
const text = document.querySelector("#text");
const button = form.querySelector("button");

// 每次打開頁面是一段新的對話。crypto.randomUUID 在 http 網址上不能用，所以自己組。
const bytes = crypto.getRandomValues(new Uint8Array(16));
bytes[6] = (bytes[6] & 15) | 64;
bytes[8] = (bytes[8] & 63) | 128;
const conversation = [...bytes]
  .map((b, i) => ([4, 6, 8, 10].includes(i) ? "-" : "") + b.toString(16).padStart(2, "0"))
  .join("");

// 一律用 textContent：agent 的回答不當成 HTML。
function add(content, kind) {
  const item = document.createElement("li");
  item.className = kind;
  item.textContent = content;
  log.append(item);
  return item;
}

async function call(path, options) {
  const response = await fetch(path, options);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || data.text || `失敗（${response.status}）`);
  return data;
}

async function ask(message) {
  const { session } = await call("./ask", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ text: message, conversation }),
  });
  for (;;) {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    const answer = await call(`./answer?session=${encodeURIComponent(session)}`);
    if (answer.status === "failed") throw new Error(answer.text);
    if (answer.status === "done") return answer.text;
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const message = text.value.trim();
  if (!message) return;
  add(message, "me");
  text.value = "";
  button.disabled = true;
  const reply = add("處理中…", "agent");
  try {
    reply.textContent = (await ask(message)) || "（沒有內容）";
  } catch (error) {
    reply.textContent = error.message;
    reply.classList.add("failed");
  } finally {
    button.disabled = false;
    text.focus();
  }
});

// 打開頁面就顯示在哪艘船上：這一步直接呼叫工具，不經過模型。
const where = document.querySelector("#where");
call("./where").then(
  ({ ship, arch, cpus }) => (where.textContent = `在 ${ship} 上執行（${arch}，${cpus} 核心）`),
  (error) => (where.textContent = `查不到所在的船：${error.message}`)
);
