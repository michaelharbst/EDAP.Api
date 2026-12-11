import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid,
    Tooltip, Legend, ResponsiveContainer
} from 'recharts'

const STATUS_ORDER = ['Backlog', 'To Do', 'In Progress', 'In Review']
const PROJECT_COLORS = ['#2563eb', '#d97706', '#9333ea', '#0d9488', '#db2777']

function formatDuration(days) {
    if (days === null || days === undefined)
        return 'N/A'

    if (days === 0)
        return '0 min'

    if (days < 1 / 24)
        return `${(days * 1440).toFixed(1)} min`

    if (days < 1)
        return `${(days * 24).toFixed(1)} h`

    return `${days.toFixed(2)} d`
}

export default function AggregatedTimeInStatusChart({ analyses, statistic = 'p50' }) {

    const availableStatuses = [...new Set(
        analyses.flatMap(analysis => Object.keys(analysis.statistics))
    )].filter(status => status !== 'Done')

    const statuses = [
        ...STATUS_ORDER.filter(status => availableStatuses.includes(status)),
        ...availableStatuses.filter(status => !STATUS_ORDER.includes(status))
    ]

    if (statuses.length === 0)
        return <p>No data available for the selected projects and filters.</p>

    const chartData = statuses.map(status => {
        const row = { status }

        analyses.forEach(analysis => {
            row[`project_${analysis.projectId}`] = analysis.statistics[status]?.[statistic] ?? null
        })

        return row
    })

    return (
        <ResponsiveContainer width="100%" height={400}>
            <BarChart data={chartData} margin={{ top: 20, right: 30, bottom: 20, left: 30 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="status" />
                <YAxis domain={[0, 'auto']} tickFormatter={formatDuration} />
                <Tooltip formatter={formatDuration} />
                <Legend />

                {analyses.map((analysis, index) => (
                    <Bar key={analysis.projectId} dataKey={`project_${analysis.projectId}`}
                        name={analysis.projectName} fill={PROJECT_COLORS[index]}
                        isAnimationActive={false} />
                ))}
            </BarChart>
        </ResponsiveContainer>
    )
}