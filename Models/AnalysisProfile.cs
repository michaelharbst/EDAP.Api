namespace EDAP.Api.Models;


public class AnalysisProfile
{
    public int Id { get; set; }
    public int ProjectId { get; set; }

    public string Name { get; set; } = "Default";
    public bool IsDefault { get; set; } = true;

    public bool IncludeWeekends { get; set; } = true;

    public string TimeZoneId { get; set; } = "Europe/Stockholm";

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public Project Project { get; set; } = null!;

    public ICollection<WorkflowStatus> WorkflowStatuses { get; set; } = new List<WorkflowStatus>();
}