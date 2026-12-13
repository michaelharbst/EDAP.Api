import { useEffect, useState } from 'react'
import CycleTimePage from './Pages/CycleTimePage'
import ProcessAnalysisPage from './Pages/ProcessAnalysisPage'
import AdministrationPage from './Pages/AdministrationPage'
import LoginPage from './Pages/LoginPage'
import { apiFetch, setAccessToken } from './Services/api'
import './App.css'

function App() {
    const [user, setUser] = useState(null)
    const [projects, setProjects] = useState([])
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(true)
    const [activePage, setActivePage] = useState('cycle-time')

    const isAdmin = user?.roles.includes('Admin') ?? false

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
                        <CycleTimePage projects={projects} />
                    )}

                    {!loading && !error && activePage === 'process-analysis' && (
                        <ProcessAnalysisPage projects={projects} />
                    )}

                    {activePage === 'administration' && isAdmin && (
                        <AdministrationPage projects={projects} onDataImported={() => loadProjects()} />
                    )}
                </>
            )}
        </main>
    )
}

export default App