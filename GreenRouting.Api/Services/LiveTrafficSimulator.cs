using System;
using System.Net.Http;
using System.Net.Http.Json;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace GreenRouting.Api.Services
{
    public class LiveTrafficSimulator : BackgroundService
    {
        private readonly IHttpClientFactory _httpClientFactory;
        private readonly ILogger<LiveTrafficSimulator> _logger;
        private readonly Random _random = new Random();

        // High-fidelity corporate profiles to feed your relational database live
        private readonly string[] _companies = new[] {
            "Barclays Tech Hub", "NHS Digital Infrastructure", "Monzo Engineering Team",
            "Revolut Cloud Services", "UK FinTech Labs", "London Data Corp", "British Aerospace Systems"
        };

        private readonly string[] _tasks = new[] { "DatabaseBackup", "SystemReplication", "CloudDataMirroring", "BulkLogsProcessing" };

        public LiveTrafficSimulator(IHttpClientFactory httpClientFactory, ILogger<LiveTrafficSimulator> logger)
        {
            _httpClientFactory = httpClientFactory;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("GreenRouting Automated Traffic Engine Initialized Successfully.");

            // Wait 5 seconds on startup to let the primary web server spin up fully
            await Task.Delay(5000, stoppingToken);

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    // 1. Generate randomized live enterprise parameters
                    var randomCompany = _companies[_random.Next(_companies.Length)];
                    var randomTask = _tasks[_random.Next(_tasks.Length)];
                    var randomSize = _random.Next(100, 1000); // 100GB to 1000GB data operations

                    var payload = new
                    {
                        clientName = randomCompany,
                        taskType = randomTask,
                        dataSizeInGB = randomSize
                    };

                    // 2. Programmatically fire an internal HTTP request straight to your controller endpoint
                    var client = _httpClientFactory.CreateClient();

                    // Call your local running secure port endpoint automatically
                    var response = await client.PostAsJsonAsync("https://localhost:7065/api/tasks/schedule", payload, stoppingToken);

                    if (response.IsSuccessStatusCode)
                    {
                        _logger.LogInformation($"[AUTOMATED INJECTOR] Successfully pushed live optimization job for {randomCompany} ({randomSize} GB)");
                    }
                }
                catch (Exception ex)
                {
                    _logger.LogError($"Automated injector background tracking glitch: {ex.Message}");
                }

                // 3. Automation Loop Interval: Wakes up and fires a fresh transaction automatically every 12 seconds
                await Task.Delay(12000, stoppingToken);
            }
        }
    }
}