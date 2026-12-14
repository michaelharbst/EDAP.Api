using System.Diagnostics;

namespace EDAP.Api.Services;

public class PythonAnalysisService
{
    private static readonly SemaphoreSlim AnalysisLock = new(2, 2);

    private readonly string _pythonExecutable;
    private readonly string _workingDirectory;
    private readonly string _analysisScript;

    public PythonAnalysisService(IConfiguration configuration)
    {
        _pythonExecutable = configuration["Python:Executable"]
            ?? throw new InvalidOperationException("Python executable is not configured.");

        _workingDirectory = configuration["Python:WorkingDirectory"]
            ?? throw new InvalidOperationException("Python working directory is not configured.");

        _analysisScript = configuration["Python:AnalysisScript"]
            ?? throw new InvalidOperationException("Python analysis script is not configured.");
    }

    public Task<string> AnalyzeProjectAsync(int projectId, string measurement, bool workingDaysOnly)
    {
        return RunAnalysisAsync(projectId, "cycle-time", workingDaysOnly, ["--measurement", measurement]);
    }

    public Task<string> AnalyzeTimeInStatusAsync(int projectId, bool workingDaysOnly,
        bool reopenedOnly, string completionFilter = "completed")
    {
        string[] arguments = reopenedOnly
            ? ["--completion-filter", completionFilter, "--reopened-only"]
            : ["--completion-filter", completionFilter];

        return RunAnalysisAsync(projectId, "time-in-status", workingDaysOnly, arguments);
    }

    public Task<string> AnalyzeIndividualTimeInStatusAsync(int projectId, string workItemKey, bool workingDaysOnly)
    {
        return RunAnalysisAsync(projectId, "individual-time-in-status", workingDaysOnly,
            ["--work-item-key", workItemKey]);
    }

    public Task<string> AnalyzeProcessConformanceAsync(int projectId, string[] expectedWorkflow)
    {
        string[] arguments = ["--expected-workflow", .. expectedWorkflow];

        return RunAnalysisAsync(projectId, "process-conformance", false, arguments);
    }

    private async Task<string> RunAnalysisAsync(int projectId, string analysis, bool workingDaysOnly,
        string[] arguments)
    {
        await AnalysisLock.WaitAsync();

        try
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

            startInfo.ArgumentList.Add(_analysisScript);
            startInfo.ArgumentList.Add("--project-id");
            startInfo.ArgumentList.Add(projectId.ToString());
            startInfo.ArgumentList.Add("--analysis");
            startInfo.ArgumentList.Add(analysis);

            if (workingDaysOnly)
                startInfo.ArgumentList.Add("--working-days-only");

            foreach (var argument in arguments)
                startInfo.ArgumentList.Add(argument);

            using var process = Process.Start(startInfo)
                ?? throw new InvalidOperationException("Failed to start Python.");

            var outputTask = process.StandardOutput.ReadToEndAsync();
            var errorTask = process.StandardError.ReadToEndAsync();

            await process.WaitForExitAsync();

            var output = await outputTask;
            var error = await errorTask;

            if (process.ExitCode != 0)
                throw new InvalidOperationException($"Python analysis failed: {error}");

            return output;
        }
        finally
        {
            AnalysisLock.Release();
        }
    }
}