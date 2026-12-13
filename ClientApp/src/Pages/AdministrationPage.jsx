import { useState } from 'react'
import { apiFetch, clearAnalysisCache } from '../Services/api'

const ALLOWED_STATUSES = ['Backlog', 'To Do', 'In Progress', 'In Review', 'Done']

export default function AdministrationPage({ projects, onDataImported }) {
    const [selectedProjectId, setSelectedProjectId] = useState('')
    const [statuses, setStatuses] = useState([])
    const [workflowLoading, setWorkflowLoading] = useState(false)
    const [workflowMessage, setWorkflowMessage] = useState('')
    const [workflowError, setWorkflowError] = useState('')

    const [projectKey, setProjectKey] = useState('')
    const [importLoading, setImportLoading] = useState(false)
    const [importResult, setImportResult] = useState(null)
    const [importError, setImportError] = useState('')
    const [importHistory, setImportHistory] = useState([])

    async function loadWorkflow(projectId) {
        setSelectedProjectId(projectId)
        setStatuses([])
        setWorkflowMessage('')
        setWorkflowError('')

        if (!projectId)
            return

        setWorkflowLoading(true)

        try {
            const response = await apiFetch(`/api/projects/${projectId}/workflow`)

            if (!response.ok)
                throw new Error(`Failed to load workflow: HTTP ${response.status}`)

            const data = await response.json()
            setStatuses(data.statuses)
        } catch (error) {
            setWorkflowError(error.message)
        } finally {
            setWorkflowLoading(false)
        }
    }

    function toggleStatus(status) {
        const updated = statuses.includes(status)
            ? statuses.filter(s => s !== status)
            : [...statuses, status]

        setStatuses(ALLOWED_STATUSES.filter(s => updated.includes(s)))
        setWorkflowMessage('')
        setWorkflowError('')
    }

    async function saveWorkflow() {
        setWorkflowLoading(true)
        setWorkflowMessage('')
        setWorkflowError('')

        try {
            const response = await apiFetch(`/api/projects/${selectedProjectId}/workflow`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(statuses)
            })

            if (!response.ok)
                throw new Error(`Failed to save workflow: HTTP ${response.status}`)

            setWorkflowMessage('Standard process saved successfully.')
            clearAnalysisCache()
        } catch (error) {
            setWorkflowError(error.message)
        } finally {
            setWorkflowLoading(false)
        }
    }

    async function resetWorkflow() {
        setWorkflowLoading(true)
        setWorkflowMessage('')
        setWorkflowError('')

        try {
            const response = await apiFetch(`/api/projects/${selectedProjectId}/workflow`, {
                method: 'DELETE'
            })

            if (!response.ok)
                throw new Error(`Failed to reset workflow: HTTP ${response.status}`)
            clearAnalysisCache()
            await loadWorkflow(selectedProjectId)

        } catch (error) {
            setWorkflowError(error.message)
        } finally {
            setWorkflowLoading(false)
        }
    }

    async function loadImportHistory() {
        try {
            const response = await apiFetch('/api/import/history')

            if (!response.ok)
                throw new Error(`Failed to load import history: HTTP ${response.status}`)

            setImportHistory(await response.json())
        } catch (error) {
            setImportError(error.message)
        }
    }

    async function importProject() {
        setImportLoading(true)
        setImportResult(null)
        setImportError('')

        try {
            const key = projectKey.trim().toUpperCase()
            const response = await apiFetch(`/api/import/${encodeURIComponent(key)}`, {
                method: 'POST'
            })

            const contentType = response.headers.get('Content-Type') ?? ''

            if (!contentType.includes('application/json'))
                throw new Error(await response.text() || `Import failed: HTTP ${response.status}`)

            const result = await response.json()
            setImportResult(result)

            if (!response.ok)
                throw new Error(result.message || `Import failed: HTTP ${response.status}`)

            clearAnalysisCache()
            await onDataImported()
            
        } catch (error) {
            setImportError(error.message)
        } finally {
            await loadImportHistory()
            setImportLoading(false)
        }
    }

    return (
        <section>
            <h2>Administration</h2>

            <div className="administration-grid">
                <section>
                    <h3>Project Configuration</h3>

                    <label htmlFor="workflow-project">Select project: </label>

                    <select id="workflow-project" value={selectedProjectId} disabled={workflowLoading}
                        onChange={e => loadWorkflow(e.target.value)}>

                        <option value="">-- Select project --</option>

                        {projects.map(project => (
                            <option key={project.id} value={project.id}>{project.name}</option>
                        ))}
                    </select>

                    {selectedProjectId && statuses.length > 0 && (
                        <>
                            <h4>Standard process</h4>

                            <div className="workflow-status-options">
                                {ALLOWED_STATUSES.map(status => (
                                    <label key={status}>
                                        <input type="checkbox" checked={statuses.includes(status)}
                                            disabled={status === 'Done' || workflowLoading}
                                            onChange={() => toggleStatus(status)} />
                                        {status}
                                    </label>
                                ))}
                            </div>

                            <div className="expected-workflow">
                                {statuses.join(' → ')}
                            </div>

                            <div className="administration-actions">
                                <button onClick={saveWorkflow} disabled={workflowLoading || statuses.length < 2}>
                                    Save configuration
                                </button>

                                <button onClick={resetWorkflow} disabled={workflowLoading}>
                                    Reset to default
                                </button>
                            </div>
                        </>
                    )}

                    {workflowLoading && <p>Loading configuration...</p>}
                    {workflowMessage && <p className="success-message">{workflowMessage}</p>}
                    {workflowError && <p className="error-message">{workflowError}</p>}
                </section>

                <section>
                    <h3>Data Import</h3>

                    <p>Data source: Jira Cloud</p>

                    <label htmlFor="import-project-key">Jira project key: </label>

                    <input id="import-project-key" value={projectKey} disabled={importLoading}
                        placeholder="e.g. SCRUM" onChange={e => setProjectKey(e.target.value.toUpperCase())} />

                    <div className="administration-actions">
                        <button onClick={importProject} disabled={importLoading || !projectKey.trim()}>
                            {importLoading ? 'Importing...' : 'Import Jira data'}
                        </button>

                        <button onClick={loadImportHistory} disabled={importLoading}>
                            Load import history
                        </button>
                    </div>

                    {importLoading && <p>Import in progress. Please wait...</p>}
                    {importError && <p className="error-message">{importError}</p>}

                    {importResult?.status === 'Completed' && (
                        <p className="success-message">{importResult.message}</p>
                    )}

                    {importHistory.length > 0 && (
                        <>
                            <h4>Import history</h4>

                            <table className="import-history">
                                <thead>
                                    <tr>
                                        <th>Project</th>
                                        <th>Started</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {importHistory.map(item => (
                                        <tr key={item.id}>
                                            <td>{item.jiraProjectKey}</td>
                                            <td>{new Date(item.importedStart).toLocaleString('en-GB')}</td>
                                            <td className={item.status === 'Failed' ? 'error-message' : ''}>
                                                {item.status}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </>
                    )}
                </section>
            </div>
        </section>
    )
}