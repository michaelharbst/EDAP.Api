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
import { useState, useRef } from 'react'
import IndividualTimeInStatus from './IndividualTimeInStatus.jsx'

export default function CycleTimeChart({ analysis }) {
    const [individualAnalysis, setIndividualAnalysis] = useState(null)
    const [individualLoading, setIndividualLoading] = useState(false)
    const [individualError, setIndividualError] = useState('')

    const individualCache = useRef(new Map())
    const requestId = useRef(0)

    async function selectWorkItem(point) {
        const currentRequest = ++requestId.current
        const cacheKey = `${analysis.projectId}_${point.key}_${analysis.workingDaysOnly}`

        setIndividualError('')
        setIndividualAnalysis(null)
        setIndividualLoading(true)

        try {
            let data = individualCache.current.get(cacheKey)

            if (!data) {
                const url = `/api/analytics/${analysis.projectId}/timeinstatus/${encodeURIComponent(point.key)}`
                    + `?workingDaysOnly=${analysis.workingDaysOnly}`

                const response = await fetch(url)

                if (!response.ok)
                    throw new Error(`Individual analysis failed: HTTP ${response.status}`)

                data = await response.json()
                individualCache.current.set(cacheKey, data)
            }

            if (currentRequest === requestId.current)
                setIndividualAnalysis({
                    ...data, projectId: analysis.projectId,
                    workingDaysOnly: analysis.workingDaysOnly
                })

        } catch (error) {
            if (currentRequest === requestId.current)
                setIndividualError(error.message)
        } finally {
            if (currentRequest === requestId.current)
                setIndividualLoading(false)
        }
    }


    if (!analysis || analysis.points.length === 0)
        return < p > No data available for this measurement.</ p >

    const points = analysis.points.map(point => ({
        ...point,
        timestamp: new Date(point.completedAt).getTime()
    }))

    const formatDate = timestamp =>
        new Date(timestamp).toLocaleDateString('en-GB')

    const unit = analysis.workingDaysOnly ? 'working days' : 'calendar days'

    const showIndividualAnalysis = individualAnalysis &&
        individualAnalysis.projectId === analysis.projectId &&
        individualAnalysis.workingDaysOnly === analysis.workingDaysOnly

    return (
        <div className="cycle-time-layout">
            <div className="cycle-time-plot">
                < ResponsiveContainer width="100%" height={450}>
                    < ScatterChart margin={{ top: 20, right: 80, bottom: 30, left: 30 }}>
                        < CartesianGrid strokeDasharray="3 3" />

                        < XAxis
                            type="number"
                            dataKey="timestamp"
                            domain={['dataMin', 'dataMax']}
                            tickFormatter={formatDate}
                            name="Completion date"
                        />


                        < YAxis
                            type="number"
                            dataKey="duration"
                            domain={[0, 'auto']}
                            name="Duration"
                            label={
                                {
                                    value: unit,
                                    angle: -90,
                                    position: 'insideLeft'
                                }
                            }
                        />

                        < Tooltip content={< CycleTimeTooltip unit={unit} />} />

                        <Scatter
                            name="Work items"
                            data={points}
                            fill="#2563eb"
                            fillOpacity={0.55}
                            isAnimationActive={false}
                            cursor="pointer"
                            onClick={point => selectWorkItem(point.payload ?? point)}
                        />

                        < ReferenceLine
                            y={analysis.p50}
                            stroke="#16a34a"
                            strokeDasharray="5 5"
                            label={{ value: 'Median', position: 'right' }}
                        />

                        < ReferenceLine
                            y={analysis.p85}
                            stroke="#d97706"
                            strokeDasharray="5 5"
                            label={{ value: '85% of work items Done', position: 'right' }}
                        />
                    </ ScatterChart >
                </ ResponsiveContainer >
            </div>
            <div className="cycle-time-details">

                {!individualLoading && !individualError && !showIndividualAnalysis && (
                    <p>Click a work item to view its time in each status.</p>
                )}

                {individualLoading && <p>Loading work item analysis...</p>}
                {individualError && <p>{individualError}</p>}

                {showIndividualAnalysis && (
                    <IndividualTimeInStatus
                        analysis={individualAnalysis}
                        workingDaysOnly={analysis.workingDaysOnly} />
                )}

            </div>
        </div>

    )
}

function CycleTimeTooltip({ active, payload, unit }) {
    if (!active || !payload?.length)
        return null

    const point = payload[0].payload

    return (
        < div className="chart-tooltip" >
            < strong >{point.key}</ strong >
            < p > Completed: {new Date(point.completedAt).toLocaleDateString('en-GB')}</ p >
            < p > Duration: {point.duration.toFixed(2)}
                {unit}</ p >
        </ div >
    )
}

