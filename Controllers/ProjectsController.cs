using EDAP.Api.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EDAP.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ProjectsController : ControllerBase
{
    private readonly Db _context;

    public ProjectsController(Db context)
    {
        _context = context;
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