using GreenRouting.Api.Data;
using GreenRouting.Api.Middleware;
using GreenRouting.Api.Services;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// Add PostgreSQL Database Service Configuration
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));

// Register the Carbon Intensity HTTP Service - Typed HTTP Client Factory Abstraction
builder.Services.AddHttpClient<CarbonFetcherService>();
builder.Services.AddHostedService<GreenWindowDispatcherService>();

// Only run synthetic demo traffic in Development (disabled in Production)
if (builder.Environment.IsDevelopment())
{
    builder.Services.AddHostedService<LiveTrafficSimulator>();
}

builder.Services.AddControllers();
builder.Services.AddOpenApi();
builder.Services.AddHealthChecks();

var app = builder.Build();

// Automatically apply EF Core migrations on startup (essential for Docker/Cloud deployments)
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.Migrate();
}

// Configure the HTTP request pipeline
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseDefaultFiles();
app.UseStaticFiles();

// Enforce X-Api-Key + X-Tenant-Id authentication on /api/* endpoints
app.UseMiddleware<ApiKeyMiddleware>();


app.MapHealthChecks("/health");
app.MapControllers();

app.Run();