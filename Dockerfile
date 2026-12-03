FROM node:22.16.0-bookworm-slim AS build

WORKDIR /app

RUN corepack enable

COPY package.json yarn.lock ./
RUN yarn install --frozen-lockfile --network-timeout 600000

COPY . .

ARG NUXT_PUBLIC_API_HOST
ARG NUXT_PUBLIC_WA_HOST
ARG NUXT_PUBLIC_NETWORK_WS_URL
ARG NUXT_PUBLIC_MIDTRANS_CLIENT_KEY
ARG NUXT_PUBLIC_MIDTRANS_IS_PRODUCTION

RUN yarn build

FROM build AS production-deps

RUN yarn install --frozen-lockfile --production --ignore-scripts --network-timeout 600000 \
    && yarn cache clean

FROM node:22.16.0-bookworm-slim AS production

ENV NODE_ENV=production
ENV NUXT_HOST=0.0.0.0
ENV NUXT_PORT=3000

WORKDIR /app

COPY --from=build --chown=node:node /app/.output ./.output
COPY --from=build --chown=node:node /app/package.json ./package.json
COPY --from=production-deps --chown=node:node /app/node_modules ./node_modules

USER node

EXPOSE 3000

CMD ["node", ".output/server/index.mjs"]
