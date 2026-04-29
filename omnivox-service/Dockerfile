FROM public.ecr.aws/docker/library/node:20-slim

# Install Playwright Chromium and its dependencies
RUN npx playwright install --with-deps chromium

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci --production=false

# Copy source and build
COPY . .
RUN npm run build

# Remove dev dependencies after build
RUN npm prune --production

EXPOSE 3001

CMD ["node", "dist/server.js"]
