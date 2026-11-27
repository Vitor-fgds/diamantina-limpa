# syntax=docker/dockerfile:1
# Imagem de produção: um container com o site (React) e a API (Spring Boot). Usada pelo docker-compose.yml e pelo Render.

# 1) Site: gera frontend/dist
FROM node:22-alpine AS front
WORKDIR /front
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# 2) API: baixa as dependências (camada em cache) e empacota o JAR com o site dentro (classpath:/static)
FROM maven:3-eclipse-temurin-25 AS back
WORKDIR /back
COPY backend/mvnw backend/pom.xml ./
COPY backend/.mvn .mvn
RUN chmod +x mvnw && ./mvnw -q -B dependency:go-offline
COPY backend/src src
COPY --from=front /front/dist src/main/resources/static
RUN ./mvnw -q -B -DskipTests package && cp target/*.jar app.jar

# 3) Execução: só o JRE, usuário sem privilégios
FROM eclipse-temurin:25-jre-alpine
RUN addgroup -S app && adduser -S app -G app && mkdir -p /data/uploads && chown -R app:app /data
USER app
WORKDIR /app
COPY --from=back /back/app.jar app.jar
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75 -XX:+ExitOnOutOfMemoryError" \
    SPRING_PROFILES_ACTIVE=prod \
    UPLOAD_DIR=/data/uploads \
    TZ=America/Sao_Paulo
EXPOSE 24080
HEALTHCHECK --interval=15s --timeout=3s --start-period=90s --retries=5 \
  CMD wget -qO- "http://localhost:${PORT:-24080}/actuator/health" | grep -q UP || exit 1
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
