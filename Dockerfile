# Stage 1: Build Quarkus application with Maven + Java 21
FROM maven:3.9.9-eclipse-temurin-21 AS build
WORKDIR /build

# Copy pom.xml and download dependencies first (better Docker layer caching)
COPY pom.xml .
RUN mvn dependency:go-offline -B

# Copy source code and build fast-jar
COPY src ./src
RUN mvn package -DskipTests -B

# Stage 2: Lightweight Java 21 JRE runtime (optimized for Railway Free 512MB RAM)
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

COPY --from=build /build/target/quarkus-app/lib/ /app/lib/
COPY --from=build /build/target/quarkus-app/*.jar /app/
COPY --from=build /build/target/quarkus-app/app/ /app/app/
COPY --from=build /build/target/quarkus-app/quarkus/ /app/quarkus/

EXPOSE 8080

ENV JAVA_OPTS="-Xms64m -Xmx320m -XX:+UseSerialGC -Duser.timezone=Asia/Ho_Chi_Minh"

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -Dquarkus.http.host=0.0.0.0 -Dquarkus.http.port=${PORT:-8080} -jar /app/quarkus-run.jar"]
