using EDAP.Api.Models;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace EDAP.Api.Data;

public class Db : IdentityDbContext<ApplicationUser>
{
    public Db(
        DbContextOptions<Db> options)
        : base(options)
    {
    }

    public DbSet<DataSource> DataSources { get; set; }
    public DbSet<Project> Projects { get; set; }
    public DbSet<WorkItem> WorkItems { get; set; }
    public DbSet<ChangeEvent> ChangeEvents { get; set; }
    public DbSet<AnalysisProfile> AnalysisProfiles { get; set; }
    public DbSet<WorkflowStatus> WorkflowStatuses { get; set; }
    public DbSet<ImportLog> ImportLogs { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Project>()
            .HasIndex(p => new
            {
                p.DataSourceId,
                p.JiraProjectId
            })
            .IsUnique();

        modelBuilder.Entity<WorkItem>()
            .HasIndex(w => new
            {
                w.DataSourceId,
                w.JiraIssueId
            })
            .IsUnique();

        modelBuilder.Entity<ChangeEvent>()
            .HasIndex(c => new
            {
                c.WorkItemId,
                c.JiraChangelogId,
                c.ChangeIndex
            })
            .IsUnique();

        modelBuilder.Entity<AnalysisProfile>()
            .HasIndex(p => new
            {
                p.ProjectId,
                p.Name
            })
            .IsUnique();

        modelBuilder.Entity<AnalysisProfile>()
            .HasIndex(p => p.ProjectId)
            .HasFilter("[IsDefault] = 1")
            .IsUnique();

        modelBuilder.Entity<Project>()
            .Property(p => p.JiraProjectId)
            .HasMaxLength(100);

        modelBuilder.Entity<WorkItem>()
            .Property(w => w.JiraIssueId)
            .HasMaxLength(100);

        modelBuilder.Entity<ChangeEvent>()
            .Property(c => c.JiraChangelogId)
            .HasMaxLength(100);

        modelBuilder.Entity<AnalysisProfile>()
            .Property(p => p.Name)
            .HasMaxLength(100);

        modelBuilder.Entity<WorkItem>()
            .Property(w => w.StoryPoints)
            .HasPrecision(10, 2);

        //Import workflow statuses

        modelBuilder.Entity<WorkflowStatus>()
    .Property(s => s.StatusName)
    .HasMaxLength(100)
    .IsRequired();

        modelBuilder.Entity<WorkflowStatus>()
            .HasIndex(s => new
            {
                s.AnalysisProfileId,
                s.Position
            })
            .IsUnique();

        modelBuilder.Entity<WorkflowStatus>()
            .HasIndex(s => new
            {
                s.AnalysisProfileId,
                s.StatusName
            })
            .IsUnique();

        modelBuilder.Entity<WorkflowStatus>()
            .HasOne(s => s.AnalysisProfile)
            .WithMany(p => p.WorkflowStatuses)
            .HasForeignKey(s => s.AnalysisProfileId)
            .OnDelete(DeleteBehavior.Cascade);

        // Import logging

        modelBuilder.Entity<ImportLog>()
            .Property(i => i.JiraProjectKey)
            .HasMaxLength(100)
            .IsRequired();

        modelBuilder.Entity<ImportLog>()
            .Property(i => i.Status)
            .HasMaxLength(20)
            .IsRequired();

        modelBuilder.Entity<ImportLog>()
            .Property(i => i.Message)
            .HasMaxLength(4000);

        modelBuilder.Entity<ImportLog>()
            .HasIndex(i => new
            {
                i.JiraProjectKey,
                i.ImportedStart
            });

        modelBuilder.Entity<Project>()
    .HasAlternateKey(p => new
    {
        p.Id,
        p.DataSourceId
    });

        modelBuilder.Entity<WorkItem>()
            .HasOne(w => w.Project)
            .WithMany(p => p.WorkItems)
            .HasForeignKey(w => new
            {
                w.ProjectId,
                w.DataSourceId
            })
            .HasPrincipalKey(p => new
            {
                p.Id,
                p.DataSourceId
            });

        modelBuilder.Entity<WorkItem>()
            .HasOne(w => w.DataSource)
            .WithMany(d => d.WorkItems)
            .HasForeignKey(w => w.DataSourceId)
            .OnDelete(DeleteBehavior.NoAction);
    }
}