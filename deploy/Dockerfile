# One image runs both processes: the web server (default) and the send worker (`bun run worker`).
FROM oven/bun:1.4.4 AS build
WORKDIR /app
ENV ASTRO_TELEMETRY_DISABLED=1
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build

FROM oven/bun:1.4.4
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=4321 DATABASE_PATH=/app/data/newsletter.sqlite ASTRO_TELEMETRY_DISABLED=1
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production
COPY --from=build /app/dist ./dist
COPY drizzle ./drizzle
COPY src ./src
COPY worker ./worker
COPY scripts ./scripts
USER bun
EXPOSE 4321
CMD ["bun", "./dist/server/entry.mjs"]
