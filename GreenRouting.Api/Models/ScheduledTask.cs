using System;

namespace GreenRouting.Api.Models
{
    public class ScheduledTask
    {
        public int Id { get; set; }
        public string ClientName { get; set; } = string.Empty;
        public string TaskType { get; set; } = string.Empty;
        public int DataSizeInGB { get; set; }
    public DateTime TargetWindowStart { get; set; }

        public DateTime TargetWindowEnd { get; set; }
        public DateTime? OptimizedExecutionTime { get; set; }
        public string Status { get; set; } = "Pending";
        public double PredictedCarbonSavedGrams { get; set; }

    }
}
