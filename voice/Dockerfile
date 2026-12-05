FROM node:22-bookworm-slim AS browser
WORKDIR /voice
COPY package*.json ./
RUN npm ci --omit=dev

FROM python:3.12-slim
WORKDIR /voice
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 libglib2.0-0 libstdc++6 && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY --from=browser /voice/node_modules/livekit-client/dist/livekit-client.umd.js ./node_modules/livekit-client/dist/livekit-client.umd.js
COPY agent.py redact.py cloud_start.py ./
COPY server ./server
COPY web ./web
RUN python agent.py download-files
EXPOSE 8787
CMD ["python", "cloud_start.py"]
