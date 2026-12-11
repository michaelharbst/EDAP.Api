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

    [HttpGet("{projectId:int}/timeinstatus")]
    public async Task<IActionResult> GetTimeInStatus(int projectId, bool workingDaysOnly = false,
    bool reopenedOnly = false, string completionFilter = "completed")
    {
        if (completionFilter is not ("completed" or "all" or "open"))
            return BadRequest("Invalid completion filter.");
        if (!await _context.Projects.AnyAsync(p => p.Id == projectId))
            return NotFound("Project not found.");

        var json = await _analysisService.AnalyzeTimeInStatusAsync(projectId, workingDaysOnly, reopenedOnly, completionFilter);

        return Content(json, "application/json");
    }

    [HttpGet("{projectId:int}/timeinstatus/{workItemKey}")]
    public async Task<IActionResult> GetIndividualTimeInStatus(int projectId, string workItemKey,
    bool workingDaysOnly = false)
    {
        if (!await _context.Projects.AnyAsync(p => p.Id == projectId))
            return NotFound("Project not found.");

        if (!await _context.WorkItems.AnyAsync(w => w.ProjectId == projectId && w.JiraIssueKey == workItemKey))
            return NotFound("Work item not found.");

        var json = await _analysisService.AnalyzeIndividualTimeInStatusAsync(projectId, workItemKey, workingDaysOnly);

        return Content(json, "application/json");
    }

    [HttpGet("{projectId:int}/conformance")]
    public async Task<IActionResult> GetProcessConformance(int projectId, [FromQuery] string[] expectedWorkflow)
    {
        if (expectedWorkflow.Length < 2)
            return BadRequest("Workflow must contain at least two statuses.");

        if (expectedWorkflow.Any(string.IsNullOrWhiteSpace))
            return BadRequest("Status names must not be empty.");

        if (expectedWorkflow.Distinct().Count() != expectedWorkflow.Length)
            return BadRequest("Workflow must not contain duplicate statuses.");

        if (!await _context.Projects.AnyAsync(p => p.Id == projectId))
            return NotFound("Project not found.");

        var json = await _analysisService.AnalyzeProcessConformanceAsync(projectId, expectedWorkflow);

        return Content(json, "application/json");
    }


}