import { useState, useEffect } from 'react'
import { useDashboardData } from '../hooks/useDashboardData'
import { ParquetHeatmap } from '../components/dashboard/ParquetHeatmap'
import { TelemetryCard } from '../components/dashboard/TelemetryCard'
import { StatColumn } from '../components/dashboard/StatColumn'

// ─────────────────────────────────────────────
// Il frontend usa i servizi reali del backend.
// Vista fissa: giorno singolo (24h) in orario UTC.
// ─────────────────────────────────────────────

const SelectField = ({ label, value, onChange, disabled, children }) => (
    <div>
        <label className="block text-xs text-slate-400 font-medium mb-1">{label}</label>
        <select
            value={value}
            onChange={e => onChange(e.target.value)}
            disabled={disabled}
            className="w-full border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-violet-500"
        >
            {children}
        </select>
    </div>
)

const todayUTC = () => new Date().toISOString().split('T')[0]

export default function App() {
    const [machineId, setMachineId] = useState('')
    const [selectedDate, setSelectedDate] = useState(todayUTC())
    const [chartTab, setChartTab] = useState('pc')
    const [zoomStack, setZoomStack] = useState([])   // pila di finestre {start, end}; vuota = 24h
    const [timeValue, setTimeValue] = useState('')
    const [darkMode, setDarkMode] = useState(false)
    const [refreshTrigger, setRefreshTrigger] = useState(0)

    const currentWindow = zoomStack.length ? zoomStack[zoomStack.length - 1] : null
    const pushZoom = (win) => setZoomStack(s => [...s, win])
    const popZoom = () => setZoomStack(s => s.slice(0, -1))
    const resetZoom = () => setZoomStack([])

    const isLive = selectedDate === todayUTC()
    const isToday = selectedDate >= todayUTC()
    const setLive = () => setSelectedDate(todayUTC())

    // Sposta il giorno selezionato di ±1 (in UTC, senza derive di fuso orario).
    const shiftDay = (delta) => {
        const d = new Date(selectedDate + 'T00:00:00Z')
        d.setUTCDate(d.getUTCDate() + delta)
        const next = d.toISOString().split('T')[0]
        if (delta > 0 && next > todayUTC()) return
        setSelectedDate(next)
    }

    const mid = machineId ? parseInt(machineId) : null

    // ─── Hook dati / API layer ───
    const {
        allMachines,
        loadingAllMachines,
        apiError,
        telemetry,
        telemetryStats,
        ignitionData,
        bucketMinutes,
    } = useDashboardData(mid, selectedDate, refreshTrigger, currentWindow)

    // Lo zoom si azzera quando cambia il giorno o la macchina (dati diversi).
    useEffect(() => {
        setZoomStack([])
    }, [selectedDate, machineId])

    useEffect(() => {
        const getTime = () => new Date().toLocaleTimeString('it-IT', { timeZone: 'UTC' })
        setTimeValue(getTime())
        const t = setInterval(() => setTimeValue(getTime()), 1000)
        return () => clearInterval(t)
    }, [])

    useEffect(() => {
        const refreshTimer = setInterval(() => {
            setRefreshTrigger(prev => prev + 1)
        }, 60000)
        return () => clearInterval(refreshTimer)
    }, [])

    useEffect(() => {
        if (darkMode) {
            document.documentElement.classList.add('dark')
        } else {
            document.documentElement.classList.remove('dark')
        }
    }, [darkMode])

    return (
        <div className="h-full flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans antialiased">

            {/* NAVBAR */}
            <header className="sticky top-0 z-40 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-5 py-3 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-violet-600 flex items-center justify-center">
                        <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                        </svg>
                    </div>
                    <div>
                        <div className="text-sm font-semibold leading-tight">Pannello Telemetria</div>
                        <div className="text-[11px] text-slate-400">Monitoraggio macchinari industriali</div>
                    </div>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono text-slate-500 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 bg-slate-50 dark:bg-slate-800">
                    <button onClick={() => setDarkMode(!darkMode)} className="text-xs px-2 py-1 rounded bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200">
                        {darkMode ? 'Light' : 'Dark'}
                    </button>
                    <button
                        onClick={setLive}
                        className={`flex items-center gap-1.5 px-2 py-1 rounded transition-colors ${isLive ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 font-semibold' : 'hover:bg-slate-200 dark:hover:bg-slate-700'}`}
                        title="Torna ad oggi (Live)"
                    >
                        <span className={`w-2 h-2 rounded-full ${isLive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                        LIVE
                    </button>
                    <span className="ml-1 tabular-nums">{timeValue}</span>
                    <span className="ml-1 px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wide select-none bg-slate-100 dark:bg-slate-700 border border-slate-300 dark:border-slate-500 text-slate-500 dark:text-slate-300">
                        UTC
                    </span>
                </div>
            </header>

            {/* SELECTION BAR */}
            <div className="sticky top-[57px] z-30 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-5 py-3 shrink-0">
                {/* Errore API */}
                {apiError && (
                    <div className="mb-2 px-3 py-2 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-600 dark:text-red-400">
                        ⚠ {apiError}
                    </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end max-w-[1750px] mx-auto">
                    {/* Dropdown Macchina Unico */}
                    <div className="md:col-span-8">
                        <SelectField label="Macchinario" value={machineId} onChange={setMachineId} disabled={loadingAllMachines}>
                            <option value="">{loadingAllMachines ? 'Caricamento...' : 'Scegli macchina...'}</option>
                            {allMachines.map(m => (
                                <option key={m.id} value={m.id}>
                                    {m.customer_name} - {m.machine_id}
                                </option>
                            ))}
                        </SelectField>
                    </div>

                    {/* Selezione giorno con frecce avanti/indietro */}
                    <div className="md:col-span-4">
                        <label className="block text-xs text-slate-400 font-medium mb-1">Seleziona Giorno (gg/mm/aaaa)</label>
                        <div className="flex gap-1.5">
                            <button
                                onClick={() => shiftDay(-1)}
                                disabled={!mid}
                                title="Giorno precedente"
                                className="px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed text-sm font-mono"
                            >
                                {'<<'}
                            </button>
                            <input
                                type="date"
                                value={selectedDate}
                                max={todayUTC()}
                                onChange={e => e.target.value && setSelectedDate(e.target.value)}
                                disabled={!mid}
                                className="flex-1 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-violet-500"
                            />
                            <button
                                onClick={() => shiftDay(1)}
                                disabled={!mid || isToday}
                                title="Giorno successivo"
                                className="px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed text-sm font-mono"
                            >
                                {'>>'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* MAIN */}
            <main className="flex-1 flex flex-col max-w-[1750px] mx-auto px-5 py-3 gap-3 w-full overflow-hidden">
                {!mid ? (
                    <div className="flex flex-col items-center justify-center py-24 text-center text-slate-400 m-auto">
                        <svg className="w-12 h-12 mb-4 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                        <p className="text-sm">Seleziona una macchina in alto per caricare la dashboard</p>
                    </div>
                ) : (
                    /* HEATMAP + TELEMETRY/STATS SECTION */
                    <div className="grid grid-cols-1 xl:grid-cols-3 gap-3 flex-1 min-h-0 overflow-hidden">
                        {/* Heatmap a sinistra - occupa 2 colonne su schermi xl */}
                        <div className="xl:col-span-2 h-full overflow-hidden flex flex-col">
                            <ParquetHeatmap mid={mid} selectedDate={selectedDate} refreshTrigger={refreshTrigger} />
                        </div>

                        {/* Grafico + colonna di card statistiche, impilati sulla destra */}
                        <div className="flex flex-col gap-3 xl:col-span-1 h-full overflow-hidden">
                            <div className="flex-[0.60] min-h-0 flex flex-col">
                                <TelemetryCard
                                    data={telemetry}
                                    ignitionData={ignitionData}
                                    tab={chartTab}
                                    setTab={setChartTab}
                                    zoomDepth={zoomStack.length}
                                    pushZoom={pushZoom}
                                    popZoom={popZoom}
                                    resetZoom={resetZoom}
                                    bucketMinutes={bucketMinutes}
                                    currentWindow={currentWindow}
                                />
                            </div>
                            <div className="flex-[0.40] min-h-0 flex flex-col">
                                <StatColumn
                                    tab={chartTab}
                                    telemetryStats={telemetryStats}
                                    ignitionData={ignitionData}
                                />
                            </div>
                        </div>
                    </div>
                )}
            </main>

            <footer className="text-center text-xs text-slate-400 py-2 border-t border-slate-200 dark:border-slate-800 shrink-0">
                Telemetria Dashboard — React + Tailwind + Recharts · FastAPI ready
            </footer>
        </div>
    )
}
