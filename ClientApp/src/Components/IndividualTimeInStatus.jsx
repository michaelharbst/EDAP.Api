const STATUS_COLORS = {
    'Backlog': '#64748b',
    'To Do': '#94a3b8',
    'In Progress': '#2563eb',
    'In Review': '#d97706',
    'Done': '#16a34a'
}

export default function IndividualTimeInStatus({ analysis, workingDaysOnly }) {

    const statuses = Object.entries(analysis.totals)
    const total = statuses.reduce((sum, [, duration]) => sum + duration, 0)
    const unit = workingDaysOnly ? 'working days' : 'calendar days'

    return (
        <div className="individual-analysis">
            <h3>{analysis.key}</h3>
            <p className="workitem-summary">{analysis.summary}</p>
            <h4>Time in Status</h4>

            {total > 0 && (
                <div className="individual-status-bar">
                    {statuses.filter(([, duration]) => duration > 0).map(([status, duration]) => (
                        <div key={status}
                            style={{
                                width: `${duration / total * 100}%`,
                                backgroundColor: STATUS_COLORS[status] ?? '#9333ea'
                            }}
                            title={`${status}: ${duration.toFixed(2)} ${unit}`}>

                            {duration / total > 0.1 && duration.toFixed(1)}
                        </div>
                    ))}
                </div>
            )}

            {statuses.map(([status, duration]) => (
                <div key={status} className="individual-status-row">
                    <span className="status-color"
                        style={{ backgroundColor: STATUS_COLORS[status] ?? '#9333ea' }} />

                    <span>{status}</span>
                    <strong>{duration.toFixed(2)} d</strong>
                </div>
            ))}

            <hr />

            <p><strong>Total time in status: </strong>{total.toFixed(2)} {unit}</p>
            <p><strong>Reopened: </strong>{analysis.reopened ? 'Yes' : 'No'}</p>
        </div>
    )
}