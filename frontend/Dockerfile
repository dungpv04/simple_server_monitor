FROM node:18-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

EXPOSE 8009

ENV PORT=8009

CMD ["npm", "start"]
