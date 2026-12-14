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

const ROW_HEIGHT = 65
const HEADER_HEIGHT = 45
const X_AXIS_HEIGHT = 30
const LEGEND_HEIGHT = 30
const BOTTOM_MARGIN = 5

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

function WorkflowEndLabel({ x, y, width, height }) {
    const endX = x + width

    return (
        <g>
            <line x1={endX} x2={endX}
                y1={y - 4} y2={y + height + 4}
                stroke="#16a34a" strokeWidth={4} />

            <text x={endX + 8} y={y + height / 2}
                dominantBaseline="middle"
                fill="#16a34a" fontSize={16} fontWeight={600}>
                Done
            </text>
        </g>
    )
}

export default function WorkflowDurationChart({
    analyses, statistic = 'p50', completionFilter = 'completed'
}) {

    const availableStatuses = [...new Set(
        analyses.flatMap(analysis => Object.keys(analysis.statistics))
    )].filter(status => status !== 'Done')

    const statuses = [
        ...STATUS_ORDER.filter(status => availableStatuses.includes(status)),
        ...availableStatuses.filter(status => !STATUS_ORDER.includes(status))
    ]

    const validAnalyses = analyses.filter(analysis => analysis.workitemCount > 0)

    if (statuses.length === 0 || validAnalyses.length === 0)
        return <p>No data available for the selected projects and filters.</p>

    const chartData = validAnalyses.map(analysis => {
        const row = { projectName: analysis.projectName }

        statuses.forEach(status => {
            row[status] = analysis.statistics[status]?.[statistic] ?? null
        })

        row.combinedDuration = statuses.reduce((sum, status) => sum + (row[status] ?? 0), 0)
        row.actualDuration = analysis.totalDuration?.[statistic] ?? null

        return row
    })

    const showDone = completionFilter === 'completed'

    return (
        <div className="workflow-duration-layout">

            <ResponsiveContainer width="100%"
                height={chartData.length * ROW_HEIGHT + HEADER_HEIGHT + X_AXIS_HEIGHT + LEGEND_HEIGHT + BOTTOM_MARGIN}>

                <BarChart data={chartData} layout="vertical"
                    margin={{ top: HEADER_HEIGHT, right: 80, bottom: BOTTOM_MARGIN, left: 20 }}>

                    <CartesianGrid strokeDasharray="3 3" />

                    <XAxis type="number" domain={[0, 'auto']} height={X_AXIS_HEIGHT} tickFormatter={formatDuration} />

                    <YAxis type="category" dataKey="projectName" width={160} interval={0} />

                    <Tooltip formatter={formatDuration} />

                    <Legend height={LEGEND_HEIGHT} itemSorter={item => statuses.indexOf(item.dataKey)} />

                    {statuses.map(status => (
                        <Bar key={status} dataKey={status} stackId="workflow"
                            fill={STATUS_COLORS[status] ?? '#9333ea'}
                            barSize={50} isAnimationActive={false}>

                            <LabelList dataKey={status}
                                position="center"
                                fill="#ffffff"
                                fontSize={20}
                                formatter={value => value > 0 ? value.toFixed(1) : ''} />

                            {showDone && (
                                <LabelList dataKey={status}
                                    content={props => {
                                        const row = chartData[props.index]

                                        const lastStatus = statuses.findLast(
                                            name => row?.[name] > 0
                                        )

                                        return status === lastStatus
                                            ? <WorkflowEndLabel {...props} />
                                            : null
                                    }} />
                            )}

                        </Bar>
                    ))}

                </BarChart>
            </ResponsiveContainer>

            <div className="workflow-duration-statistics">

                <div className="workflow-statistics-header">
                    <span>Sum of status medians</span>
                    <span>Actual median</span>
                </div>

                {chartData.map(row => (
                    <div key={row.projectName} className="workflow-statistics-row">
                        <span>{formatDuration(row.combinedDuration)}</span>
                        <strong>{formatDuration(row.actualDuration)}</strong>
                    </div>
                ))}

            </div>

        </div>
    )
}