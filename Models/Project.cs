namespace EDAP.Api.Models;

public class Project
{
    public int Id { get; set; }
    public int DataSourceId { get; set; }

    public string JiraProjectId { get; set; } = string.Empty;
    public string JiraProjectKey { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;

    public DataSource DataSource { get; set; } = null!;

    public ICollection<WorkItem> WorkItems { get; set; }
        = new List<WorkItem>();

    public ICollection<AnalysisProfile> AnalysisProfiles { get; set; }
        = new List<AnalysisProfile>();
}