namespace EDAP.Api.Models;

public class ImportLog
{
    public int Id { get; set; }
    public string JiraProjectKey { get; set; } = string.Empty;

    public DateTime ImportedStart { get; set; }
    public DateTime? ImportedCompleted { get; set; }

    public string Status { get; set; } = "Running";
    public string? Message { get; set; }

    public int? TotalCount { get; set; }
    public int? NewCount { get; set; }
    public int? UpdatedCount { get; set; }
    public int? UnchangedCount { get; set; }
    public int? MissingCount { get; set; }
}