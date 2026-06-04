import { useState } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceArea, ResponsiveContainer } from 'recharts'

// ─────────────────────────────────────────────
// Config parametrica dell'interazione di zoom (lato FE).
//  - minWindowMinutes: finestra minima selezionabile = limite di profondità.
//  - maxDepth: cap opzionale sul numero di livelli dello zoom stack (null = nessuno).
// ─────────────────────────────────────────────
const ZOOM_CONFIG = { minWindowMinutes: 4, maxDepth: null }

const fmtHM = (iso) => {
    if (!iso) return ''
    const d = new Date(iso)
    return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`
}
const spanMin = (a, b) => (a && b ? Math.abs(new Date(b) - new Date(a)) / 60000 : 0)

// Grafico telemetria navigabile (drill-down ricorsivo). Il tab attivo (pc/jvm) è
// controllato dal parent così la colonna di card statistiche resta sincronizzata.
// Interazioni: drag = zoom-in · doppio click = un passo indietro · freccia ← = 24h.
export function TelemetryCard({
    data,
    ignitionData,
    tab,
    setTab,
    zoomDepth = 0,
    pushZoom,
    popZoom,
    resetZoom,
    bucketMinutes,
    currentWindow,
}) {
    const pcData = data || []
    const jvmData = ignitionData?.chartData || []
    const chartData = tab === 'pc' ? pcData : jvmData

    const [drag, setDrag] = useState(null)      // { startLabel, startT, curLabel, curT }
    const [cursor, setCursor] = useState('pointer')
    const [showHelp, setShowHelp] = useState(false)

    const canZoom = (ZOOM_CONFIG.maxDepth == null || zoomDepth < ZOOM_CONFIG.maxDepth)
        && (bucketMinutes == null || bucketMinutes > 2)

    // Ricavo il timestamp del punto cercandolo nei dati per label: più robusto
    // di e.activePayload, che non è sempre popolato durante mousedown/move.
    const tFromEvent = (e) => {
        if (!e || e.activeLabel == null) return undefined
        return e.activePayload?.[0]?.payload?.t ?? chartData.find(p => p.label === e.activeLabel)?.t
    }

    const handleMouseDown = (e) => {
        if (!canZoom || !e || e.activeLabel == null) return
        const t = tFromEvent(e)
        setDrag({ startLabel: e.activeLabel, startT: t, curLabel: e.activeLabel, curT: t })
    }

    const handleMouseMove = (e) => {
        if (!drag || !e || e.activeLabel == null) return
        const t = tFromEvent(e)
        setDrag(d => ({ ...d, curLabel: e.activeLabel, curT: t }))
        if (t && drag.startT) setCursor(new Date(t) >= new Date(drag.startT) ? 'e-resize' : 'w-resize')
    }

    const handleMouseUp = () => {
        if (!drag) return
        const { startT, curT } = drag
        setDrag(null)
        setCursor('pointer')
        if (!startT || !curT || startT === curT) return
        const lo = new Date(startT) <= new Date(curT) ? startT : curT
        const hi = new Date(startT) <= new Date(curT) ? curT : startT
        if (spanMin(lo, hi) < ZOOM_CONFIG.minWindowMinutes || !canZoom) return
        pushZoom?.({ start: lo, end: hi })
    }

    const handleDoubleClick = () => {
        if (zoomDepth > 0) popZoom?.()
    }

    // Etichetta del range: live durante il drag, altrimenti finestra attiva / 24h.
    const dragSpan = drag ? spanMin(drag.startT, drag.curT) : 0
    const dragTooSmall = drag && drag.startT !== drag.curT && dragSpan < ZOOM_CONFIG.minWindowMinutes
    let rangeLabel
    if (drag && drag.startT && drag.curT) {
        const lo = new Date(drag.startT) <= new Date(drag.curT) ? drag.startT : drag.curT
        const hi = new Date(drag.startT) <= new Date(drag.curT) ? drag.curT : drag.startT
        rangeLabel = `${fmtHM(lo)} → ${fmtHM(hi)}`
    } else if (currentWindow) {
        rangeLabel = `${fmtHM(currentWindow.start)} → ${fmtHM(currentWindow.end)}`
    } else {
        rangeLabel = '24h'
    }
    const resLabel = bucketMinutes ? `${bucketMinutes} min` : ''

    const lines = tab === 'pc'
        ? [
            ['cpu', '#7F77DD', 'CPU'],
            ['ram', '#185FA5', 'RAM'],
            ['disk', '#D4537E', 'Disco'],
        ]
        : [
            ['jvm', '#0F6E56', 'JVM Mem'],
            ['jvmCpu', '#BA7517', 'CPU Proc'],
        ]

    return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col gap-2 h-full min-h-0">
            <div className="flex items-center justify-between shrink-0 gap-2">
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
                <div className="flex items-center gap-1.5 relative">
                    {zoomDepth > 0 && (
                        <button
                            onClick={resetZoom}
                            title="Torna alla vista 24h"
                            className="text-xs px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                            ←
                        </button>
                    )}
                    <span className={`text-[10px] font-mono ${dragTooSmall ? 'text-red-500' : 'text-slate-400'}`}>
                        {rangeLabel}{dragTooSmall ? ' (troppo stretto)' : resLabel ? ` · ${resLabel}` : ''}
                    </span>
                    <button
                        onClick={() => setShowHelp(v => !v)}
                        title="Come usare il grafico"
                        className="w-4 h-4 flex items-center justify-center rounded-full border border-slate-300 dark:border-slate-600 text-[9px] font-bold text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-600"
                    >
                        ?
                    </button>

                    {showHelp && (
                        <div className="absolute right-0 top-7 z-50 w-64 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl p-3 text-[11px] leading-snug text-slate-600 dark:text-slate-300 normal-case font-sans text-left">
                            <div className="flex items-center justify-between mb-2">
                                <span className="font-semibold text-slate-700 dark:text-slate-100">Come usare il grafico</span>
                                <button onClick={() => setShowHelp(false)} className="text-slate-400 hover:text-slate-600">✕</button>
                            </div>
                            <ul className="space-y-1">
                                <li><b>Clicka e trascina</b> sul grafico per ingrandire un intervallo.</li>
                                <li><b>Doppio click</b> per tornare indietro di un passo.</li>
                                <li>Freccia <b>←</b> per tornare alla vista 24 ore.</li>
                            </ul>
                            <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-700">
                                La <b>risoluzione</b> (1 ora · 10 min · 5 min…) è la <b>media</b> dei dati in quell'intervallo: più ingrandisci, più scende di dettaglio.
                            </div>
                            <div className="mt-1.5 text-slate-400">Orari in UTC.</div>
                        </div>
                    )}
                </div>
            </div>

            <div className="tele-chart select-none flex-1 min-h-0" style={{ cursor }}>
                {/* Cursore ereditato da tutti gli SVG di Recharts + niente outline di focus al drag */}
                <style>{`
                    .tele-chart * { cursor: inherit !important; }
                    .tele-chart, .tele-chart *, .tele-chart *:focus, .tele-chart *:focus-visible { outline: none !important; }
                `}</style>
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                        data={chartData}
                        margin={{ top: 4, right: 8, left: -20, bottom: 0 }}
                        onMouseDown={handleMouseDown}
                        onMouseMove={handleMouseMove}
                        onMouseUp={handleMouseUp}
                        onDoubleClick={handleDoubleClick}
                    >
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" strokeOpacity={0.5} />
                        <XAxis dataKey="label" tick={{ fontSize: 10 }} interval="preserveStartEnd" />
                        <YAxis domain={[0, 100]} tick={{ fontSize: 10 }} tickFormatter={v => v + '%'} />
                        <Tooltip formatter={(v, n) => [v + '%', n]} />
                        {lines.map(([key, color, name]) => (
                            <Line key={key} type="monotone" dataKey={key} stroke={color} strokeWidth={1.5} dot={false} name={name} isAnimationActive={false} />
                        ))}
                        {drag && drag.startLabel != null && drag.curLabel != null && drag.startLabel !== drag.curLabel && (
                            <ReferenceArea
                                x1={drag.startLabel}
                                x2={drag.curLabel}
                                strokeOpacity={0}
                                fill={dragTooSmall ? '#ef4444' : '#7F77DD'}
                                fillOpacity={0.13}
                            />
                        )}
                    </LineChart>
                </ResponsiveContainer>
            </div>
        </div>
    )
}
