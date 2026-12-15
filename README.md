# Agent Crew Platform

把大家的電腦組成一支艦隊，在上面跑 AI agent。這個 repo 提供三樣東西：

- **[Agent Crew Dashboard](https://github.com/HerbertChu/agent-crew-platform/releases/latest)**：看艦隊有哪些船、派任務給 agent、看進度、核准操作的桌面 app
- **[加入艦隊的方法](#加入艦隊)**
- **[agent-crew-example](agent-crew-example)**：一組最小的 crew，含一個有網頁的 agent，可以複製來寫自己的

| 名詞 | 意思 |
|---|---|
| fleet（艦隊） | 所有加入的機器 |
| ship（船） | 一台加入的機器 |
| crew | 一組一起工作的 agent，每艘符合條件的船上各有一組 |
| agent | crew 的成員 |

## 加入艦隊

### 開始之前

最簡單的方式是開啟邀請頁 `https://join.<入口網域>/`（向平台管理者索取網址與邀請密碼），輸入帳號，再把產生的指令貼到終端機。不想提供電腦的話選「不提供，只開發 agent」，只會裝開發工具。

要自己組指令的話，向平台管理者索取：

| 項目 | 用途 |
|---|---|
| `<入口網域>` | 艦隊的位址 |
| `<加入 token>` | 讓機器加入，24 小時內有效 |
| `<開發者 token>` | 讓 dashboard 連上艦隊，預設 7 天到期 |

另外請管理者把你的對外 IP 加進允許清單，你的機器要能連到 `<入口網域>` 的 443 埠。**這兩個 token 不要貼到公開的地方，也不要 commit。**

### macOS

先啟動 Docker Desktop 或 OrbStack，然後執行（不用 sudo）：

```bash
curl -sk https://api.<入口網域>/static/join.sh \
  | K3S_TOKEN='<加入 token>' OWNER=<你的帳號> DEV_TOKEN='<開發者 token>' bash
```

### Linux

需要 systemd 與 root 權限：

```bash
curl -sk https://api.<入口網域>/static/join.sh \
  | sudo K3S_TOKEN='<加入 token>' OWNER=<你的帳號> DEV_TOKEN='<開發者 token>' bash
```

### Windows

在 WSL2 裡執行 Linux 的指令。先在 WSL 的 `/etc/wsl.conf` 啟用 systemd，再於 PowerShell 執行 `wsl --shutdown` 後重新進入：

```ini
[boot]
systemd=true
```

### 說明

- `OWNER` 只能用小寫英數字、點與連字號，會成為節點名稱的一部分。
- 想先看你的機器會被歸為哪一種船，又不做任何變更：`curl -sk https://api.<入口網域>/static/join.sh | bash -s -- --detect`
- 安裝腳本會一併裝好 `kubectl`（缺少時）、`crew-agent` 指令，以及 Apple Silicon Mac 的 dashboard。不想裝就加上 `DEV_TOOLS=0`。
- `-k` 表示下載腳本時沒有驗證憑證。腳本執行後會用 token 裡的 CA 雜湊驗證艦隊的身分，不符就中止。想在執行前就驗證，用下面的方式：

  ```bash
  T='<加入 token>'
  curl -sk https://api.<入口網域>/cacerts -o /tmp/fleet-ca.crt
  echo "${T:3:64}  /tmp/fleet-ca.crt" | shasum -a 256 -c \
    && curl -s --cacert /tmp/fleet-ca.crt https://api.<入口網域>/static/join.sh \
       | K3S_TOKEN="$T" OWNER=<你的帳號> DEV_TOKEN='<開發者 token>' bash   # Linux 在 K3S_TOKEN 前加 sudo
  ```

### 暫停、恢復與退出

| | macOS（Docker） | Linux |
|---|---|---|
| 暫停 | `docker stop fleet-agent` | `sudo systemctl stop k3s-agent` |
| 恢復 | `docker start fleet-agent` | `sudo systemctl start k3s-agent` |
| 永久退出 | `curl -sk https://api.<入口網域>/static/leave.sh \| bash -s -- --yes` | `curl -sk https://api.<入口網域>/static/leave.sh \| sudo bash -s -- --yes` |

永久退出會刪除這台機器上的 crew 任務紀錄。完成後通知管理者移除節點。

## 安裝或更新開發工具

加入艦隊時已經裝好。之後要更新，或當時沒裝到，執行：

```bash
curl -sk https://api.<入口網域>/static/dev-tools.sh | bash
```

會裝到你的家目錄，不需要 root：

- `crew-agent` 指令：產生新 agent 的骨架、把 crew 部署到艦隊、確認每艘船上有哪些 agent（需要 `python3`，部署另外需要 Docker）
- 給 Claude Code 與 Cursor 用的 `crew-agent` skill
- `kubectl`（缺少時）
- Apple Silicon Mac 的 dashboard（要先加入艦隊，或用過邀請頁產生的指令）

開發者 token 到期時，到邀請頁選「不提供，只開發 agent」，用同一個帳號產生指令再執行一次。移除：`bash ~/.agent-fleet/tools/uninstall.sh`

## 安裝 Dashboard

用上面的指令加入艦隊的 Apple Silicon Mac 已經裝好了，在 `~/Applications`。只想看艦隊、不加入機器的話，可以單獨安裝：

```bash
curl -fL -o /tmp/dashboard.zip \
  https://github.com/HerbertChu/agent-crew-platform/releases/latest/download/dashboard-macos-arm64.zip
mkdir -p ~/Applications && ditto -x -k /tmp/dashboard.zip ~/Applications
open ~/Applications/"Agent Crew Dashboard.app"
```

- 目前只有 Apple Silicon 的 macOS 版本。
- 需要 `kubectl`，以及放在 `~/.kube/agent-sdlc.kubeconfig` 的艦隊設定檔。邀請頁的「不提供，只開發 agent」會把兩者和 dashboard 一起裝好。

- app 沒有 Apple 開發者簽章。用瀏覽器下載的話，第一次要到「系統設定 → 隱私權與安全性」放行；用上面的 `curl` 下載則不用。
- 開發者 token 到期後，同樣到邀請頁產生指令再執行一次。

## 寫自己的 agent

從 [agent-crew-example](agent-crew-example) 開始，寫好後用 `crew-agent deploy` 自己[部署到艦隊](agent-crew-example#上艦隊)。
