FROM node:24-alpine

# Prisma precisa de OpenSSL pra baixar/rodar seus engines nativos no Alpine.
RUN apk add --no-cache openssl

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# npm ci roda antes do COPY . . (de propósito, pra aproveitar o cache
# de camadas do Docker quando só o código muda, não as dependências) — mas
# isso significa que o postinstall do @prisma/client roda sem o
# prisma/schema.prisma ainda existir. Gera o client explicitamente depois.
RUN npx prisma generate
RUN npm run build

EXPOSE 3333

# Comando de produção. O docker-compose.yml troca por um com recarga automática.
# Se uma migration falhar, a API não inicia e a hospedagem mantém a versão atual.
CMD ["sh", "-c", "npx prisma migrate deploy && exec node dist/server.js"]
