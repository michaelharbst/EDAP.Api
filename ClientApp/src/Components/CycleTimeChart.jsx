import {
    ScatterChart,
    Scatter,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ReferenceLine,
    ResponsiveContainer
} from 'recharts'

export default function CycleTimeChart({ analysis }) {
    if (!analysis || analysis.points.length === 0)
        return < p > No data available for this measurement.</ p >

    const points = analysis.points.map(point => ({
        ...point,
        timestamp: new Date(point.completedAt).getTime()
    }))

    const formatDate = timestamp =>
        new Date(timestamp).toLocaleDateString('en-GB')

    const unit = analysis.workingDaysOnly ? 'working days' : 'calendar days'

    return (
        < ResponsiveContainer width = "100%" height ={ 450}>
            < ScatterChart margin ={ { top: 20, right: 80, bottom: 30, left: 30 } }>
                < CartesianGrid strokeDasharray = "3 3" />

                < XAxis
                    type = "number"
                    dataKey = "timestamp"
                    domain ={ ['dataMin', 'dataMax']}
    tickFormatter ={ formatDate}
    name = "Completion date"
/>


< YAxis
                    type = "number"
                    dataKey = "duration"
                    domain ={ [0, 'auto']}
    name = "Duration"
                    label ={
        {
        value: unit,
                        angle: -90,
                        position: 'insideLeft'
                    }
    }
                />

                < Tooltip content ={< CycleTimeTooltip unit ={ unit} />} />

                < Scatter
                    name = "Work items"
                    data ={ points}
    fill = "#2563eb"
                    fillOpacity ={ 0.55}
    isAnimationActive ={ false}
                />

                < ReferenceLine
                    y ={ analysis.p50}
    stroke = "#16a34a"
                    strokeDasharray = "5 5"
                    label ={ { value: 'Median', position: 'right' } }
                />

                < ReferenceLine
                    y ={ analysis.p85}
    stroke = "#d97706"
                    strokeDasharray = "5 5"
                    label ={ { value: '85% of work items Done', position: 'right' } }
                />
            </ ScatterChart >
        </ ResponsiveContainer >
    )
}

function CycleTimeTooltip({ active, payload, unit }) {
    if (!active || !payload?.length)
        return null

    const point = payload[0].payload

    return (
        < div className = "chart-tooltip" >
            < strong >{ point.key}</ strong >
            < p > Completed: { new Date(point.completedAt).toLocaleDateString('en-GB')}</ p >
            < p > Duration: { point.duration.toFixed(2)}
    { unit}</ p >
        </ div >
    )
}