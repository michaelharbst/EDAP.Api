import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid,
    Tooltip, Legend, ResponsiveContainer, LabelList
} from 'recharts'

const STATUS_COLORS = {
    'Backlog': '#64748b',
    'To Do': '#94a3b8',
    'In Progress': '#2563eb',
    'In Review': '#d97706',
    'Done': '#16a34a'
}

const STATUS_ORDER = ['Backlog', 'To Do', 'In Progress', 'In Review']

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

export default function WorkflowDurationChart({ analyses, statistic = 'p50' }) {

    const availableStatuses = [...new Set(
        analyses.flatMap(analysis => Object.keys(analysis.statistics))
    )].filter(status => status !== 'Done')

    const statuses = [
        ...STATUS_ORDER.filter(status => availableStatuses.includes(status)),
        ...availableStatuses.filter(status => !STATUS_ORDER.includes(status))
    ]

    if (statuses.length === 0)
        return <p>No data available for the selected projects and filters.</p>

    const chartData = analyses.map(analysis => {
        const row = { projectName: analysis.projectName }

        statuses.forEach(status => {
            row[status] = analysis.statistics[status]?.[statistic] ?? null
        })

        return row
    })

    return (
        <ResponsiveContainer width="100%" height={analyses.length * 65 + 70}>
            <BarChart data={chartData} layout="vertical"
                margin={{ top: 5, right: 30, bottom: 5, left: 20 }}>

                <CartesianGrid strokeDasharray="3 3" />

                <XAxis type="number" domain={[0, 'auto']} tickFormatter={formatDuration} />

                <YAxis type="category" dataKey="projectName" width={160} interval={0} />

                <Tooltip formatter={formatDuration} />

                <Legend />

                {statuses.map(status => (
                    <Bar key={status} dataKey={status} stackId="workflow"
                        fill={STATUS_COLORS[status] ?? '#9333ea'}
                        barSize={50} isAnimationActive={false}>

                        <LabelList dataKey={status}
                            position="center"
                            fill="#ffffff"
                            fontSize={20}
                            formatter={value => value > 0 ? value.toFixed(1) : ''} />

                    </Bar>
                ))}

            </BarChart>
        </ResponsiveContainer>
    )
}