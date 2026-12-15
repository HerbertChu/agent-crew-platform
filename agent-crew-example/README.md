# agent-crew-example

一組最小的 crew：一個叫 `hello` 的 agent，加上一個自訂工具 `where_am_i`，會回報自己在哪艘船上執行，還有一個可以跟它對話的[網頁](#網頁)。

## 在自己電腦上試

需要 Node.js 22 以上。

```bash
npm install
npm run check                 # 型別檢查
npx agent-sdk tool call where_am_i --dir agents/hello --input '{}'   # 直接呼叫工具，不用模型
```

要讓 agent 真的回答問題，需要你自己的 Cursor 帳號：

```bash
npx agent-sdk login           # 或設定環境變數 CURSOR_API_KEY
npx agent-sdk run --dir agents/hello --message "你在哪裡執行？"
```

## 檔案

| 檔案 | 內容 |
|---|---|
| `agents/hello/bot/agent.ts` | agent 的描述，以及可用的內建工具 |
| `agents/hello/bot/instructions.md` | agent 的指示：做什麼、不做什麼、怎麼回答 |
| `agents/hello/bot/tools/where_am_i.ts` | 自訂工具，檔名就是工具名稱 |
| `agents/hello/ui/` | 這個 agent 的網頁 |
| `agents/hello/bot/channels/ui.ts` | 網頁能呼叫的操作 |
| `crew/shared.yaml` | 宣告哪個 agent 有網頁 |
| `crew/Dockerfile` | crew 的 image |
| `crew/crew.yaml` | 在艦隊上怎麼執行：上哪些船、資源上限、憑證 |
| `crew/crew-up.sh` | crew 的名稱與 image，`crew-agent deploy` 會執行它 |
| `.claude/skills/deploy-agent` | 給 coding agent 用的步驟（`.cursor/skills` 指到同一份） |

## 網頁

```bash
npm run dev      # 在瀏覽器開 http://127.0.0.1:3000/hello/v1/channels/ui/index.html
```

打開就會顯示它在哪裡執行，這一步直接呼叫 `where_am_i`，不經過模型。要對話則需要 Cursor 登入。

部署到艦隊後，在自己的電腦開一條連線，再用瀏覽器看船上的那一份：

```bash
kubectl --kubeconfig ~/.kube/agent-sdlc.kubeconfig -n crew port-forward ds/<crew 名稱> 3310:3300
# http://localhost:3310/hello/v1/channels/ui/index.html
```

想讓沒有艦隊設定檔的同事也能直接開網址，請找平台管理者。

- 網頁裡一律用相對路徑（`./app.js`、`./ask`），經過艦隊的入口時才找得到。
- **打得開網頁的人都能用 `ui.ts` 裡的每個操作**，用的是這組 crew 的額度。只提供需要的操作，有網頁的 agent 不要開 `shell`。
- 一組 crew 只能有一個 agent 有網頁。不需要的話，刪掉 `agents/hello/ui/`、`bot/channels/ui.ts` 與 `crew/shared.yaml` 裡的 `ui`。

## 改成自己的

1. 複製整個目錄，改掉 `package.json` 的 `name` 和 `crew/crew-up.sh` 的 `CREW`。
2. 把 `agents/hello` 改名，改寫 `instructions.md`，並把 `crew/shared.yaml` 的 `ui.agent` 改成新名稱。要多個 agent 就在 `agents/` 下多放幾個目錄；與 crew 同名的是入口，沒有同名的就用清單上的第一個。
3. 要連外部服務就在 `bot/tools/` 加工具。

token 和密碼不要寫進程式、指示或 Dockerfile。

### 用 coding agent 幫忙

這個目錄附了一個 skill：[`deploy-agent`](.claude/skills/deploy-agent/SKILL.md)。在這個目錄開啟 Claude Code 或 Cursor，直接說要做什麼：

> 新增一個 agent，幫我把 commit 整理成 release notes

它會先問清楚用途和工具，再寫 agent、檢查，並在你同意後部署、確認每艘船都有。複製這個目錄時，記得連隱藏的 `.claude` 和 `.cursor` 一起複製。

## 上艦隊

需要：已安裝[開發工具](../README.md#安裝或更新開發工具)與開發者 token、Docker 在執行，而且已經[改成自己的名稱](#改成自己的)。

```bash
crew-agent deploy --crew-dir .               # 建置 image、推送、部署，等到每艘船就緒
crew-agent aboard <agent> --crew-dir .       # 確認每艘船都有這個 agent
crew-agent deploy --crew-dir . --manifest    # 只改了 crew.yaml 或憑證時，不重新建置
crew-agent down --crew-dir .                 # 撤下自己部署的 crew
```

- **程式會在其他人的電腦上執行**，部署前沒有人會先審查，請自己確認過內容。
- 重新部署會重啟每艘船上的這組 crew，進行中的任務會中斷。
- 第一次部署會帶上你這台機器的 Cursor 登入，艦隊的開發者讀得到它。想用別的憑證，先設定環境變數 `CURSOR_SERVICE_ACCOUNT_KEY` 或 `CURSOR_API_KEY`。
- 名稱已經有人在用時會停下來，請換一個名稱。

部署後，每艘符合 `crew.yaml` 艦種條件的船上都會有一組，可以從 dashboard 派任務。

crew 是大家共用的：不管誰派任務，用的都是部署時放進去的那份 Cursor 憑證與額度。
