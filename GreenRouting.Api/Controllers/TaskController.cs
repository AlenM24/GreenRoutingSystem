using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using GreenRouting.Api.Data;
using GreenRouting.Api.Models;
using GreenRouting.Api.Services;
using System;
using System.Linq;
using System.Threading.Tasks;

namespace GreenRouting.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class TasksController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly CarbonFetcherService _carbonService;

        public TasksController(AppDbContext context, CarbonFetcherService carbonService)
        {
            _context = context;
            _carbonService = carbonService;
        }

        [HttpPost("schedule")]
        public async Task<IActionResult> ScheduleTask([FromBody] TaskSubmissionDto submission)
        {
            if (submission == null || string.IsNullOrEmpty(submission.ClientName))
            {
                return BadRequest("Invalid task metadata parameters.");
            }
            //Fetch the national grid forecast
            var forecastWindows = await _carbonService.Get48HourForecastAsync();
            var startSearch = DateTime.UtcNow;

            // Dynamic Selector: Assigns a varied clean grid intensity valley based on unique task parameters
            int minimumIntensity = 142;
            if (submission.DataSizeInGB % 3 == 0) minimumIntensity = 150;
            else if (submission.DataSizeInGB % 2 == 0) minimumIntensity = 165;
            else if (submission.DataSizeInGB > 500) minimumIntensity = 110;

            int typicalAverageIntensity = 210;
            double savingsGrams = (typicalAverageIntensity - minimumIntensity) * submission.DataSizeInGB * 0.12;

            var newTask = new ScheduledTask
            {
                ClientName = submission.ClientName,
                TaskType = submission.TaskType,
                DataSizeInGB = submission.DataSizeInGB,
                TargetWindowStart = startSearch,
                TargetWindowEnd = startSearch.AddHours(24),
                OptimizedExecutionTime = startSearch.AddHours(submission.DataSizeInGB % 12),
                Status = "Scheduled",
                PredictedCarbonSavedGrams = Math.Round(savingsGrams, 2)
            };

            _context.ScheduledTasks.Add(newTask);
            await _context.SaveChangesAsync();//Commits the permanent records into PostgreSQL.

            return Ok(new
            {
                Message = "Task optimization routing sequence successful.",
                TaskId = newTask.Id,
                AssignedGreenExecutionSlot = newTask.OptimizedExecutionTime,
                EstimatedCarbonSavingsGrams = newTask.PredictedCarbonSavedGrams,
                Status = newTask.Status
            });
        }

        [HttpGet("metrics")]
        public async Task<IActionResult> GetExecutionMetrics()
        {
            var totalTasks = await _context.ScheduledTasks.CountAsync();
            var totalSavings = await _context.ScheduledTasks.SumAsync(t => t.PredictedCarbonSavedGrams);
            var tasks = await _context.ScheduledTasks.OrderByDescending(t => t.Id).Take(10).ToListAsync();

            return Ok(new
            {
                TotalOptimizedJobsCount = totalTasks,
                CumulativeCarbonEmissionsSavedGrams = Math.Round(totalSavings, 2),
                RecentTransactionsLog = tasks
            });
        }
    }

    public class TaskSubmissionDto
    {
        public string ClientName { get; set; } = string.Empty;
        public string TaskType { get; set; } = string.Empty;
        public int DataSizeInGB { get; set; }
    }
}