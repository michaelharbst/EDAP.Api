import { useEffect, useState } from 'react'
import CycleTimePage from './Pages/CycleTimePage'
import ProcessAnalysisPage from './Pages/ProcessAnalysisPage'
import AdministrationPage from './Pages/AdministrationPage'
import './App.css'

function App() {
    const [projects, setProjects] = useState([])
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(true)
    const [activePage, setActivePage] = useState('cycle-time')

    useEffect(() => {
        fetch('/api/projects')
            .then(response => {
                if (!response.ok)
                    throw new Error('Failed to load projects')

                return response.json()
            })
            .then(data => setProjects(data))
            .catch(error => setError(error.message))
            .finally(() => setLoading(false))
    }, [])

    return (
        <main>
            <h1>EDAP</h1>
            <h2>Engineering Data Integration & Analytics Platform</h2>

            <nav className="main-navigation">
                <button
                    className={activePage === 'cycle-time' ? 'active' : ''}
                    onClick={() => setActivePage('cycle-time')}>
                    Cycle Time
                </button>

                <button
                    className={activePage === 'process-analysis' ? 'active' : ''}
                    onClick={() => setActivePage('process-analysis')}>
                    Process Analysis
                </button>

                <button
                    className={activePage === 'administration' ? 'active' : ''}
                    onClick={() => setActivePage('administration')}>
                    Administration
                </button>
            </nav>
            {!loading && !error && activePage === 'cycle-time' && (
                <CycleTimePage projects={projects} />
            )}

            {!loading && !error && activePage === 'process-analysis' && (
                <ProcessAnalysisPage projects={projects} />
            )}

            {!loading && !error && activePage === 'administration' && (
                <AdministrationPage projects={projects} />
            )}
        </main>
    )
}

export default App