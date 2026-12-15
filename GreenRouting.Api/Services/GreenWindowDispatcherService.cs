using System;
using System.Linq;
using System.Net.Http;
using System.Net.Http.Json;
using System.Threading;
using System.Threading.Tasks;
using GreenRouting.Api.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace GreenRouting.Api.Services
{
    public class GreenWindowDispatcherService : BackgroundService
    {
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly ILogger<GreenWindowDispatcherService> _logger;

        public GreenWindowDispatcherService(
            IServiceScopeFactory scopeFactory,
            IHttpClientFactory httpClientFactory,
            ILogger<GreenWindowDispatcherService> logger)
        {
            _scopeFactory = scopeFactory;
            _httpClientFactory = httpClientFactory;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    using var scope = _scopeFactory.CreateScope();
                    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                    var now = DateTime.UtcNow;

                    var dueTasks = await db.ScheduledTasks
                        .Where(t => t.Status == "Scheduled" &&
                                    t.OptimizedExecutionTime != null &&
                                    t.OptimizedExecutionTime <= now)
                        .ToListAsync(stoppingToken);

                    if (dueTasks.Any())
                    {
                        var client = _httpClientFactory.CreateClient();

                        foreach (var task in dueTasks)
                        {
                            if (!string.IsNullOrWhiteSpace(task.WebhookUrl))
                            {
                                try
                                {
                                    var payload = new
                                    {
                                        task.Id,
                                        task.TenantId,
                                        task.ClientName,
                                        task.TaskType,
                                        DispatchedAtUtc = now,
                                        task.OptimizedCarbonIntensity,
                                        task.PredictedCarbonSavedGrams
                                    };
                                    await client.PostAsJsonAsync(task.WebhookUrl, payload, stoppingToken);
                                }
                                catch (Exception ex)
                                {
                                    _logger.LogWarning("Webhook delivery failed for Task {TaskId}: {Message}", task.Id, ex.Message);
                                }
                            }

                            task.Status = "Executed";
                            task.DispatchedAtUtc = now;
                        }

                        await db.SaveChangesAsync(stoppingToken);
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error in GreenWindowDispatcherService loop.");
                }

                await Task.Delay(TimeSpan.FromSeconds(30), stoppingToken);
            }
        }
    }
}