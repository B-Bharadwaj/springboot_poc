# Build stage: full JDK with the Maven wrapper.
FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /workspace

# Wrapper and pom first, so dependencies stay cached until pom.xml changes.
COPY .mvn/ .mvn/
COPY mvnw pom.xml ./
# Strip Windows line endings and make the wrapper executable.
RUN sed -i 's/\r$//' mvnw && chmod +x mvnw
RUN ./mvnw -B -q dependency:go-offline

# Tests never run here: they could need a database.
COPY src/ src/
RUN ./mvnw -B -q package -DskipTests && cp target/*.jar app.jar

# Run stage: small JRE only.
FROM eclipse-temurin:21-jre-alpine
# curl is used by the compose health check.
RUN apk add --no-cache curl && addgroup -S app && adduser -S -G app app
WORKDIR /app
COPY --from=build --chown=app:app /workspace/app.jar app.jar
USER app
EXPOSE 8081
# Heap may use up to 75% of the container's memory limit.
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "/app/app.jar"]
