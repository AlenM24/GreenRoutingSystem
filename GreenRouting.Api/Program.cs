using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

// Add PostgreSQL Database Service Configuration
builder.Services.AddDbContext<GreenRouting.Api.Data.AppDbContext>(options =>
options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));
// Add services to the container.
// Register the Carbon Intensity HTTP Service - Typed HTTP Client factory Abstraction.
// (Will cause socket exhaustion if not done)
builder.Services.AddHttpClient<GreenRouting.Api.Services.CarbonFetcherService>();

// Activates the continuous background traffic simulation workflow engine
builder.Services.AddHostedService<GreenRouting.Api.Services.LiveTrafficSimulator>();

builder.Services.AddControllers();

builder.Services.AddOpenApi();

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

app.UseAuthorization();

app.MapControllers();
// Configures static asset processing maps to serve index.html seamlessly
app.UseDefaultFiles();
app.UseStaticFiles();

app.Run();
