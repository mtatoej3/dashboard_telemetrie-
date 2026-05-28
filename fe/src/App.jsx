

import { useState } from 'react'
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom'
import Prot1 from './pages/prot1' // La tua dashboard modificata solo nell'export

// Componente segnaposto per i prototipi futuri
function PrototypePlaceholder({ title, description }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8">
      <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-400 dark:text-slate-500 mb-4 shadow-sm">
        <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M11.42 15.17L17.25 21A1.75 1.75 0 1019.75 18.5l-5.83-5.83m-4.5 1.05a4.5 4.5 0 1111-11 4.5 4.5 0 01-11 11z" />
        </svg>
      </div>
      <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-100 mb-1">{title}</h3>
      <p className="text-sm text-slate-400 max-w-sm">{description}</p>
    </div>
  )
}

// Componente Sidebar interno per poter usare il sistema di tracciamento della rotta (useLocation)
function SidebarContent({ sidebarOpen, setSidebarOpen }) {
  const location = useLocation()

  const navigationItems = [
    {
      id: 'prot1', path: '/', label: 'Prototipo 1 — Telemetria', icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      )
    },
    {
      id: 'prot2', path: '/prot2', label: 'Prototipo 2', icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h10a2 2 0 012 2v2M7 7h10" />
        </svg>
      )
    },
    {
      id: 'prot3', path: '/prot3', label: 'Prototipo 3', icon: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      )
    }
  ]

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-50 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-all duration-300 flex flex-col ${sidebarOpen ? 'w-64' : 'w-16'
        }`}
    >
      {/* Header Sidebar */}
      <div className="p-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 h-[57px] shrink-0">
        <div className={`flex items-center gap-3 transition-opacity duration-200 ${sidebarOpen ? 'opacity-100' : 'opacity-0 md:w-0 overflow-hidden'}`}>
          <div className="w-7 h-7 rounded-lg bg-violet-600 flex items-center justify-center text-white font-bold text-xs shrink-0">
            UI
          </div>
          <span className="font-semibold text-sm tracking-wide text-slate-900 dark:text-slate-50 whitespace-nowrap">
            Lab Frontends
          </span>
        </div>

        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 transition-colors"
          title={sidebarOpen ? "Riduci barra" : "Espandi barra"}
        >
          <svg
            className={`w-4 h-4 transition-transform duration-300 ${!sidebarOpen ? 'rotate-180' : ''}`}
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
          </svg>
        </button>
      </div>

      {/* Menu di Navigazione con componenti Link di React Router */}
      <nav className="flex-1 p-3 flex flex-col gap-1 overflow-y-auto">
        {navigationItems.map((item) => {
          // Verifica se il percorso corrente corrisponde alla rotta del bottone
          const isActive = location.pathname === item.path

          return (
            <Link
              key={item.id}
              to={item.path}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group relative ${isActive
                ? 'bg-violet-600 text-white shadow-md shadow-violet-600/10'
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
            >
              <div className={`shrink-0 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300'}`}>
                {item.icon}
              </div>

              {sidebarOpen ? (
                <span className="truncate transition-opacity duration-200">{item.label}</span>
              ) : (
                <span className="absolute left-14 bg-slate-900 text-white text-xs px-2.5 py-1.5 rounded-md opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 shadow-xl border border-slate-800">
                  {item.label}
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      {/* Footer Sidebar */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 text-center shrink-0">
        <span className="text-[10px] text-slate-400 font-mono block truncate">
          {sidebarOpen ? 'v1.0.0 — Router' : 'v1.0'}
        </span>
      </div>
    </aside>
  )
}

// Componente Principale Root
export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true)

  return (
    <BrowserRouter>
      <div className="flex h-screen overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans antialiased">

        {/* Componente Sidebar alimentato dal router */}
        <SidebarContent sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />

        {/* AREA DEI CONTENUTI CAMBIATI IN BASE ALL'URL */}
        <div
          className={`flex-1 flex flex-col overflow-hidden transition-all duration-300 ${sidebarOpen ? 'pl-64' : 'pl-16'
            }`}
        >
          <Routes>
            {/* Rotta principale del Prototipo 1 */}
            <Route path="/" element={<Prot1 />} />

            {/* Rotte future dei prototipi */}
            <Route path="/prot2" element={
              <PrototypePlaceholder
                title="Prototipo 2 in Sviluppo"
                description="Gestito nativamente da React Router DOM. Inserisci qui il secondo modulo."
              />
            } />

            <Route path="/prot3" element={
              <PrototypePlaceholder
                title="Prototipo 3 in Sviluppo"
                description="Spazio riservato per il terzo frontend della suite industriale."
              />
            } />
          </Routes>
        </div>

      </div>
    </BrowserRouter>
  )
}