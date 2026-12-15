using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GreenRouting.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddMultiTenantAndAuditFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "BaselineCarbonIntensity",
                table: "ScheduledTasks",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<DateTime>(
                name: "CreatedAtUtc",
                table: "ScheduledTasks",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            migrationBuilder.AddColumn<string>(
                name: "GridRegion",
                table: "ScheduledTasks",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<int>(
                name: "OptimizedCarbonIntensity",
                table: "ScheduledTasks",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "TenantId",
                table: "ScheduledTasks",
                type: "text",
                nullable: false,
                defaultValue: "");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "BaselineCarbonIntensity",
                table: "ScheduledTasks");

            migrationBuilder.DropColumn(
                name: "CreatedAtUtc",
                table: "ScheduledTasks");

            migrationBuilder.DropColumn(
                name: "GridRegion",
                table: "ScheduledTasks");

            migrationBuilder.DropColumn(
                name: "OptimizedCarbonIntensity",
                table: "ScheduledTasks");

            migrationBuilder.DropColumn(
                name: "TenantId",
                table: "ScheduledTasks");
        }
    }
}
