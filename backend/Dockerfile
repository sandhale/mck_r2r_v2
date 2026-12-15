# syntax=docker/dockerfile:1
FROM eclipse-temurin:21-jdk AS build
ARG MAVEN_MIRROR_URL=
WORKDIR /build
RUN if [ -n "$MAVEN_MIRROR_URL" ]; then mkdir -p /root/.m2 && printf '<settings><mirrors><mirror><id>central</id><mirrorOf>central</mirrorOf><url>%s</url></mirror></mirrors></settings>' "$MAVEN_MIRROR_URL" > /root/.m2/settings.xml; fi
COPY mvnw pom.xml ./
COPY .mvn/ .mvn/
RUN chmod +x mvnw && MVNW_REPOURL="$MAVEN_MIRROR_URL" ./mvnw -B -ntp dependency:go-offline
COPY src/ src/
RUN MVNW_REPOURL="$MAVEN_MIRROR_URL" ./mvnw -B -ntp -DskipTests package \
 && cp "$(ls target/*.jar | grep -v '\.original$' | head -1)" /build/app.jar

FROM eclipse-temurin:21-jre
RUN groupadd --system app && useradd --system --gid app --home-dir /app app \
 && mkdir -p /app /data && chown -R app:app /app /data
WORKDIR /app
COPY --from=build --chown=app:app /build/app.jar /app/app.jar
USER app
VOLUME /data
EXPOSE 8080
ENTRYPOINT ["java","-jar","/app/app.jar"]
