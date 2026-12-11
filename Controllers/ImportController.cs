using EDAP.Api.Data;
using EDAP.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Text.RegularExpressions;

namespace EDAP.Api.Controllers;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/[controller]")]
public class ImportController : ControllerBase
{
    private readonly Db _context;
    private readonly PythonImportService _importService;
    private static readonly SemaphoreSlim ImportLock = new(1, 1);

    public ImportController(Db context, PythonImportService importService)
    {
        _context = context;
        _importService = importService;
    }

    [HttpPost("{projectKey}")]
    public async Task<IActionResult> ImportProject(string projectKey)
    {
        projectKey = projectKey.Trim().ToUpperInvariant();

        if (!Regex.IsMatch(projectKey, @"^[A-Z][A-Z0-9_]{0,99}$"))
            return BadRequest("Invalid Jira project key.");

        if (!await ImportLock.WaitAsync(0))
            return Conflict("Another import is already running.");

        try
        {
            var result = await _importService.ImportProjectAsync(projectKey);

            if (result.Status == "Failed")
                return StatusCode(500, result);

            return Ok(result);
        }
        finally
        {
            ImportLock.Release();
        }
    }

    [HttpGet("history")]
    public async Task<IActionResult> GetImportHistory()
    {
        var imports = await _context.ImportLogs.AsNoTracking()
            .OrderByDescending(i => i.ImportedStart)
            .Take(50)
            .ToListAsync();

        return Ok(imports);
    }

    [HttpGet("latest/{projectKey}")]
    public async Task<IActionResult> GetLatestImport(string projectKey)
    {
        projectKey = projectKey.Trim().ToUpperInvariant();

        var import = await _context.ImportLogs.AsNoTracking()
            .Where(i => i.JiraProjectKey == projectKey && i.Status == "Completed")
            .OrderByDescending(i => i.ImportedCompleted)
            .FirstOrDefaultAsync();

        if (import == null)
            return NotFound("No successful import found.");

        return Ok(import);
    }
}