import { useEffect, useState, useRef } from 'react'
import ProjectSelector from '../Components/ProjectSelector'
import AggregatedTimeInStatusChart from '../Components/AggregatedTimeInStatusChart'
import WorkflowDurationChart from '../Components/WorkFlowDurationChart'
import WorkflowDeviationsPanel from '../Components/WorkFlowDeviationsPanel'

export default function ProcessAnalysisPage({ projects }) {
    const [selectedProjectIds, setSelectedProjectIds] = useState([])
    const [workingDaysOnly, setWorkingDaysOnly] = useState(false)
    const [reopenedOnly, setReopenedOnly] = useState(false)
    const [statistic, setStatistic] = useState('p50')
    const [completionFilter, setCompletionFilter] = useState('completed')

    const [analyses, setAnalyses] = useState([])
    const [analysisLoading, setAnalysisLoading] = useState(false)
    const [analysisError, setAnalysisError] = useState('')
    const analysisCache = useRef(new Map())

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
                    const cacheKey = `${projectId}-${workingDaysOnly}-${reopenedOnly}-${completionFilter}`

                    if (analysisCache.current.has(cacheKey)) {
                        results.push(analysisCache.current.get(cacheKey))
                        continue
                    }

                    const url = `/api/analytics/${projectId}/timeinstatus` +
                        `?workingDaysOnly=${workingDaysOnly}&reopenedOnly=${reopenedOnly}` +
                        `&completionFilter=${completionFilter}`

                    const response = await fetch(url, { signal: controller.signal })

                    if (!response.ok)
                        throw new Error(`Analysis failed for project ${projectId}: HTTP ${response.status}`)

                    const data = await response.json()
                    const project = projects.find(p => p.id === projectId)

                    const analysis = { ...data, projectName: project?.name ?? String(projectId) }

                    analysisCache.current.set(cacheKey, analysis)
                    results.push(analysis)
                }

                if (!controller.signal.aborted)
                    setAnalyses(results)

            } catch (error) {
                if (error.name !== 'AbortError')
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