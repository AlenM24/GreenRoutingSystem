using System;

namespace GreenRouting.Api.Models
{
    public class ScheduledTask
    {
        public int Id { get; set; }
        public string TenantId { get; set; } = "default-tenant";
        public string ClientName { get; set; } = string.Empty;
        public string TaskType { get; set; } = string.Empty;
        public int DataSizeInGB { get; set; }
        public string GridRegion { get; set; } = "UK-NESO";
        public DateTime TargetWindowStart { get; set; }
        public DateTime TargetWindowEnd { get; set; }
        public DateTime? OptimizedExecutionTime { get; set; }
        public string Status { get; set; } = "Pending";
        public int BaselineCarbonIntensity { get; set; } = 210;
        public int OptimizedCarbonIntensity { get; set; }
        public double PredictedCarbonSavedGrams { get; set; }
        public string? WebhookUrl { get; set; }
        public DateTime? DispatchedAtUtc { get; set; }
        public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
    }
}