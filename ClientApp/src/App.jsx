import { useEffect, useState } from 'react'
import './App.css'

function App() {
    const [projects, setProjects] = useState([])
    const [selectedProjectId, setSelectedProjectId] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(true)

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

    const selectedProject = projects.find(
        p => p.id === Number(selectedProjectId)
    )

    return (
        <main>
            <h1>EDAP</h1>
            <h2>Engineering Data Integration & Analytics Platform</h2>

            {loading && <p>Loading projects...</p>}
            {error && <p>{error}</p>}

            <label htmlFor="project">Select project: </label>

            <select
                id="project"
                value={selectedProjectId}
                onChange={e => setSelectedProjectId(e.target.value)}
            >
                <option value="">-- Select project --</option>

                {projects.map(project => (
                    <option key={project.id} value={project.id}>
                        {project.name}
                    </option>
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
        </main>
    )
}

export default App