export default function AdministrationPage({ projects }) {
    return (
        <section>
            <h2>Administration</h2>

            <div className="administration-grid">
                <section>
                    <h3>Project Configuration</h3>
                    <p>Available projects: {projects.length}</p>
                </section>

                <section>
                    <h3>Data Import</h3>
                </section>

                <section>
                    <h3>User Management</h3>
                </section>
            </div>
        </section>
    )
}