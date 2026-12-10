export default function ProjectSelector({ projects, selectedProjectIds, onChange, maxProjects = 5 }) {

    function toggleProject(projectId) {
        if (selectedProjectIds.includes(projectId)) {
            onChange(selectedProjectIds.filter(id => id !== projectId))
        } else if (selectedProjectIds.length < maxProjects) {
            onChange([...selectedProjectIds, projectId])
        }
    }

    return (
        <div className="project-selector">
            <h3>Select projects ({selectedProjectIds.length}/{maxProjects})</h3>

            {projects.map(project => (
                <label key={project.id} className="project-option">
                    <input type="checkbox"
                        checked={selectedProjectIds.includes(project.id)}
                        disabled={!selectedProjectIds.includes(project.id) && selectedProjectIds.length >= maxProjects}
                        onChange={() => toggleProject(project.id)} />

                    {project.name} ({project.workItemCount} work items)
                    {project.isSynthetic && ' – Synthetic'}
                </label>
            ))}
        </div>
    )
}