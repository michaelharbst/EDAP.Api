using EDAP.Api.Data;
using EDAP.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EDAP.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AnalyticsController : ControllerBase
{
    private readonly Db _context;
    private readonly PythonAnalysisService _analysisService;

    public AnalyticsController(Db context, PythonAnalysisService analysisService)
    {
        _context = context;
        _analysisService = analysisService;
    }

    [HttpGet("{projectId:int}/cycletime")]
    public async Task<IActionResult> GetCycleTime(
        int projectId,
        string measurement = "cycle",
        bool workingDaysOnly = false)
    {
        if (measurement is not ("cycle" or "todo" or "backlog" or "rework"))
            return BadRequest("Invalid measurement type.");

        if (!await _context.Projects.AnyAsync(p => p.Id == projectId))
            return NotFound("Project not found.");

        var json = await _analysisService.AnalyzeProjectAsync(
            projectId, measurement, workingDaysOnly);

        return Content(json, "application/json");
    }
}