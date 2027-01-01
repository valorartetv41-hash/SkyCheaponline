# One image: the API also serves the client site (/) and the admin panel (/admin/).
FROM node:22-alpine AS web
WORKDIR /src
COPY apps/client-web apps/client-web
COPY apps/admin-web apps/admin-web
# Empty API URL: both sites call the API on their own origin.
ENV PUBLIC_API_URL=""
RUN cd apps/client-web && npm install && npm run build
RUN cd apps/admin-web && npm install && PUBLIC_BASE_PATH=/admin/ npm run build

FROM mcr.microsoft.com/dotnet/sdk:11.0 AS api
WORKDIR /src
COPY global.json Directory.Build.props ./
COPY backend backend
RUN dotnet publish backend/SkyCheap.API/SkyCheap.API.csproj -c Release -o /out

FROM mcr.microsoft.com/dotnet/aspnet:11.0
WORKDIR /app
COPY --from=api /out .
COPY --from=web /src/apps/client-web/dist wwwroot
COPY --from=web /src/apps/admin-web/dist wwwroot/admin
# Railway terminates TLS in front of the app.
ENV ASPNETCORE_FORWARDEDHEADERS_ENABLED=true
CMD ["sh", "-c", "exec dotnet SkyCheap.API.dll --urls http://0.0.0.0:${PORT:-8080}"]
