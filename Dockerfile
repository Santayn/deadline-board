FROM node:22-alpine

ARG APP_VERSION=dev
ARG APP_COMMIT=local

ENV NODE_ENV=production \
    APP_VERSION=$APP_VERSION \
    APP_COMMIT=$APP_COMMIT \
    DATA_FILE=/data/deadlines.json

WORKDIR /app
# 1000 это пользователь node из базового образа.
RUN mkdir /data && chown 1000:1000 /data

# dist/ собирается заранее: в пайплайне это артефакт джобы build, локально команда npm run build.
COPY package.json ./
COPY dist ./dist

USER 1000
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
  CMD ["wget", "-qO-", "http://127.0.0.1:3000/health"]

CMD ["node", "dist/server.js"]
