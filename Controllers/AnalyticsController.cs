using EDAP.Api.Data;
using EDAP.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;

namespace EDAP.Api.Controllers;

[ApiController]
[Authorize(Roles = "Admin,Analyst")]
[Route("api/[controller]")]
public class AnalyticsController : ControllerBase
{
    private readonly Db _context;
    private readonly PythonAnalysisService _analysisService;
    private readonly WorkflowConfigurationService _workflowService;

    public AnalyticsController(Db context, PythonAnalysisService analysisService, WorkflowConfigurationService workflowService)
    {
        _context = context;
        _analysisService = analysisService;
        _workflowService = workflowService;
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
    public async Task<IActionResult> GetProcessConformance(int projectId)
    {
        if (!await _context.Projects.AnyAsync(p => p.Id == projectId))
            return NotFound("Project not found.");

        var expectedWorkflow = await _workflowService.GetWorkflowAsync(projectId);

        var json = await _analysisService.AnalyzeProcessConformanceAsync(projectId, expectedWorkflow);

        return Content(json, "application/json");
    }


}