---
name: deploy-agent
description: 在這個 crew 裡新增或修改 agent、在本機檢查，並部署到艦隊、確認每艘船都有它。Use when the user asks to 新增 agent、寫一個 agent、scaffold an agent、改 agent 的指示或工具、部署 agent、deploy a crew、crew-up、把 agent 放上艦隊，或要確認 agent 有沒有上船。
---

# 新增 agent 並部署到艦隊

一組 crew 是一個專案：`agents/<slug>/bot/` 每個目錄是一個 agent，整個專案包成一個 image，
派到艦隊上每艘符合條件的船。所以新增 agent = 加一個目錄 + 重新部署整組 crew。

以下指令都在 **crew 的根目錄**執行，也就是 `package.json` 所在的目錄。

## 流程

### 1. 問清楚再動手

向使用者確認這三件事，缺的要問，不要猜：

- **slug**：小寫英數與連字號，例如 `release-notes`。
- **用途**：一句話，會成為 `description`。
- **工具**：預設只有 `read`、`grep`、`glob`、`ls`。要 `shell` 必須由使用者明講，因為 shell 會繼承執行環境的存取權。

還在用範例的名稱 `agent-crew-example` 時，也問這組 crew 要叫什麼，並改掉 `package.json` 的 `name`
與 `crew/crew-up.sh` 的 `CREW`。名稱相同會蓋掉別人部署的範例。

### 2. 產生骨架

有 `crew-agent` 指令（加入艦隊時會裝好）就用它，已存在的檔案不會被覆寫：

```bash
crew-agent list --crew-dir .
crew-agent new <slug> --crew-dir . --description "<一句話用途>"
```

沒有的話，照 `agents/hello/bot/` 的樣子手動建立 `agents/<slug>/bot/agent.ts` 與 `instructions.md`。

### 3. 寫內容

- **`instructions.md`**：寫範圍（負責什麼）、規則（回答前要查什麼、絕不能做什麼）、回覆要包含什麼。不要留下 TODO。
- **`agent.ts`**：欄位照既有的 agent，不要憑印象寫；不確定就查 `node_modules/@grok/agent-sdk/docs/`。
- **自訂工具**：放在 `bot/tools/<名稱>.ts`，檔名就是模型看到的工具名稱，寫法照 `agents/hello/bot/tools/where_am_i.ts`。
- 與 crew 同名的 agent 是 dashboard 派任務的入口；沒有同名的，就用清單上的第一個。

**agent 自己的網頁**（選用，使用者要求才加）。一組 crew 只能有一個 agent 有網頁，範例裡是 `hello`，寫在 `crew/shared.yaml` 的 `ui.agent`。
要換成別的 agent，先移除 `hello` 的 `ui/`、`bot/channels/ui.ts` 與 `shared.yaml` 裡的 `ui`，再執行：

```bash
crew-agent ui <slug> --crew-dir . --title "<標題>"
```

- 網頁放在 `agents/<slug>/ui/`，能呼叫的操作寫在 `bot/channels/ui.ts`。網頁裡用相對路徑（`./app.js`、`./ask`），不要另外開 web server。
- **打得開網頁的人都能用 `ui.ts` 裡的每個操作**，用的是這組 crew 的額度與憑證。只提供需要的操作、輸入用 schema 檢查。
  有網頁的 agent 不要開 `shell`，已經開了要告訴使用者。
- agent 的回答用 `textContent` 顯示，不要當成 HTML。
- 看船上的網頁用 `kubectl port-forward`，做法在 README 的「網頁」。要給別人直接開網址，請使用者找平台管理者。

### 4. 本機檢查

```bash
npm install
npm run check                                                  # 型別檢查，必須通過
npx agent-sdk tool call <工具> --dir agents/<slug> --input '{}'   # 有自訂工具時；不用模型，輸入照工具的欄位給
npx agent-sdk run --dir agents/<slug> --message "<小任務>"         # 需要 Cursor 登入，會用掉使用者的額度
```

`npm run check` 沒過就不要部署。最後一項要登入時，請使用者自己執行 `npx agent-sdk login`。

### 5. 部署（先取得使用者同意）

**部署前檢查**，缺一項就停下來告訴使用者怎麼補：

```bash
docker info >/dev/null && echo ok                                    # 建置 image 要用
kubectl --kubeconfig ~/.kube/agent-sdlc.kubeconfig auth whoami       # 連得上艦隊、token 沒過期
kubectl --kubeconfig ~/.kube/agent-sdlc.kubeconfig -n crew get ds    # 這個 crew 名稱有沒有人在用
```

- token 過期：向平台管理者要新的，重跑 `curl -sk https://api.<入口網域>/static/dev-tools.sh | DEV_TOKEN='<token>' bash`。
- `crew-agent` 沒有 `deploy`：是舊版，重跑 `dev-tools.sh` 更新。
- crew 名稱在 `crew/crew-up.sh` 的 `CREW`。自己的新 crew 要用沒人用過的名稱。

**告訴使用者這些影響，等他同意再執行：**

- 程式會在**每艘符合條件的船，也就是其他人的電腦上**執行。
- 更新既有的 crew 時，每艘船上的那一組都會重啟，**進行中的任務會中斷**，工作目錄裡的檔案會清空。已完成的任務紀錄會保留。
- 這組 crew 第一次部署會帶上這台機器的 Cursor 登入。**之後不管誰派任務，都算在這個帳號的額度上**，艦隊的開發者也讀得到它。
  要改用別的憑證，請使用者自己在終端機設定 `CURSOR_SERVICE_ACCOUNT_KEY` 或 `CURSOR_API_KEY` 再部署，不要貼進對話。

```bash
crew-agent deploy --crew-dir .               # 建置 image、推送、部署，等到每艘船就緒
crew-agent deploy --crew-dir . --manifest    # 只改了 crew.yaml 或憑證：不重新建置
```

- 訊息說**這組 crew 是別人部署的**：先問使用者是要換名稱，還是真的要更新那一組。要更新才加 `--overwrite`，不要自己決定。
- 部署後沒有就緒：用 `kubectl --kubeconfig ~/.kube/agent-sdlc.kubeconfig -n crew get pods -l fleet/crew=<crew>` 與 `logs` 找原因並回報。
- 憑證只更新這次有給的，其他沿用。要把模型登入換成這台機器的：部署時加 `UPDATE_LOGIN=1`。

撤下整組 crew（只能撤自己部署的，使用者明確要求才執行）：

```bash
crew-agent down --crew-dir .
```

### 6. 確認上船

```bash
crew-agent aboard <slug> --crew-dir .
```

每艘船都列出這個 slug 才算完成；結束代碼非 0 就是有船沒有它。沒有 `crew-agent` 時，
請使用者在 dashboard 的 Fleet 分頁確認這組 crew 已就緒，再派一個小任務。

## 一定要遵守

- **金鑰、token、密碼不進專案也不進 image。** 不寫進 `agent.ts`、`instructions.md`、`Dockerfile`，也不印出來。
- **操作艦隊一律指定艦隊的 kubeconfig**（`~/.kube/agent-sdlc.kubeconfig`）。
  不要用環境裡的 `KUBECONFIG`，那可能是別的叢集。`crew-agent` 已經這樣做。
- **連不上艦隊或 registry 時停下來回報**，附上錯誤訊息。不要換路徑、開 tunnel 或改防火牆。
- **`crew-agent down` 會撤下整組 crew**，使用者明確要求才執行。
- **只在使用者要求時 commit。**

## 回報

結束時告訴使用者：新增或改了哪些檔案、`npm run check` 的結果、是否已部署、每艘船的確認結果。
沒做或沒通過的步驟照實說。
