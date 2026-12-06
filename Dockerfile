FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts \
    && rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
COPY db ./db
COPY src ./src
COPY public ./public
RUN mkdir -p /var/lib/atlas/documents && chown -R node:node /var/lib/atlas
USER node
EXPOSE 3000
CMD ["node", "src/server.js"]
