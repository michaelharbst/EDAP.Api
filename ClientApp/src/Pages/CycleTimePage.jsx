import { useEffect, useState } from 'react'
import CycleTimeChart from '../Components/CycleTimeChart'

export default function CycleTimePage({ projects }) {
    const [selectedProjectId, setSelectedProjectId] = useState('')
    const [analysis, setAnalysis] = useState(null)
    const [analysisLoading, setAnalysisLoading] = useState(false)
    const [analysisError, setAnalysisError] = useState('')
    const [measurement, setMeasurement] = useState('cycle')
    const [workingDaysOnly, setWorkingDaysOnly] = useState(false)

    useEffect(() => {
        setAnalysis(null)
        setAnalysisError('')
        setAnalysisLoading(false)

        if (!selectedProjectId)
            return

        const controller = new AbortController()

        setAnalysisLoading(true)

        const url = `/api/analytics/${selectedProjectId}/cycletime` +
            `?measurement=${measurement}&workingDaysOnly=${workingDaysOnly}`

        fetch(url, { signal: controller.signal })
            .then(response => {
                if (!response.ok)
                    throw new Error(`Analysis failed: HTTP ${response.status}`)

                return response.json()
            })
            .then(data => setAnalysis(data))
            .catch(error => {
                if (error.name !== 'AbortError')
                    setAnalysisError(error.message)
            })
            .finally(() => {
                if (!controller.signal.aborted)
                    setAnalysisLoading(false)
            })

        return () => controller.abort()

    }, [selectedProjectId, measurement, workingDaysOnly])

    const selectedProject = projects.find(p => p.id === Number(selectedProjectId))

    return (
        <section>
            <label htmlFor="project">Select project: </label>

            <select id="project" value={selectedProjectId}
                onChange={e => setSelectedProjectId(e.target.value)}>

                <option value="">-- Select project --</option>

                {projects.map(project => (
                    <option key={project.id} value={project.id}>{project.name}</option>
                ))}
            </select>

            {selectedProject && (
                <section>
                    <h3>{selectedProject.name}</h3>
                    <p>Project key: {selectedProject.key}</p>
                    <p>Data source: {selectedProject.dataSource}</p>
                    <p>Synthetic: {selectedProject.isSynthetic ? 'Yes' : 'No'}</p>
                    <p>Work items: {selectedProject.workItemCount}</p>
                </section>
            )}

            {selectedProject && (
                <section>
                    <h2>Delivery Time Analysis - Cycle Time</h2>

                    <label htmlFor="details">Details: </label>

                    <select id="details" value={measurement}
                        onChange={e => setMeasurement(e.target.value)}>

                        <option value="cycle">In Progress to Done</option>
                        <option value="todo">Include To Do</option>
                        <option value="backlog">Include Backlog and To Do</option>
                        <option value="rework">Rework Time</option>
                    </select>

                    <label className="working-days">
                        <input type="checkbox" checked={workingDaysOnly}
                            onChange={e => setWorkingDaysOnly(e.target.checked)} />
                        Working days only
                    </label>

                    {analysisLoading && <p>Calculating analysis...</p>}
                    {analysisError && <p>{analysisError}</p>}

                    {analysis && (
                        <>
                            <div className="analysis-summary">
                                <div>Number of work items: {analysis.sampleCount}</div>
                                <div>Median: {analysis.p50?.toFixed(2) ?? 'N/A'}</div>
                                <div>85% of work items Done: {analysis.p85?.toFixed(2) ?? 'N/A'}</div>
                            </div>

                            <CycleTimeChart analysis={analysis} />
                        </>
                    )}
                </section>
            )}
        </section>
    )
}