FROM node:22-alpine
WORKDIR /app
COPY package.json content.js view.js store.js server.js ./
COPY public ./public
ENV NODE_ENV=production DATA_DIR=/data PORT=3000
VOLUME /data
EXPOSE 3000
USER node
CMD ["node", "server.js"]
