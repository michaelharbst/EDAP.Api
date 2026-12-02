namespace EDAP.Api.Models;

public class WorkItem
{
    public int Id { get; set; }
    public int ProjectId { get; set; }

    public string JiraIssueId { get; set; } = string.Empty;
    public string JiraIssueKey { get; set; } = string.Empty;

    public string Summary { get; set; } = string.Empty;
    public string IssueType { get; set; } = string.Empty;

    public string StatusId { get; set; } = string.Empty;
    public string StatusName { get; set; } = string.Empty;

    public string? ResolutionId { get; set; }
    public string? ResolutionName { get; set; }

    public string? Priority { get; set; }
    public decimal? StoryPoints { get; set; }

    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public DateTime? ResolvedAt { get; set; }

    public Project Project { get; set; } = null!;

    public int DataSourceId { get; set; }
    public DataSource DataSource { get; set; } = null!;

    public ICollection<ChangeEvent> ChangeEvents { get; set; }
        = new List<ChangeEvent>();
}