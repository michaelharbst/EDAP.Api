namespace EDAP.Api.Models;

public class DataSource
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? BaseUrl { get; set; }
    public bool IsSynthetic { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<Project> Projects { get; set; }
        = new List<Project>();
    public ICollection<WorkItem> WorkItems { get; set; }
    = new List<WorkItem>();
}