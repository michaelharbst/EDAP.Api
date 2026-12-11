using EDAP.Api.Models;
using Microsoft.AspNetCore.Identity;

namespace EDAP.Api.Data;

public static class IdentityInitializer
{
    public static async Task InitializeAsync(IServiceProvider services, IConfiguration configuration)
    {
        using var scope = services.CreateScope();

        var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();

        string[] roles = ["Admin", "Analyst"];

        foreach (var role in roles)
        {
            if (!await roleManager.RoleExistsAsync(role))
            {
                var result = await roleManager.CreateAsync(new IdentityRole(role));
                EnsureSuccess(result);
            }
        }

        var adminEmail = configuration["Admin:Email"]
            ?? throw new InvalidOperationException("Admin email is not configured.");

        var admin = await userManager.FindByEmailAsync(adminEmail);

        if (admin == null)
        {
            var adminPassword = configuration["Admin:Password"]
                ?? throw new InvalidOperationException("Admin password is not configured.");

            admin = new ApplicationUser
            {
                UserName = adminEmail,
                Email = adminEmail,
                EmailConfirmed = true
            };

            var result = await userManager.CreateAsync(admin, adminPassword);
            EnsureSuccess(result);
        }

        if (!await userManager.IsInRoleAsync(admin, "Admin"))
        {
            var result = await userManager.AddToRoleAsync(admin, "Admin");
            EnsureSuccess(result);
        }
    }

    private static void EnsureSuccess(IdentityResult result)
    {
        if (!result.Succeeded)
        {
            var errors = string.Join("; ", result.Errors.Select(e => e.Description));
            throw new InvalidOperationException(errors);
        }
    }
}