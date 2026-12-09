using System.Diagnostics;

namespace EDAP.Api.Services;

public class PythonAnalysisService
{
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

    public async Task<string> AnalyzeProjectAsync(
        int projectId, string measurement, bool workingDaysOnly)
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
        startInfo.ArgumentList.Add("--measurement");
        startInfo.ArgumentList.Add(measurement);

        if (workingDaysOnly)
            startInfo.ArgumentList.Add("--working-days-only");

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
}