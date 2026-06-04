import { useState, useEffect } from 'react'
import { assetService } from '../services/custumers_machine'
import { telemetryService } from '../services/stats_pc_service'
import { ignitionService } from '../services/stats_jvm'

export function useDashboardData(mid, selectedDate, refreshTrigger, zoomWindow) {
    const [allMachines, setAllMachines] = useState([])
    const [loadingAllMachines, setLoadingAllMachines] = useState(true)
    const [apiError, setApiError] = useState(null)

    const [telemetry, setTelemetry] = useState([])
    const [telemetryStats, setTelemetryStats] = useState(null)
    const [ignitionData, setIgnitionData] = useState(null)
    const [bucketMinutes, setBucketMinutes] = useState(null)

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

    // Serializzo la finestra per usarla come dipendenza stabile dell'effetto.
    const winKey = zoomWindow ? `${zoomWindow.start}|${zoomWindow.end}` : ''

    useEffect(() => {
        if (!mid) {
            setTelemetry([])
            setTelemetryStats(null)
            setIgnitionData(null)
            setBucketMinutes(null)
            return
        }

        const opts = zoomWindow ? { start: zoomWindow.start, end: zoomWindow.end } : undefined

        telemetryService.getStatsSummary(mid, selectedDate, opts)
            .then(data => {
                const seriesData = data.labels.map((label, i) => ({
                    label,
                    t: data.timestamps?.[i],
                    cpu: data.cpu_series[i] || 0,
                    ram: data.memory_series[i] || 0,
                    disk: data.disk_series[i] || 0,
                }))
                setTelemetry(seriesData)
                setTelemetryStats({
                    cpu: data.cpu_stats,
                    ram: data.memory_stats,
                    disk: data.disk_stats,
                })
                if (data.bucket_minutes != null) setBucketMinutes(data.bucket_minutes)
            })
            .catch(err => console.error('Errore fetch stats summary:', err))

        ignitionService.getIgnitionStats(mid, selectedDate, opts)
            .then(data => {
                const chartData = data.timestamps.map((ts, i) => {
                    const dateObj = new Date(ts)
                    // Label sempre in UTC, formato 24h (HH:MM).
                    const label = `${String(dateObj.getUTCHours()).padStart(2, '0')}:${String(dateObj.getUTCMinutes()).padStart(2, '0')}`
                    return {
                        label,
                        t: ts,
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
    }, [mid, selectedDate, refreshTrigger, winKey])

    return {
        allMachines,
        loadingAllMachines,
        apiError,
        telemetry,
        telemetryStats,
        ignitionData,
        bucketMinutes,
    }
}
