using Microsoft.EntityFrameworkCore;
using GreenRouting.Api.Models;

namespace GreenRouting.Api.Data
{
    //ORM gateway
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
        {
        }

        public DbSet<ScheduledTask> ScheduledTasks { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Explicitly map entity property constraints if needed
            modelBuilder.Entity<ScheduledTask>().HasKey(t => t.Id);
        }
    }
}
