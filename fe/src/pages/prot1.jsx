import { useState, useEffect } from 'react'
import { useDashboardData } from '../hooks/useDashboardData'
import { KpiCard } from '../components/dashboard/KpiCard'
import { ParquetHeatmap } from '../components/dashboard/ParquetHeatmap'
import { TelemetryCard } from '../components/dashboard/TelemetryCard'
import { ConnectionCard } from '../components/dashboard/ConnectionCard'

// ─────────────────────────────────────────────
// Il frontend usa ora i servizi reali del backend.
// I dropdown Customer/Machine sono alimentati dalle API del server.
// ─────────────────────────────────────────────

// ─────────────────────────────────────────────
// GENERATORS
// ─────────────────────────────────────────────

// ─────────────────────────────────────────────
// Componenti spostate in fe/src/components/dashboard
// ─────────────────────────────────────────────




// ─────────────────────────────────────────────
// APP PRINCIPALE
// ─────────────────────────────────────────────
// Il frontend usa dati reali dal backend per dropdown e metriche.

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

export default function App() {
    const [machineId, setMachineId] = useState('')
    const [range, setRange] = useState('24h')
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])
    
    const [timezone, setTimezone] = useState('UTC')
    const [timeValue, setTimeValue] = useState('')
    const [darkMode, setDarkMode] = useState(false)
    const [refreshTrigger, setRefreshTrigger] = useState(0)

    const isLive = range === '24h' && selectedDate === new Date().toISOString().split('T')[0];
    
    const setLive = () => {
        setRange('24h')
        setSelectedDate(new Date().toISOString().split('T')[0])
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
        healthScore,
        availabilityScore,
        configVersion,
        configFileLabel,
        connectionHistory,
    } = useDashboardData(mid, selectedDate, range, refreshTrigger)

    useEffect(() => {
        const getTime = () => new Date().toLocaleTimeString('it-IT', {
            timeZone: timezone === 'UTC' ? 'UTC' : undefined
        })
        setTimeValue(getTime())
        const t = setInterval(() => setTimeValue(getTime()), 1000)
        return () => clearInterval(t)
    }, [timezone])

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

    /* KPI */
    const uptime = mid ? availabilityScore : 0
    const hs = mid ? healthScore : 0
    const hsColor = hs > 70 ? 'text-emerald-600' : hs > 40 ? 'text-amber-500' : 'text-red-500'
    const hsBadge = hs > 70 ? 'bg-emerald-50 text-emerald-700' : hs > 40 ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'
    const hsBarColor = hs > 70 ? 'bg-emerald-500' : hs > 40 ? 'bg-amber-400' : 'bg-red-500'
    const hTot = range === '24h' ? 24 : range === '7d' ? 168 : 336
    const hOn = Math.round(uptime / 100 * hTot)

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
                    <button
                        onClick={() => setTimezone(tz => tz === 'UTC' ? 'local' : 'UTC')}
                        title={timezone === 'UTC' ? 'Passa a ora locale' : 'Passa a UTC'}
                        className="ml-1 px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wide select-none
                                   bg-gradient-to-b from-white to-slate-100 dark:from-slate-600 dark:to-slate-700
                                   border border-slate-300 dark:border-slate-500
                                   text-slate-500 dark:text-slate-300
                                   shadow-sm
                                   hover:from-violet-50 hover:to-violet-100 hover:border-violet-400 hover:text-violet-600
                                   dark:hover:from-violet-900/50 dark:hover:to-violet-800/50 dark:hover:border-violet-500 dark:hover:text-violet-300
                                   transition-all cursor-pointer"
                    >
                        {timezone === 'UTC' ? 'UTC' : 'LOC'}
                    </button>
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
                    <div className="md:col-span-6">
                        <SelectField label="Macchinario" value={machineId} onChange={setMachineId} disabled={loadingAllMachines}>
                            <option value="">{loadingAllMachines ? 'Caricamento...' : 'Scegli macchina...'}</option>
                            {allMachines.map(m => (
                                <option key={m.id} value={m.id}>
                                    {m.customer_name} - {m.machine_id}
                                </option>
                            ))}
                        </SelectField>
                    </div>

                    <div className="md:col-span-3">
                        <div className="text-xs text-slate-400 font-medium mb-1">Intervallo</div>
                        <div className="flex gap-1.5">
                            {['24h', '7d', '14d'].map(r => (
                                <button
                                    key={r}
                                    onClick={() => {
                                        setRange(r)
                                        setSelectedDate(new Date().toISOString().split('T')[0])
                                    }}
                                    disabled={!mid}
                                    className={`flex-1 text-xs py-2 rounded-lg border transition-all disabled:opacity-30 ${range === r && mid
                                        ? 'bg-violet-600 border-violet-600 text-white'
                                        : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                                >
                                    {r === '24h' ? '24 ore' : r === '7d' ? '7 gg' : '14 gg'}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="md:col-span-3">
                        <label className="block text-xs text-slate-400 font-medium mb-1">Seleziona Giorno (gg/mm/aaaa)</label>
                        <input
                            type="date"
                            value={selectedDate}
                            onChange={e => {
                                setSelectedDate(e.target.value)
                                setRange('24h')
                            }}
                            disabled={!mid}
                            className="w-full border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-violet-500"
                        />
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
                    <>
                        {/* KPI ROW — 3 card */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 shrink-0">
                            <KpiCard label="Health score" icon={
                                <span className={`text-[10px] px-2 py-0.5 rounded font-semibold ${hsBadge}`}>
                                    {hs > 70 ? 'Eccellente' : hs > 40 ? 'Attenzione' : 'Critico'}
                                </span>
                            }>
                                <div className={`text-3xl font-semibold ${hsColor}`}>{hs}</div>
                                <div className="text-xs text-slate-400">/ 100</div>
                                <div className="h-1 rounded-full bg-slate-100 dark:bg-slate-800 mt-2 overflow-hidden">
                                    <div className={`h-full rounded-full transition-all duration-500 ${hsBarColor}`} style={{ width: `${hs}%` }} />
                                </div>
                            </KpiCard>

                            <KpiCard label="Disponibilità" icon={
                                <svg className="w-4 h-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                            }>
                                <div className="text-3xl font-semibold">{uptime.toFixed(1)}%</div>
                                <div className="text-xs text-slate-400">{hOn}h online su {hTot}h totali</div>
                            </KpiCard>

                            <KpiCard label="Versione config" icon={
                                <svg className="w-4 h-4 text-violet-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                            }>
                                <div className="text-3xl font-semibold">{configVersion !== null ? `v${configVersion}` : 'N/D'}</div>
                                <div className="text-xs text-slate-400 font-mono">{configFileLabel ? `Excel: ${configFileLabel}` : 'Excel: N/D'}</div>
                            </KpiCard>
                        </div>

                        {/* HEATMAP + TELEMETRY/CONNECTIONS SECTION */}
                        <div className="grid grid-cols-1 xl:grid-cols-3 gap-3 flex-1 min-h-0 overflow-hidden">
                            {/* Heatmap on the left - occupies 2 columns on xl screens */}
                            <div className="xl:col-span-2 h-full overflow-hidden flex flex-col">
                                <ParquetHeatmap mid={mid} selectedDate={selectedDate} refreshTrigger={refreshTrigger} timezone={timezone} />
                            </div>

                            {/* Telemetry and Connection cards stacked vertically on the right */}
                            <div className="flex flex-col gap-3 xl:col-span-1 h-full overflow-hidden">
                                <div className="flex-[0.45] min-h-0 flex flex-col">
                                    <TelemetryCard data={telemetry} telemetryStats={telemetryStats} ignitionData={ignitionData} timezone={timezone} />
                                </div>
                                <div className="flex-[0.55] min-h-0 flex flex-col">
                                    <ConnectionCard
                                        mid={mid}
                                        range={range}
                                        selectedDate={selectedDate}
                                        connectionHistory={connectionHistory}
                                        timezone={timezone}
                                    />
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </main>

            <footer className="text-center text-xs text-slate-400 py-2 border-t border-slate-200 dark:border-slate-800 shrink-0">
                Telemetria Dashboard — React + Tailwind + Recharts · FastAPI ready
            </footer>
        </div>
    )
}