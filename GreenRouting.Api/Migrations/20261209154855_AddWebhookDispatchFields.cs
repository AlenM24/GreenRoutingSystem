using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GreenRouting.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddWebhookDispatchFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "DispatchedAtUtc",
                table: "ScheduledTasks",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "WebhookUrl",
                table: "ScheduledTasks",
                type: "text",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "DispatchedAtUtc",
                table: "ScheduledTasks");

            migrationBuilder.DropColumn(
                name: "WebhookUrl",
                table: "ScheduledTasks");
        }
    }
}
