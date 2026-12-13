using System.Diagnostics;
using System.Text.Json;
using EDAP.Api.Data;
using EDAP.Api.Models;

namespace EDAP.Api.Services;

public class PythonImportService
{
    private readonly Db _context;
    private readonly string _pythonExecutable;
    private readonly string _workingDirectory;
    private readonly string _importScript;
    private readonly ILogger<PythonImportService> _logger;

    public PythonImportService(Db context, IConfiguration configuration, ILogger<PythonImportService> logger)
    {
        _context = context;
        _logger = logger;

        _pythonExecutable = configuration["Python:Executable"]
            ?? throw new InvalidOperationException("Python executable is not configured.");

        _workingDirectory = configuration["Python:WorkingDirectory"]
            ?? throw new InvalidOperationException("Python working directory is not configured.");

        _importScript = configuration["Python:ImportScript"]
            ?? "run_import.py";
    }

    public async Task<ImportLog> ImportProjectAsync(string projectKey)
    {
        var importLog = new ImportLog
        {
            JiraProjectKey = projectKey,
            ImportedStart = DateTime.UtcNow,
            Status = "Running"
        };

        _context.ImportLogs.Add(importLog);
        await _context.SaveChangesAsync();

        try
        {
            var output = await RunImportAsync(projectKey);

            using var document = JsonDocument.Parse(output);
            var statistics = document.RootElement;

            importLog.TotalCount = statistics.GetProperty("totalCount").GetInt32();
            importLog.NewCount = statistics.GetProperty("newCount").GetInt32();
            importLog.UpdatedCount = statistics.GetProperty("updatedCount").GetInt32();
            importLog.UnchangedCount = statistics.GetProperty("unchangedCount").GetInt32();
            importLog.MissingCount = statistics.GetProperty("missingCount").GetInt32();

            importLog.Status = "Completed";
            importLog.Message = "Jira import completed successfully.";
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Jira import failed for project {ProjectKey}.", projectKey);

            importLog.Status = "Failed";
            importLog.Message = $"Import of Jira project {projectKey} failed. " +
                "Check the project key, permissions and application logs.";
        }
        finally
        {
            importLog.ImportedCompleted = DateTime.UtcNow;
            await _context.SaveChangesAsync();
        }

        return importLog;
    }

    private async Task<string> RunImportAsync(string projectKey)
    {
        var startInfo = new ProcessStartInfo
        {
            FileName = _pythonExecutable,
            WorkingDirectory = _workingDirectory,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            UseShellExecute = false,
            CreateNoWindow = true
        };

        startInfo.ArgumentList.Add(_importScript);
        startInfo.ArgumentList.Add("--project-key");
        startInfo.ArgumentList.Add(projectKey);

        using var process = Process.Start(startInfo)
            ?? throw new InvalidOperationException("Failed to start Python.");

        var outputTask = process.StandardOutput.ReadToEndAsync();
        var errorTask = process.StandardError.ReadToEndAsync();

        await process.WaitForExitAsync();

        var output = await outputTask;
        var error = await errorTask;

        if (process.ExitCode != 0)
        {
            _logger.LogError("Python import failed with exit code {ExitCode}:\n{Diagnostics}",
                process.ExitCode, error);

            throw new InvalidOperationException($"Python import failed with exit code {process.ExitCode}.");
        }

        if (!string.IsNullOrWhiteSpace(error))
            _logger.LogInformation("Python import diagnostics:\n{Diagnostics}", error);

        return output;
    }
}