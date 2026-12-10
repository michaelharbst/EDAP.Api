import { useEffect, useRef, useState } from 'react'
import WorkflowDeviationsChart from './WorkFlowDeviationChart'

const EXPECTED_WORKFLOW = ['To Do', 'In Progress', 'In Review', 'Done']

export default function WorkflowDeviationsPanel({ projects, selectedProjectIds }) {

    const [analyses, setAnalyses] = useState([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const analysisCache = useRef(new Map())

    useEffect(() => {
        const controller = new AbortController()

        async function loadAnalyses() {
            setLoading(true)
            setError('')
            setAnalyses([])

            try {
                const results = []

                const parameters = new URLSearchParams()

                EXPECTED_WORKFLOW.forEach(status => parameters.append('expectedWorkflow', status))

                for (const projectId of selectedProjectIds) {

                    const cacheKey = `${projectId}_${parameters.toString()}`

                    if (analysisCache.current.has(cacheKey)) {
                        results.push(analysisCache.current.get(cacheKey))
                        continue
                    }

                    const url = `/api/analytics/${projectId}/conformance?${parameters.toString()}`

                    const response = await fetch(url, { signal: controller.signal })

                    if (!response.ok)
                        throw new Error(`Workflow analysis failed for project ${projectId}: HTTP ${response.status}`)

                    const data = await response.json()
                    const project = projects.find(p => p.id === projectId)

                    const analysis = { ...data, projectName: project?.name ?? String(projectId) }

                    analysisCache.current.set(cacheKey, analysis)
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

    return (
        <section>
            <h3>Workflow Deviations – Project Comparison</h3>

            <div className="expected-workflow">
                <strong>Expected workflow: </strong>
                {EXPECTED_WORKFLOW.join(' → ')}
            </div>

            {loading && <p>Calculating workflow analysis...</p>}
            {error && <p>{error}</p>}

            {analyses.length > 0 && (
                <WorkflowDeviationsChart analyses={analyses} />
            )}
        </section>
    )
}