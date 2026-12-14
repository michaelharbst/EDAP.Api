import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid,
    Tooltip, Legend, ResponsiveContainer, LabelList
} from 'recharts'

export default function WorkflowDeviationsChart({ analyses }) {

    const chartData = analyses
        .filter(analysis => analysis.workitemCount > 0)
        .map(analysis => ({
            projectName: analysis.projectName,
            compliant: analysis.compliantCount / analysis.workitemCount * 100,
            incomplete: analysis.incompleteCount / analysis.workitemCount * 100,
            deviation: analysis.deviationCount / analysis.workitemCount * 100
        }))

    if (chartData.length === 0)
        return <p>No data available for the selected projects.</p>

    const formatPercentage = value => `${value.toFixed(1)}%`
    const formatLabel = value => value >= 5 ? `${value.toFixed(1)}%` : ''

    return (
        <ResponsiveContainer width="100%" height={Math.max(250, chartData.length * 85 + 120)}>
            <BarChart data={chartData} layout="vertical"
                margin={{ top: 20, right: 30, bottom: 20, left: 20 }}>

                <CartesianGrid strokeDasharray="3 3" />

                <XAxis type="number" domain={[0, 100]} tickFormatter={value => `${value}%`} />

                <YAxis type="category" dataKey="projectName" width={220} interval={0} tick={{ fontSize: 18}} />

                <Tooltip formatter={formatPercentage} />

                <Legend layout="vertical" align="center" verticalAlign="bottom" />

                <Bar dataKey="compliant" name="Closed work items following the standard process" stackId="workflow"
                    fill="#16a34a" barSize={40} isAnimationActive={false}>
                    <LabelList dataKey="compliant" position="center"
                        fill="#ffffff" fontSize={18} fontWeight={500} formatter={formatLabel} />
                </Bar>

                <Bar dataKey="incomplete" name="Open work items following the standard process" stackId="workflow"
                    fill="#94a3b8" barSize={40} isAnimationActive={false}>
                    <LabelList dataKey="incomplete" position="center"
                        fill="#ffffff" fontSize={18} fontWeight={500} formatter={formatLabel} />
                </Bar>

                <Bar dataKey="deviation" name="Work items following a non-standard process" stackId="workflow"
                    fill="#dc2626" barSize={40} isAnimationActive={false}>
                    <LabelList dataKey="deviation" position="center"
                        fill="#ffffff" fontSize={18} fontWeight={500} formatter={formatLabel} />
                </Bar>

            </BarChart>
        </ResponsiveContainer>
    )
}