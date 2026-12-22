FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production ENV_FILE=/data/.env

COPY package*.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY . .
RUN mkdir -p /data && rm -f .env

EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD wget -qO- http://127.0.0.1:${PORT:-3000}/robots.txt >/dev/null || exit 1

# Um comando: gera .env/segredos, cria o banco e sobe o servidor (initDb roda no start)
CMD ["sh", "-c", "npm run setup && (npm run fotos || true) && node server.js"]
