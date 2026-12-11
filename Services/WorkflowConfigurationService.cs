
using EDAP.Api.Data;
using EDAP.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace EDAP.Api.Services;

public class WorkflowConfigurationService
{
    private readonly Db _context;

    private static readonly string[] AllowedStatuses =
        ["Backlog", "To Do", "In Progress", "In Review", "Done"];

    private static readonly string[] DefaultWorkflow =
        ["To Do", "In Progress", "In Review", "Done"];

    public WorkflowConfigurationService(Db context)
    {
        _context = context;
    }

    public async Task<string[]> GetWorkflowAsync(int projectId)
    {
        var statuses = await _context.WorkflowStatuses
            .AsNoTracking()
            .Where(s => s.AnalysisProfile.ProjectId == projectId
                && s.AnalysisProfile.IsDefault)
            .OrderBy(s => s.Position)
            .Select(s => s.StatusName)
            .ToArrayAsync();

        return statuses.Length == 0
            ? DefaultWorkflow.ToArray()
            : statuses;
    }

    public static bool IsValidWorkflow(string[] statuses)
    {
        if (statuses.Length < 2)
            return false;

        if (statuses[^1] != "Done")
            return false;

        var orderedStatuses = AllowedStatuses
            .Where(s => statuses.Contains(s))
            .ToArray();

        return statuses.SequenceEqual(orderedStatuses);
    }

    public async Task SaveWorkflowAsync(int projectId, string[] statuses)
    {
        if (!IsValidWorkflow(statuses))
            throw new ArgumentException("Invalid workflow configuration.");

        await using var transaction =
            await _context.Database.BeginTransactionAsync();

        var profile = await _context.AnalysisProfiles
            .Include(p => p.WorkflowStatuses)
            .SingleOrDefaultAsync(p => p.ProjectId == projectId && p.IsDefault);

        if (profile == null)
        {
            profile = new AnalysisProfile
            {
                ProjectId = projectId,
                Name = "Default",
                IsDefault = true
            };

            _context.AnalysisProfiles.Add(profile);
        }
        else
        {
            _context.WorkflowStatuses.RemoveRange(profile.WorkflowStatuses);
            await _context.SaveChangesAsync();
        }

        for (int i = 0; i < statuses.Length; i++)
        {
            profile.WorkflowStatuses.Add(new WorkflowStatus
            {
                StatusName = statuses[i],
                Position = i + 1
            });
        }

        profile.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
        await transaction.CommitAsync();
    }

    public async Task ResetWorkflowAsync(int projectId)
    {
        var profile = await _context.AnalysisProfiles
            .Include(p => p.WorkflowStatuses)
            .SingleOrDefaultAsync(p => p.ProjectId == projectId && p.IsDefault);

        if (profile == null)
            return;

        _context.WorkflowStatuses.RemoveRange(profile.WorkflowStatuses);

        profile.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();
    }
}