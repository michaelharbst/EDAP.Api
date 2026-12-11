using System.Diagnostics;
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

    public PythonImportService(Db context, IConfiguration configuration, ILogger<PythonImportService> logger    )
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
            await RunImportAsync(projectKey);

            importLog.Status = "Completed";
            importLog.Message = "Jira import completed successfully.";
        }
        catch (Exception ex)
        {
            _logger.LogError(ex,"Jira import failed for project {ProjectKey}.", projectKey);
            importLog.Status = "Failed";
            importLog.Message = "Jira import failed. Check application logs.";
        }
        finally
        {
            importLog.ImportedCompleted = DateTime.UtcNow;
            await _context.SaveChangesAsync();
        }

        return importLog;
    }

    private async Task RunImportAsync(string projectKey)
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

        await outputTask;
        await errorTask;

        if (process.ExitCode != 0)
            throw new InvalidOperationException(
                $"Python import failed with exit code {process.ExitCode}.");
    }
}