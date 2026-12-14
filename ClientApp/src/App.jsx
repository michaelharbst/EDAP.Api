import { useEffect, useState } from 'react'
import CycleTimePage from './Pages/CycleTimePage'
import ProcessAnalysisPage from './Pages/ProcessAnalysisPage'
import AdministrationPage from './Pages/AdministrationPage'
import LoginPage from './Pages/LoginPage'
import { apiFetch, setAccessToken } from './Services/api'
import './App.css'

const DEFAULT_CYCLE_TIME_SETTINGS = {
    selectedProjectId: '',
    measurement: 'cycle',
    workingDaysOnly: false
}

const DEFAULT_PROCESS_ANALYSIS_SETTINGS = {
    selectedProjectIds: [],
    workingDaysOnly: false,
    reopenedOnly: false,
    statistic: 'p50',
    completionFilter: 'completed'
}

const DEFAULT_ADMINISTRATION_SETTINGS = {
    selectedProjectId: '',
    projectKey: ''
}
function App() {
    const [user, setUser] = useState(null)
    const [projects, setProjects] = useState([])
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(true)
    const [activePage, setActivePage] = useState('cycle-time')

    const isAdmin = user?.roles.includes('Admin') ?? false

    const [cycleTimeSettings, setCycleTimeSettings] = useState(DEFAULT_CYCLE_TIME_SETTINGS)
    const [processAnalysisSettings, setProcessAnalysisSettings] = useState(DEFAULT_PROCESS_ANALYSIS_SETTINGS)
    const [administrationSettings, setAdministrationSettings] = useState(DEFAULT_ADMINISTRATION_SETTINGS)

    async function loadProjects(signal) {
        setLoading(true)
        setError('')

        try {
            const response = await apiFetch('/api/projects', { signal })

            if (!response.ok)
                throw new Error(`Failed to load projects: HTTP ${response.status}`)

            const data = await response.json()

            if (!signal?.aborted)
                setProjects(data)
        } catch (error) {
            if (error.name !== 'AbortError' && !signal?.aborted)
                setError(error.message)
        } finally {
            if (!signal?.aborted)
                setLoading(false)
        }
    }

    async function handleLogin(user) {
        setUser(user)
        await loadProjects()
    }

    function logout() {
        setAccessToken(null)
        setUser(null)
        setProjects([])
        setError('')
        setLoading(true)
        setActivePage('cycle-time')
        setCycleTimeSettings(DEFAULT_CYCLE_TIME_SETTINGS)
        setProcessAnalysisSettings(DEFAULT_PROCESS_ANALYSIS_SETTINGS)
        setAdministrationSettings(DEFAULT_ADMINISTRATION_SETTINGS)
    }

    useEffect(() => {
        window.addEventListener('session-expired', logout)

        return () => window.removeEventListener('session-expired', logout)
    }, [])

    return (
        <main>
            <h1>EDAP</h1>
            <h2>Engineering Data Integration & Analytics Platform</h2>

            {!user ? (
                <LoginPage onLogin={handleLogin} />
            ) : (
                <>
                    <div className="user-session">
                        <span>{user.email} ({user.roles.join(', ')})</span>
                        <button onClick={logout}>Logout</button>
                    </div>

                    <nav className="main-navigation">
                        <button className={activePage === 'cycle-time' ? 'active' : ''}
                            onClick={() => setActivePage('cycle-time')}>
                            Cycle Time
                        </button>

                        <button className={activePage === 'process-analysis' ? 'active' : ''}
                            onClick={() => setActivePage('process-analysis')}>
                            Process Analysis
                        </button>

                        {isAdmin && (
                            <button className={activePage === 'administration' ? 'active' : ''}
                                onClick={() => setActivePage('administration')}>
                                Administration
                            </button>
                        )}
                    </nav>

                    {loading && <p>Loading projects...</p>}
                    {error && <p className="error-message">{error}</p>}

                    {!loading && !error && activePage === 'cycle-time' && (
                        <CycleTimePage projects={projects}
                            settings={cycleTimeSettings}
                            setSettings={setCycleTimeSettings} />
                    )}

                    {!loading && !error && activePage === 'process-analysis' && (
                        <ProcessAnalysisPage projects={projects}
                            settings={processAnalysisSettings}
                            setSettings={setProcessAnalysisSettings} />
                    )}

                    {activePage === 'administration' && isAdmin && (
                        <AdministrationPage projects={projects}
                            settings={administrationSettings}
                            setSettings={setAdministrationSettings}
                            onDataImported={() => loadProjects()} />
                    )}
                </>
            )}
        </main>
    )
}

export default App