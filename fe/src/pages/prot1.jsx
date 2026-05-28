import { useState, useEffect, useRef } from 'react'
import {
    LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
    ResponsiveContainer, Legend
} from 'recharts'
import { assetService } from '../services/custumers_machine'
import { heatmapService } from '../services/heatmap_service'
import { telemetryService } from '../services/stats_pc_service'
import { ignitionService } from '../services/stats_jvm'
import { healthCardService } from '../services/health_card'
import { historyConnService } from '../services/history_conn'
import { versionConfigService } from '../services/version_config'

// ─────────────────────────────────────────────
// Il frontend usa ora i servizi reali del backend.
// I dropdown Customer/Machine sono alimentati dalle API del server.
// ─────────────────────────────────────────────

// ─────────────────────────────────────────────
// GENERATORS
// ─────────────────────────────────────────────





function agg(arr) {
    if (!arr || arr.length === 0) return { min: 0, max: 0, avg: 0 }
    return {
        min: Math.min(...arr),
        max: Math.max(...arr),
        avg: Math.round(arr.reduce((a, b) => a + b, 0) / arr.length),
    }
}

// ─────────────────────────────────────────────
// SUB-COMPONENTS
// ─────────────────────────────────────────────

/** KPI card generica */
function KpiCard({ label, icon, children }) {
    return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col gap-0.5">
            <div className="flex items-center justify-between text-xs text-slate-400 font-medium mb-0.5">
                <span>{label}</span>
                {icon}
            </div>
            {children}
        </div>
    )
}

/** Heatmap parquet */
/** Heatmap parquet */
function ParquetHeatmap({ mid, selectedDate, refreshTrigger }) {
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(false);
    const cellColor = { green: '#00E676', yellow: '#FFD600', red: '#FF1744', empty: '#e2e8f0' }
    // 30 colonne → 00,02,04,...,58 min (statiche)
    const xLabels = Array.from({ length: 30 }, (_, i) => String(i * 2).padStart(2, '0'))

    const [tooltipData, setTooltipData] = useState(null)
    const [mousePos, setMousePos] = useState({ x: 0, y: 0 })

    useEffect(() => {
        if (!mid || !selectedDate) {
            const emptyGrid = Array.from({ length: 24 }, (_, h) => ({
                hour: h,
                cells: Array.from({ length: 30 }, () => ({ type: 'empty', rows: 0, filename: 'Nessun dato', condition: 'GAP' }))
            }));
            setRows(emptyGrid);
            return;
        }

        setLoading(true);
        const target = `${selectedDate} 23:59:59`;

        heatmapService.getHeatmapData(mid, target)
            .then(data => {
                const grid = Array.from({ length: 24 }, (_, h) => ({
                    hour: h,
                    cells: Array.from({ length: 30 }, () => ({
                        type: 'empty',
                        rows: 0,
                        filename: 'Nessun dato',
                        condition: 'GAP'
                    }))
                }));

                data.forEach(chunk => {
                    if (!chunk.time_bucket) return;

                    const tstr = chunk.time_bucket.endsWith('Z') ? chunk.time_bucket : chunk.time_bucket + 'Z';
                    const d = new Date(tstr);

                    const h = d.getUTCHours();
                    const m = d.getUTCMinutes();
                    const c = Math.floor(m / 2);

                    if (h >= 0 && h < 24 && c >= 0 && c < 30) {
                        let type = 'empty';
                        if (chunk.condition === 'OK') type = 'green';
                        else if (chunk.condition === 'VUOTO') type = 'yellow';
                        else if (chunk.condition === 'CHUNKED_LOCALE') type = 'yellow';
                        else if (chunk.condition === 'MANCANTE') type = 'red';

                        grid[h].cells[c] = {
                            type,
                            rows: chunk.rows || 0,
                            filename: chunk.filename || 'Nessun file',
                            condition: chunk.condition
                        };
                    }
                });

                setRows(grid);
            })
            .catch(err => {
                console.error('Errore nel caricamento dei dati heatmap:', err);
                const errorGrid = Array.from({ length: 24 }, (_, h) => ({
                    hour: h,
                    cells: Array.from({ length: 30 }, () => ({ type: 'empty', rows: 0, filename: 'Errore', condition: 'GAP' }))
                }));
                setRows(errorGrid);
            })
            .finally(() => setLoading(false));
    }, [mid, selectedDate, refreshTrigger]);

    const handleMouseMove = (e) => {
        setMousePos({ x: e.clientX, y: e.clientY })
    }

    const handleMouseEnter = (row, ci, cell) => {
        if (cell.type === 'empty') return;
        setTooltipData({
            fileName: cell.filename,
            rows: cell.rows,
            type: cell.type
        })
    }

    const handleMouseLeave = () => {
        setTooltipData(null)
    }

    return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 h-full flex flex-col justify-between" onMouseMove={handleMouseMove}>
            {/* Iniezione stile locale per nascondere le barre di scorrimento senza perdere il responsive */}
            <style>{`
                .hide-scrollbar::-webkit-scrollbar {
                    display: none;
                }
                .hide-scrollbar {
                    -ms-overflow-style: none;  /* IE and Edge */
                    scrollbar-width: none;  /* Firefox */
                }
            `}</style>

            <div className="flex-1 flex flex-col min-h-0">
                <div className="text-sm font-medium mb-0.5 shrink-0">Heatmap invio parquet</div>
                <div className="text-xs text-slate-400 mb-3 shrink-0">Risoluzione ogni 2 min — 24 ore</div>

                {/* Aggiunta la classe hide-scrollbar */}
                <div className="overflow-x-auto overflow-y-auto hide-scrollbar flex-1 min-h-0">
                    <div className="flex flex-col gap-1 p-1" style={{ minWidth: 500 }}>
                        {rows.map((row, ri) => (
                            <div key={ri} className="flex items-center gap-2">
                                {/* Asse Y: ora con suffisso "h" */}
                                <span className="text-[10px] text-slate-400 font-mono w-10 text-right shrink-0">
                                    {String(row.hour).padStart(2, '0')}h
                                </span>
                                <div className="flex gap-px flex-1">
                                    {row.cells.map((cell, ci) => (
                                        <div
                                            key={ci}
                                            onMouseEnter={() => handleMouseEnter(row, ci, cell)}
                                            onMouseLeave={handleMouseLeave}
                                            style={{ background: cellColor[cell.type], height: 14, flex: 1, borderRadius: 1, minWidth: 2 }}
                                            className="cursor-pointer hover:scale-125 hover:brightness-110 transition-all duration-100 hover:z-10"
                                        />
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                    {/* Asse X: minuti statici ogni 2 min */}
                    <div className="flex pl-12 mt-1 pr-1 shrink-0" style={{ minWidth: 500 }}>
                        {xLabels.map((l, i) => (
                            <span key={i} className="text-[10px] text-slate-400 font-mono" style={{ flex: 1, textAlign: 'center' }}>{l}</span>
                        ))}
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono pl-12 mt-0.5 shrink-0">min</div>
                </div>
            </div>

            <div className="flex gap-4 mt-3 text-xs text-slate-500 shrink-0">
                {[['#1D9E75', 'Chunk completo'], ['#BA7517', 'Righe basse'], ['#A32D2D', 'Gap']].map(([color, label]) => (
                    <span key={label} className="flex items-center gap-1.5">
                        <span style={{ background: color, width: 10, height: 10, borderRadius: 2, display: 'inline-block' }} />
                        {label}
                    </span>
                ))}
            </div>

            {tooltipData && (
                <div
                    className="fixed z-50 bg-white dark:bg-slate-900 shadow-xl rounded-lg p-3 text-xs flex flex-col gap-1 pointer-events-none"
                    style={{
                        top: mousePos.y + 15,
                        left: mousePos.x + 15,
                        border: `2px solid ${cellColor[tooltipData.type] || '#ccc'}`
                    }}
                >
                    <div className="font-semibold text-slate-800 dark:text-slate-100">{tooltipData.fileName}</div>
                    <div className="text-slate-500">Righe: <span className="font-mono">{tooltipData.rows}</span></div>
                </div>
            )}
        </div>
    )
}
/** Grafico linee CRD / JVM con tab switch */
function TelemetryCard({ data, ignitionData }) { // <--- MODIFICATO: aggiunto ignitionData
    const [tab, setTab] = useState('pc')
    const cpuA = agg(data.map(p => p.cpu))
    const ramA = agg(data.map(p => p.ram))
    const diskA = agg(data.map(p => p.disk))

    // <--- MODIFICATO: Mappiamo i dati aggregati reali provenienti dal BE per la JVM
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

    const jvmChartData = ignitionData?.chartData || [] // <--- Timeline per il grafico jvm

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
            <div className="flex gap-2">
                {/* ... Bottoni tab rimangono invariati ... */}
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

            {tab === 'pc' && (
                <>
                    <ResponsiveContainer width="100%" height={115}>
                        <LineChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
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
                        <LineChart data={jvmChartData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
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

/** Timeline connessioni */
function ConnectionCard({ mid, range, selectedDate, connectionHistory }) {
    const { segs, disconn } = connectionHistory || { segs: [], disconn: [] }
    const [activeOffline, setActiveOffline] = useState(null)

    const xLabels = range === '24h'
        ? ['00:00', '06:00', '12:00', '18:00', '24:00']
        : ['Inizio', '', '', '', 'Fine']

    return (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex flex-col gap-2 flex-1">
            <div>
                <div className="text-sm font-medium">Storico connessioni</div>
                <div className="text-xs text-slate-400">Timeline {range}</div>
            </div>

            {/* Timeline bar */}
            <div className="flex h-6 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
                {segs.map((seg, i) => (
                    <div
                        key={i}
                        onClick={() => seg.status === 'offline' && setActiveOffline(seg)}
                        style={{ flex: seg.pct, background: seg.status === 'online' ? '#0F6E56' : '#A32D2D' }}
                        className={`transition-all ${seg.status === 'offline' ? 'cursor-pointer hover:brightness-75' : ''}`}
                        title={`${seg.status.toUpperCase()} ${seg.start} — ${seg.end}${seg.dur ? ' (' + seg.dur + ')' : ''}`}
                    />
                ))}
            </div>

            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                {xLabels.map((l, i) => <span key={i}>{l}</span>)}
            </div>

            {/* Dettaglio offline */}
            {activeOffline && (
                <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg p-3 text-xs relative">
                    <button
                        onClick={() => setActiveOffline(null)}
                        className="absolute top-2 right-2 text-slate-400 hover:text-slate-600"
                    >✕</button>
                    <div className="font-medium text-red-600 dark:text-red-400 mb-2">
                        Disconnessione {activeOffline.start} — {activeOffline.end}
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                        <div><span className="text-slate-400 block">Durata</span><strong className="font-mono">{activeOffline.dur}</strong></div>
                        <div><span className="text-slate-400 block">CPU pre-offline</span><strong className="font-mono text-red-600">{activeOffline.cpuPre}%</strong></div>
                        <div><span className="text-slate-400 block">RAM pre-offline</span><strong className="font-mono text-red-600">{activeOffline.ramPre}%</strong></div>
                    </div>
                </div>
            )}

            {/* Tabella disconnessioni */}
            <div className="overflow-y-auto flex-1" style={{ minHeight: 80 }}>
                <table className="w-full text-xs border-collapse">
                    <thead>
                        <tr className="text-slate-400 text-left">
                            <th className="pb-1.5 font-medium">Inizio</th>
                            <th className="pb-1.5 font-medium">Durata</th>
                            <th className="pb-1.5 font-medium">CPU pre</th>
                            <th className="pb-1.5 font-medium">RAM pre</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                        {disconn.map((d, i) => (
                            <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                <td className="py-1.5">{d.start}</td>
                                <td className="py-1.5 text-red-500 font-medium">{d.dur}</td>
                                <td className="py-1.5">{d.cpu}%</td>
                                <td className="py-1.5">{d.ram}%</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    )
}

// ─────────────────────────────────────────────
// GET CHUNK DETAILS & DRAWER COMPONENT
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
    
    const getUtcTime = () => new Date().toLocaleTimeString('it-IT', { timeZone: 'UTC' }) + ' UTC'
    const [time, setTime] = useState(getUtcTime())
    
    const [darkMode, setDarkMode] = useState(false)
    const [refreshTrigger, setRefreshTrigger] = useState(0)

    const isLive = range === '24h' && selectedDate === new Date().toISOString().split('T')[0];
    
    const setLive = () => {
        setRange('24h')
        setSelectedDate(new Date().toISOString().split('T')[0])
    }

    // ─── State per i dati dal backend ───
    const [allMachines, setAllMachines] = useState([])
    const [loadingAllMachines, setLoadingAllMachines] = useState(true)
    const [apiError, setApiError] = useState(null)

    // ─── Fetch Tutte le Macchine all'avvio ───
    useEffect(() => {
        setLoadingAllMachines(true)
        assetService.getAllMachinesDropdown()
            .then(data => {
                setAllMachines(data)
                setApiError(null)
            })
            .catch(err => {
                console.error('Errore caricamento macchine:', err)
                setApiError('Impossibile caricare la lista macchine dal server.')
            })
            .finally(() => setLoadingAllMachines(false))
    }, [])

    const [telemetry, setTelemetry] = useState([])
    const [ignitionData, setIgnitionData] = useState(null)
    const [healthScore, setHealthScore] = useState(0)
    const [availabilityScore, setAvailabilityScore] = useState(0)
    const [configVersion, setConfigVersion] = useState(null)
    const [configFileLabel, setConfigFileLabel] = useState('')
    const [connectionHistory, setConnectionHistory] = useState({ segs: [], disconn: [] })

    useEffect(() => {
        const t = setInterval(() => setTime(getUtcTime()), 1000)
        
        // Auto-refresh dati ogni 60 secondi
        const refreshTimer = setInterval(() => {
            setRefreshTrigger(prev => prev + 1)
        }, 60000)
        
        return () => {
            clearInterval(t)
            clearInterval(refreshTimer)
        }
    }, [])

    useEffect(() => {
        if (darkMode) {
            document.documentElement.classList.add('dark')
        } else {
            document.documentElement.classList.remove('dark')
        }
    }, [darkMode])

    const mid = machineId ? parseInt(machineId) : null

    useEffect(() => {
        if (!mid) {
            setTelemetry([])
            setIgnitionData(null)
            setHealthScore(0)
            setAvailabilityScore(0)
            setConfigVersion(null)
            setConfigFileLabel('')
            setConnectionHistory({ segs: [], disconn: [] })
            return
        }
        // Fetch PC Stats
        telemetryService.getStatsSummary(mid, selectedDate, range)
            .then(data => {
                const seriesData = data.labels.map((label, i) => ({
                    label,
                    cpu: data.cpu_series[i] || 0,
                    ram: data.memory_series[i] || 0,
                    disk: data.disk_series[i] || 0,
                }))
                setTelemetry(seriesData)
            })
            .catch(err => console.error('Errore fetch stats summary:', err))

        // Fetch Ignition Stats
        ignitionService.getIgnitionStats(mid, selectedDate, range)
            .then(data => {
                const chartData = data.timestamps.map((ts, i) => {
                    const dateObj = new Date(ts);
                    // Formattazione data in base al range
                    const label = range === '24h' 
                        ? dateObj.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }) 
                        : dateObj.toLocaleString('it-IT', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
                    return {
                        label,
                        jvm: data.jvm_memory_series[i] || 0,
                        jvmCpu: data.cpu_series[i] || 0,
                    }
                })

                setIgnitionData({
                    chartData,
                    cpuCards: data.cpu_cards,
                    jvmCards: data.jvm_memory_cards,
                })
            })
            .catch(err => console.error('Errore fetch ignition stats:', err))

        // Fetch Health Score and Availability
        healthCardService.getHealthScore(mid, selectedDate, range)
            .then(data => {
                setHealthScore(data.health_score)
                setAvailabilityScore(data.availability_score)
            })
            .catch(err => console.error('Errore fetch health score:', err))

        // Fetch Version Config
        versionConfigService.getConfigVersion(mid, selectedDate)
            .then(data => {
                setConfigVersion(data.file_version)
                setConfigFileLabel(data.file_date || data.original_filename || '')
            })
            .catch(err => {
                console.error('Errore fetch version config:', err)
                setConfigVersion(null)
                setConfigFileLabel('')
            })

        // Fetch Connection History
        historyConnService.getConnectionHistory(mid, selectedDate, range)
            .then(data => setConnectionHistory(data))
            .catch(err => {
                console.error('Errore fetch connection history:', err)
                setConnectionHistory({ segs: [], disconn: [] })
            })
    }, [mid, selectedDate, range, refreshTrigger])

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
                    <span className="ml-1">{time}</span>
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
                                <ParquetHeatmap mid={mid} selectedDate={selectedDate} refreshTrigger={refreshTrigger} />
                            </div>

                            {/* Telemetry and Connection cards stacked vertically on the right */}
                            <div className="flex flex-col gap-3 xl:col-span-1 h-full overflow-hidden">
                                <div className="flex-[0.45] min-h-0 flex flex-col">
                                    <TelemetryCard data={telemetry} ignitionData={ignitionData} />
                                </div>
                                <div className="flex-[0.55] min-h-0 flex flex-col">
                                    <ConnectionCard
                                        mid={mid}
                                        range={range}
                                        selectedDate={selectedDate}
                                        connectionHistory={connectionHistory}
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