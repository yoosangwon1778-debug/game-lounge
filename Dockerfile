# 1단계: React 화면을 빌드해요
FROM node:22-alpine AS frontend
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# 2단계: 화면 파일을 스프링부트 안에 넣고 jar 하나로 묶어요
FROM eclipse-temurin:21-jdk AS backend
WORKDIR /app
COPY backend/gradlew backend/settings.gradle backend/build.gradle ./
COPY backend/gradle ./gradle
COPY backend/src ./src
COPY --from=frontend /app/dist ./src/main/resources/static
RUN sh gradlew bootJar --no-daemon

# 3단계: 실행에 필요한 것만 남겨요
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=backend /app/build/libs/*-SNAPSHOT.jar app.jar
USER nobody
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=70", "-jar", "app.jar"]
