using EDAP.Api.Data;
using EDAP.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;

namespace EDAP.Api.Controllers;

[ApiController]
[Authorize(Roles = "Admin,Analyst")]
[Route("api/[controller]")]
public class ProjectsController : ControllerBase
{
    private readonly Db _context;
    private readonly WorkflowConfigurationService _workflowService;
    
    public ProjectsController(Db context, WorkflowConfigurationService workflowService)
    {
        _context = context;
        _workflowService = workflowService;
    }
    [HttpGet("{projectId:int}/workflow")]
    public async Task<IActionResult> GetWorkflow(int projectId)
    {
        if (!await _context.Projects.AnyAsync(p => p.Id == projectId))
            return NotFound("Project not found.");

        var statuses = await _workflowService.GetWorkflowAsync(projectId);

        return Ok(new
        {
            ProjectId = projectId,
            Statuses = statuses
        });
    }

    [Authorize(Roles = "Admin")]
    [HttpPut("{projectId:int}/workflow")]
    public async Task<IActionResult> SaveWorkflow(int projectId, [FromBody] string[] statuses)
    {
        if (!WorkflowConfigurationService.IsValidWorkflow(statuses))
            return BadRequest("Invalid workflow configuration.");

        if (!await _context.Projects.AnyAsync(p => p.Id == projectId))
            return NotFound("Project not found.");

        await _workflowService.SaveWorkflowAsync(projectId, statuses);

        return Ok(new
        {
            ProjectId = projectId,
            Statuses = statuses
        });
    }

    [Authorize(Roles = "Admin")]
    [HttpDelete("{projectId:int}/workflow")]
    public async Task<IActionResult> ResetWorkflow(int projectId)
    {
        if (!await _context.Projects.AnyAsync(p => p.Id == projectId))
            return NotFound("Project not found.");

        await _workflowService.ResetWorkflowAsync(projectId);

        return NoContent();
    }


    [HttpGet]
    public async Task<IActionResult> GetProjects()
    {
        var projects = await _context.Projects
            .AsNoTracking()
            .OrderBy(p => p.Name)
            .Select(p => new
            {
                p.Id,
                p.Name,
                Key = p.JiraProjectKey,
                DataSource = p.DataSource.Name,
                p.DataSource.IsSynthetic,
                WorkItemCount = p.WorkItems.Count
            })
            .ToListAsync();

        return Ok(projects);
    }

    [HttpGet("{projectId:int}/workitems")]
    public async Task<IActionResult> GetWorkItems(int projectId)
    {
        if (!await _context.Projects.AnyAsync(p => p.Id == projectId))
        {
            return NotFound();
        }
        var workItems = await _context.WorkItems
            .AsNoTracking()
            .Where(w => w.ProjectId == projectId)
            .OrderBy(w => w.CreatedAt)
            .Select(w => new
            {
                w.Id,
                Key = w.JiraIssueKey,
                w.Summary,
                w.IssueType,
                w.StatusName,
                w.Priority,
                w.CreatedAt,
                w.UpdatedAt,
                w.ResolvedAt,
                w.StoryPoints
            })
        .ToListAsync();

        return Ok(workItems);
    }
}