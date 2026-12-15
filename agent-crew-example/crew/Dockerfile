# 金鑰與登入憑證不放進 image，執行時由 Kubernetes Secret 掛入。
FROM node:22-slim
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates git \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /srv/crew
COPY package.json package-lock.json tsconfig.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY agents ./agents

ENV PATH=/srv/crew/node_modules/.bin:$PATH \
    AGENT_SERVE_NO_UPDATE_CHECK=1
USER node
