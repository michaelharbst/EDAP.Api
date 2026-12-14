import { useState, useEffect } from 'react'
import { apiFetch, clearAnalysisCache } from '../Services/api'

const ALLOWED_STATUSES = ['Backlog', 'To Do', 'In Progress', 'In Review', 'Done']

async function fetchWorkflow(projectId, signal) {
    const response = await apiFetch(`/api/projects/${projectId}/workflow`, { signal })
    if (!response.ok)
        throw new Error(`Failed to fetch workflow: HTTP ${response.status}`)

    const data = await response.json()
    return data.statuses
}

export default function AdministrationPage({ projects, settings, setSettings, onDataImported }) {
    const { selectedProjectId, projectKey } = settings

    const [statuses, setStatuses] = useState([])
    const [workflowLoading, setWorkflowLoading] = useState(Boolean(selectedProjectId))
    const [workflowMessage, setWorkflowMessage] = useState('')
    const [workflowError, setWorkflowError] = useState('')

    const [importLoading, setImportLoading] = useState(false)
    const [importResult, setImportResult] = useState(null)
    const [importError, setImportError] = useState('')
    const [importHistory, setImportHistory] = useState([])
    const [historyError, setHistoryError] = useState('')
    const [historyLoading, setHistoryLoading] = useState(true)

    useEffect(() => {
        if (!selectedProjectId)
            return

        const controller = new AbortController()

        fetchWorkflow(selectedProjectId, controller.signal)
            .then(data => {
                if (!controller.signal.aborted)
                    setStatuses(data)
            })
            .catch(error => {
                if (!controller.signal.aborted)
                    setWorkflowError(error.message)
            })
            .finally(() => {
                if (!controller.signal.aborted)
                    setWorkflowLoading(false)
            })

        return () => controller.abort()

    }, [selectedProjectId])

    function setSelectedProjectId(value) {
        setSettings(previous => ({ ...previous, selectedProjectId: value }))
    }

    function setProjectKey(value) {
        setSettings(previous => ({ ...previous, projectKey: value }))
    }

    function loadWorkflow(projectId) {
        setStatuses([])
        setWorkflowMessage('')
        setWorkflowError('')
        setWorkflowLoading(Boolean(projectId))
        setSelectedProjectId(projectId)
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
            clearAnalysisCache(selectedProjectId)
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

            clearAnalysisCache(selectedProjectId)

            const data = await fetchWorkflow(selectedProjectId)
            setStatuses(data)

            setWorkflowMessage('Standard process reset successfully.')

        } catch (error) {
            setWorkflowError(error.message)
        } finally {
            setWorkflowLoading(false)
        }
    }

    async function loadImportHistory(signal) {
        try {
            const response = await apiFetch('/api/import/history', { signal })

            if (!response.ok)
                throw new Error(`Failed to load import history: HTTP ${response.status}`)

            const data = await response.json()

            if (!signal?.aborted) {
                setImportHistory(data)
                setHistoryError('')
            }
        } catch (error) {
            if (!signal?.aborted && error.name !== 'AbortError')
                setHistoryError(error.message)
        } finally {
            if (!signal?.aborted)
                setHistoryLoading(false)
        }
    }

    useEffect(() => {
        const controller = new AbortController()

        loadImportHistory(controller.signal)

        return () => controller.abort()
    }, [])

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
                        placeholder="e.g. SCRUM"
                        onChange={e => setProjectKey(e.target.value.toUpperCase())} />

                    <div className="administration-actions">
                        <button onClick={importProject} disabled={importLoading || !projectKey.trim()}>
                            {importLoading ? 'Importing...' : 'Import Jira data'}
                        </button>
                    </div>

                    {importLoading && <p>Import in progress. Please wait...</p>}
                    {importError && <p className="error-message">{importError}</p>}

                    {importResult?.status === 'Completed' && (
                        <>
                            <p className="success-message">{importResult.message}</p>

                            <div className="import-statistics">
                                <div>Work items in database</div>
                                <strong>{importResult.totalCount ?? '–'}</strong>

                                <div>New work items</div>
                                <strong>{importResult.newCount ?? '–'}</strong>

                                <div>Updated work items</div>
                                <strong>{importResult.updatedCount ?? '–'}</strong>

                                <div>Unchanged work items</div>
                                <strong>{importResult.unchangedCount ?? '–'}</strong>

                                <div>Missing from Jira</div>
                                <strong>{importResult.missingCount ?? '–'}</strong>
                            </div>

                            <p className="chart-note">
                                Missing work items are retained in the database.
                            </p>
                        </>
                    )}

                    <h4>Import history</h4>

                    {historyLoading && <p>Loading import history...</p>}
                    {historyError && <p className="error-message">{historyError}</p>}

                    {!historyLoading && !historyError && importHistory.length === 0 && (
                        <p>No import history available.</p>
                    )}

                    {importHistory.length > 0 && (
                        <div className="import-history-container">
                            <table className="import-history">
                                <thead>
                                    <tr>
                                        <th>Project</th>
                                        <th>Started</th>
                                        <th>Total</th>
                                        <th>New</th>
                                        <th>Updated</th>
                                        <th>Unchanged</th>
                                        <th>Missing</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {importHistory.map(item => (
                                        <tr key={item.id}>
                                            <td>{item.jiraProjectKey}</td>
                                            <td>{new Date(item.importedStart).toLocaleString('en-GB')}</td>
                                            <td>{item.totalCount ?? '–'}</td>
                                            <td>{item.newCount ?? '–'}</td>
                                            <td>{item.updatedCount ?? '–'}</td>
                                            <td>{item.unchangedCount ?? '–'}</td>
                                            <td>{item.missingCount ?? '–'}</td>
                                            <td className={item.status === 'Failed' ? 'error-message' : ''}>
                                                {item.status}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            </div>
        </section>
    )
}