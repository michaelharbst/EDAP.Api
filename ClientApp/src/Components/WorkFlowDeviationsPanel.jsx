import { useEffect, useState } from 'react'
import WorkflowDeviationsChart from './WorkFlowDeviationChart'
import { fetchAnalysis } from '../Services/api'

export default function WorkflowDeviationsPanel({ projects, selectedProjectIds }) {
    const [analyses, setAnalyses] = useState([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    useEffect(() => {
        const controller = new AbortController()

        async function loadAnalyses() {
            setLoading(true)
            setError('')
            setAnalyses([])

            try {
                const results = []

                for (const projectId of selectedProjectIds) {
                    if (controller.signal.aborted)
                        return

                    const url = `/api/analytics/${projectId}/conformance`
                    const data = await fetchAnalysis(url)
                    const project = projects.find(p => p.id === projectId)
                    const analysis = { ...data, projectName: project?.name ?? String(projectId) }

                    results.push(analysis)
                }

                if (!controller.signal.aborted)
                    setAnalyses(results)

            } catch (error) {
                if (!controller.signal.aborted)
                    setError(error.message)
            } finally {
                if (!controller.signal.aborted)
                    setLoading(false)
            }
        }

        loadAnalyses()

        return () => controller.abort()

    }, [selectedProjectIds, projects])

    const workflowGroups = new Map()

    for (const analysis of analyses) {
        const workflow = analysis.expectedStatuses.join(' → ')

        if (!workflowGroups.has(workflow))
            workflowGroups.set(workflow, [])

        workflowGroups.get(workflow).push(analysis.projectName)
    }

    return (
        <section>
            <h3>Workflow Deviations – Project Comparison</h3>

            {loading && <p>Calculating workflow analysis...</p>}
            {error && <p>{error}</p>}

            {analyses.length > 0 && (
                <>
                    <div className="expected-workflow">
                        <strong>Standard processes:</strong>

                        {[...workflowGroups.entries()].map(([workflow, projectNames]) => (
                            <div key={workflow} className="workflow-group">
                                <strong>{projectNames.join(', ')}</strong>
                                <div>{workflow}</div>
                            </div>
                        ))}
                    </div>

                    <WorkflowDeviationsChart analyses={analyses} />
                </>
            )}
        </section>
    )
}