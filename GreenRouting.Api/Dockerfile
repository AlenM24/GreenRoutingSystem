FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS build
WORKDIR /src
COPY ["GreenRouting.Api.csproj", "./"]
RUN dotnet restore "GreenRouting.Api.csproj"
COPY . .
RUN dotnet publish "GreenRouting.Api.csproj" -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS final
WORKDIR /app
EXPOSE 8080
ENV ASPNETCORE_URLS=http://+:8080
ENV ASPNETCORE_ENVIRONMENT=Production
COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "GreenRouting.Api.dll"]