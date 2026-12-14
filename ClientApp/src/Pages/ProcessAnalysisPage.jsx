import { useEffect, useState } from 'react'
import ProjectSelector from '../Components/ProjectSelector'
import AggregatedTimeInStatusChart from '../Components/AggregatedTimeInStatusChart'
import WorkflowDurationChart from '../Components/WorkFlowDurationChart'
import WorkflowDeviationsPanel from '../Components/WorkFlowDeviationsPanel'
import { fetchAnalysis } from '../Services/api'

export default function ProcessAnalysisPage({ projects, settings, setSettings }) {
    const { selectedProjectIds, workingDaysOnly, reopenedOnly, statistic, completionFilter } = settings

    const [analyses, setAnalyses] = useState([])
    const [analysisLoading, setAnalysisLoading] = useState(false)
    const [analysisError, setAnalysisError] = useState('')  

    function setSelectedProjectIds(value) {
        setSettings(previous => ({ ...previous, selectedProjectIds: value }))
    }

    function setWorkingDaysOnly(value) {
        setSettings(previous => ({ ...previous, workingDaysOnly: value }))
    }

    function setReopenedOnly(value) {
        setSettings(previous => ({ ...previous, reopenedOnly: value }))
    }

    function setStatistic(value) {
        setSettings(previous => ({ ...previous, statistic: value }))
    }

    function setCompletionFilter(value) {
        setSettings(previous => ({ ...previous, completionFilter: value }))
    }

    useEffect(() => {
        setAnalyses([])
        setAnalysisError('')
        setAnalysisLoading(false)

        if (selectedProjectIds.length === 0)
            return

        const controller = new AbortController()

        async function loadAnalyses() {
            setAnalysisLoading(true)

            try {
                const results = []

                for (const projectId of selectedProjectIds) {
                    if (controller.signal.aborted)
                        return

                    const url = `/api/analytics/${projectId}/timeinstatus` +
                        `?workingDaysOnly=${workingDaysOnly}&reopenedOnly=${reopenedOnly}` +
                        `&completionFilter=${completionFilter}`

                    const data = await fetchAnalysis(url)
                    const project = projects.find(p => p.id === projectId)

                    const analysis = { ...data, projectName: project?.name ?? String(projectId) }

                    results.push(analysis)
                }

                if (!controller.signal.aborted)
                    setAnalyses(results)

            } catch (error) {
                if (!controller.signal.aborted && error.name !== 'AbortError')
                    setAnalysisError(error.message)
            } finally {
                if (!controller.signal.aborted)
                    setAnalysisLoading(false)
            }
        }

        loadAnalyses()

        return () => controller.abort()

    }, [selectedProjectIds, workingDaysOnly, reopenedOnly, completionFilter, projects])

    return (
        <section>
            <h2>Process Analysis</h2>

            <div className="process-analysis-grid">

                <ProjectSelector projects={projects}
                    selectedProjectIds={selectedProjectIds}
                    onChange={setSelectedProjectIds} />

                <div className="analysis-options">
                    <h3>Time in Status – Analysis options</h3>
                    <label htmlFor="completion-filter">
                        Work item selection:

                        <select id="completion-filter" value={completionFilter}
                            onChange={e => setCompletionFilter(e.target.value)}>

                            <option value="completed">Completed work items</option>
                            <option value="all">All work items</option>
                            <option value="open">Open work items</option>

                        </select>
                    </label>
                    <label>
                        <input type="checkbox" checked={workingDaysOnly}
                            onChange={e => setWorkingDaysOnly(e.target.checked)} />
                        Working days only
                    </label>

                    <label>
                        <input type="checkbox" checked={reopenedOnly}
                            onChange={e => setReopenedOnly(e.target.checked)} />
                        Reopened work items only
                    </label>
                </div>

            </div>

            {selectedProjectIds.length > 0 && (
                <>
                    <div className="process-analysis-grid">
                        <section>
                            <h3>Time in Status – Project Comparison</h3>

                            <label htmlFor="statistic">Statistic: </label>

                            <select id="statistic" value={statistic} onChange={e => setStatistic(e.target.value)}>
                                <option value="p50">Median</option>
                                <option value="mean">Average</option>
                                <option value="p85">85th percentile</option>
                            </select>

                            {analysisLoading && <p>Calculating analysis...</p>}
                            {analysisError && <p>{analysisError}</p>}

                            {analyses.length > 0 && (
                                <AggregatedTimeInStatusChart analyses={analyses} statistic={statistic} />
                            )}
                        </section>

                        <WorkflowDeviationsPanel projects={projects} selectedProjectIds={selectedProjectIds} />
                    </div>

                    {analyses.length > 0 && (
                        <section>
                            <h3>Median Workflow Duration – Project Comparison</h3>

                            <WorkflowDurationChart analyses={analyses} statistic="p50"
                                completionFilter={completionFilter} />

                            <p className="chart-note">
                                The sum of individual status medians may differ from the median of total process durations.
                            </p>
                        </section>
                    )}
                </>
            )}
        </section>
    )
}