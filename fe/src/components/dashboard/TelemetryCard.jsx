import { useState } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

export function TelemetryCard({ data, telemetryStats, ignitionData, timezone = 'UTC' }) {
    const [tab, setTab] = useState('pc')
    const fallback = { min: 0, max: 0, avg: 0 }
    const cpuA = telemetryStats?.cpu ?? fallback
    const ramA = telemetryStats?.ram ?? fallback
    const diskA = telemetryStats?.disk ?? fallback

    const jvmA = ignitionData?.jvmCards ? {
        min: ignitionData.jvmCards.min_val,
        max: ignitionData.jvmCards.max_val,
        avg: ignitionData.jvmCards.avg_val
    } : { min: 0, max: 0, avg: 0 }

    const jcpuA = ignitionData?.cpuCards ? {
        min: ignitionData.cpuCards.min_val,
        max: ignitionData.cpuCards.max_val,
        avg: ignitionData.cpuCards.avg_val
    } : { min: 0, max: 0, avg: 0 }

    const jvmChartData = ignitionData?.chartData || []

    // Shift a "HH:MM" UTC label to local time. Non-time labels (e.g. "-6g", "Oggi") pass through unchanged.
    const shiftLabel = (lbl) => {
        if (!/^\d{2}:\d{2}$/.test(lbl)) return lbl
        const [h, m] = lbl.split(':').map(Number)
        const offsetMin = -new Date().getTimezoneOffset()
        const totalMin = (h * 60 + m + offsetMin + 1440) % 1440
        const lh = Math.floor(totalMin / 60)
        const lm = totalMin % 60
        return `${String(lh).padStart(2, '0')}:${String(lm).padStart(2, '0')}`
    }

    const applyTz = (arr) =>
        timezone === 'UTC' ? arr : arr.map(pt => ({ ...pt, label: shiftLabel(pt.label) }))

    const pcData = applyTz(data)
    const jvmData = applyTz(jvmChartData)

    const tzLabel = timezone === 'UTC' ? 'UTC' : 'ora locale'

    const StatPill = ({ color, label, a }) => (
        <div className="bg-slate-50 dark:bg-slate-800 rounded-lg p-2 text-xs">
            <div className="flex items-center gap-1.5 mb-1 text-slate-500">
                <span style={{ background: color, width: 7, height: 7, borderRadius: '50%', display: 'inline-block' }} />
                {label}
            </div>
            <div className="flex gap-3 font-mono font-medium text-slate-700 dark:text-slate-200">
                <span>Min <strong>{a.min}%</strong></span>
                <span>Max <strong>{a.max}%</strong></span>
                <span>Ø <strong>{a.avg}%</strong></span>
            </div>
        </div>
    )

    return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between">
                <div className="flex gap-2">
                    {[['pc', 'Statistiche PC'], ['jvm', 'Ignition JVM']].map(([key, label]) => (
                        <button
                            key={key}
                            onClick={() => setTab(key)}
                            className={`text-xs px-3 py-1.5 rounded-lg border transition-all ${tab === key
                                ? 'bg-violet-600 border-violet-600 text-white'
                                : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                        >
                            {label}
                        </button>
                    ))}
                </div>
                <span className="text-[10px] text-slate-400 font-mono">{tzLabel}</span>
            </div>

            {tab === 'pc' && (
                <>
                    <ResponsiveContainer width="100%" height={115}>
                        <LineChart data={pcData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" strokeOpacity={0.5} />
                            <XAxis dataKey="label" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
                            <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} tickFormatter={v => v + '%'} />
                            <Tooltip formatter={(v, n) => [v + '%', n]} />
                            <Line type="monotone" dataKey="cpu" stroke="#7F77DD" strokeWidth={1.5} dot={false} name="CPU" />
                            <Line type="monotone" dataKey="ram" stroke="#185FA5" strokeWidth={1.5} dot={false} name="RAM" />
                            <Line type="monotone" dataKey="disk" stroke="#D4537E" strokeWidth={1.5} dot={false} name="Disco" />
                        </LineChart>
                    </ResponsiveContainer>
                    <div className="grid grid-cols-3 gap-2">
                        <StatPill color="#7F77DD" label="CPU" a={cpuA} />
                        <StatPill color="#185FA5" label="RAM" a={ramA} />
                        <StatPill color="#D4537E" label="Disco" a={diskA} />
                    </div>
                </>
            )}

            {tab === 'jvm' && (
                <>
                    <ResponsiveContainer width="100%" height={115}>
                        <LineChart data={jvmData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" strokeOpacity={0.5} />
                            <XAxis dataKey="label" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
                            <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} tickFormatter={v => v + '%'} />
                            <Tooltip formatter={(v, n) => [v + '%', n]} />
                            <Line type="monotone" dataKey="jvm" stroke="#0F6E56" strokeWidth={1.5} dot={false} name="JVM Mem" />
                            <Line type="monotone" dataKey="jvmCpu" stroke="#BA7517" strokeWidth={1.5} dot={false} name="CPU Proc" />
                        </LineChart>
                    </ResponsiveContainer>
                    <div className="grid grid-cols-2 gap-2">
                        <StatPill color="#0F6E56" label="JVM Memoria" a={jvmA} />
                        <StatPill color="#BA7517" label="CPU Processo" a={jcpuA} />
                    </div>
                </>
            )}
        </div>
    )
}
