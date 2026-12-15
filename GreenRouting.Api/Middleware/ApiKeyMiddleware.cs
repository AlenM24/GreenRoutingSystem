using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;

namespace GreenRouting.Api.Middleware
{
    public class ApiKeyMiddleware
    {
        private readonly RequestDelegate _next;
        private readonly IConfiguration _config;

        public ApiKeyMiddleware(RequestDelegate next, IConfiguration config)
        {
            _next = next;
            _config = config;
        }

        public async Task InvokeAsync(HttpContext context)
        {
            if (context.Request.Path.StartsWithSegments("/api"))
            {
                if (!context.Request.Headers.TryGetValue("X-Api-Key", out var apiKey) ||
                    !context.Request.Headers.TryGetValue("X-Tenant-Id", out var tenantId))
                {
                    context.Response.StatusCode = 401;
                    await context.Response.WriteAsJsonAsync(new { error = "Missing X-Api-Key or X-Tenant-Id header." });
                    return;
                }

                var clientTenants = _config.GetSection("ClientTenants");
                var expectedTenant = clientTenants[apiKey.ToString().Trim()];

                if (string.IsNullOrWhiteSpace(expectedTenant) || expectedTenant != tenantId.ToString().Trim())
                {
                    context.Response.StatusCode = 403;
                    await context.Response.WriteAsJsonAsync(new { error = "Invalid API Key or Tenant ID mismatch." });
                    return;
                }
            }

            await _next(context);
        }
    }
}
