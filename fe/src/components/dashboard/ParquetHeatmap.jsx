import { useState, useEffect } from 'react'
import { heatmapService } from '../../services/heatmap_service'

export function ParquetHeatmap({ mid, selectedDate, refreshTrigger, timezone = 'UTC' }) {
    const [rows, setRows] = useState([])
    const [loading, setLoading] = useState(false)
    const cellColor = { green: '#00E676', yellow: '#FFD600', red: '#FF1744', empty: '#e2e8f0' }
    const xLabels = Array.from({ length: 30 }, (_, i) => String(i * 2).padStart(2, '0'))

    const [tooltipData, setTooltipData] = useState(null)
    const [mousePos, setMousePos] = useState({ x: 0, y: 0 })

    useEffect(() => {
        if (!mid || !selectedDate) {
            const emptyGrid = Array.from({ length: 24 }, (_, h) => ({
                hour: h,
                cells: Array.from({ length: 30 }, () => ({ type: 'empty', rows: 0, filename: 'Nessun dato', condition: 'GAP' }))
            }))
            setRows(emptyGrid)
            return
        }

        setLoading(true)
        const target = `${selectedDate} 23:59:59`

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
                }))

                data.forEach(chunk => {
                    if (!chunk.time_bucket) return

                    const tstr = chunk.time_bucket.endsWith('Z') ? chunk.time_bucket : chunk.time_bucket + 'Z'
                    const d = new Date(tstr)
                    const h = timezone === 'UTC' ? d.getUTCHours() : d.getHours()
                    const m = timezone === 'UTC' ? d.getUTCMinutes() : d.getMinutes()
                    const c = Math.floor(m / 2)

                    if (h >= 0 && h < 24 && c >= 0 && c < 30) {
                        let type = 'empty'
                        if (chunk.condition === 'OK') type = 'green'
                        else if (chunk.condition === 'VUOTO') type = 'yellow'
                        else if (chunk.condition === 'CHUNKED_LOCALE') type = 'yellow'
                        else if (chunk.condition === 'MANCANTE') type = 'red'

                        grid[h].cells[c] = {
                            type,
                            rows: chunk.rows || 0,
                            filename: chunk.filename || 'Nessun file',
                            condition: chunk.condition
                        }
                    }
                })

                setRows(grid)
            })
            .catch(err => {
                console.error('Errore nel caricamento dei dati heatmap:', err)
                const errorGrid = Array.from({ length: 24 }, (_, h) => ({
                    hour: h,
                    cells: Array.from({ length: 30 }, () => ({ type: 'empty', rows: 0, filename: 'Errore', condition: 'GAP' }))
                }))
                setRows(errorGrid)
            })
            .finally(() => setLoading(false))
    }, [mid, selectedDate, refreshTrigger, timezone])

    const handleMouseMove = (e) => {
        setMousePos({ x: e.clientX, y: e.clientY })
    }

    const handleMouseEnter = (row, ci, cell) => {
        if (cell.type === 'empty') return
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
                <div className="text-xs text-slate-400 mb-3 shrink-0">
                    Risoluzione ogni 2 min — 24 ore · <span className="font-mono">{timezone === 'UTC' ? 'UTC' : 'ora locale'}</span>
                </div>
                <div className="overflow-x-auto overflow-y-auto hide-scrollbar flex-1 min-h-0">
                    <div className="flex flex-col gap-1 p-1" style={{ minWidth: 500 }}>
                        {rows.map((row, ri) => (
                            <div key={ri} className="flex items-center gap-2">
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
