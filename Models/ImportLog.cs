namespace EDAP.Api.Models
{
    public class ImportLog
    {
        public int Id { get; set; }
        public string JiraProjectKey { get; set; } = string.Empty;
        public DateTime ImportedStart { get; set; }
        public DateTime ImportedCompleted { get; set; }
        public string Status { get; set; } = "Running";
        public string? Message { get; set; }
    }
}
