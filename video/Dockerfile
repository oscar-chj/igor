# Render image for the IGOR demo video. Chrome dependency list from https://www.remotion.dev/docs/docker
# The project folder is mounted at /work at run time, so node_modules lives in video/node_modules.
FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y \
    libnss3 libdbus-1-3 libatk1.0-0 libgbm-dev libasound2 libxrandr2 libxkbcommon-dev \
    libxfixes3 libxcomposite1 libxdamage1 libatk-bridge2.0-0 libpango-1.0-0 libcairo2 libcups2 \
    ffmpeg \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /work
