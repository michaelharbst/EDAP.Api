namespace EDAP.Api.Models;

public class ChangeEvent
{
    public int Id { get; set; }
    public int WorkItemId { get; set; }

    public string JiraChangelogId { get; set; } = string.Empty;
    public int ChangeIndex { get; set; }

    public DateTime ChangedAt { get; set; }

    public string? FieldId { get; set; }
    public string FieldName { get; set; } = string.Empty;

    public string? FromValueId { get; set; }
    public string? FromValue { get; set; }

    public string? ToValueId { get; set; }
    public string? ToValue { get; set; }

    public WorkItem WorkItem { get; set; } = null!;
}