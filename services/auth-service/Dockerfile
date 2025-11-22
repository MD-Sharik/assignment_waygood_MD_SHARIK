FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json* yarn.lock* pnpm-lock.yaml* ./
RUN npm ci || npm install
COPY src ./src
ENV NODE_ENV=production
EXPOSE 4001
CMD ["node", "src/index.js"]
