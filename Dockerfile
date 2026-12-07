FROM node:20-alpine

WORKDIR /app

COPY backend/package*.json ./backend/
RUN npm --prefix backend install --omit=dev

COPY backend ./backend
COPY database ./database
COPY uploads ./uploads

EXPOSE 5000

CMD ["node", "backend/src/server.js"]
