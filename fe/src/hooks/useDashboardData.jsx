import { useState, useEffect } from 'react'
import { assetService } from '../services/custumers_machine'
import { telemetryService } from '../services/stats_pc_service'
import { ignitionService } from '../services/stats_jvm'
import { healthCardService } from '../services/health_card'
import { historyConnService } from '../services/history_conn'
import { versionConfigService } from '../services/version_config'

export function useDashboardData(mid, selectedDate, range, refreshTrigger) {
    const [allMachines, setAllMachines] = useState([])
    const [loadingAllMachines, setLoadingAllMachines] = useState(true)
    const [apiError, setApiError] = useState(null)

    const [telemetry, setTelemetry] = useState([])
    const [telemetryStats, setTelemetryStats] = useState(null)
    const [ignitionData, setIgnitionData] = useState(null)
    const [healthScore, setHealthScore] = useState(0)
    const [availabilityScore, setAvailabilityScore] = useState(0)
    const [configVersion, setConfigVersion] = useState(null)
    const [configFileLabel, setConfigFileLabel] = useState('')
    const [connectionHistory, setConnectionHistory] = useState({ segs: [], disconn: [] })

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

    useEffect(() => {
        if (!mid) {
            setTelemetry([])
            setTelemetryStats(null)
            setIgnitionData(null)
            setHealthScore(0)
            setAvailabilityScore(0)
            setConfigVersion(null)
            setConfigFileLabel('')
            setConnectionHistory({ segs: [], disconn: [] })
            return
        }

        telemetryService.getStatsSummary(mid, selectedDate, range)
            .then(data => {
                const seriesData = data.labels.map((label, i) => ({
                    label,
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
            })
            .catch(err => console.error('Errore fetch stats summary:', err))

        ignitionService.getIgnitionStats(mid, selectedDate, range)
            .then(data => {
                const chartData = data.timestamps.map((ts, i) => {
                    const dateObj = new Date(ts)
                    // Labels always in UTC so TelemetryCard can shift them to local on demand.
                    const label = range === '24h'
                        ? `${String(dateObj.getUTCHours()).padStart(2, '0')}:${String(dateObj.getUTCMinutes()).padStart(2, '0')}`
                        : dateObj.toLocaleString('it-IT', { month: 'short', day: 'numeric', timeZone: 'UTC' })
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

        healthCardService.getHealthScore(mid, selectedDate, range)
            .then(data => {
                setHealthScore(data.health_score)
                setAvailabilityScore(data.availability_score)
            })
            .catch(err => console.error('Errore fetch health score:', err))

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

        historyConnService.getConnectionHistory(mid, selectedDate, range)
            .then(data => setConnectionHistory(data))
            .catch(err => {
                console.error('Errore fetch connection history:', err)
                setConnectionHistory({ segs: [], disconn: [] })
            })
    }, [mid, selectedDate, range, refreshTrigger])

    return {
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
    }
}
