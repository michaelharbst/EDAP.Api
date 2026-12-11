namespace EDAP.Api.Models;

public class WorkflowStatus
{
    public int Id { get; set; }
    public int AnalysisProfileId { get; set; }

    public string StatusName { get; set; } = string.Empty;
    public int Position { get; set; }

    public AnalysisProfile AnalysisProfile { get; set; } = null!;
}