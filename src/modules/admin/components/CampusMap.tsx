'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Crosshair, Layers, MapPin } from 'lucide-react'

import { statusLabel } from '@/modules/admin/lib/catalogs'
import type { AdminReport } from '@/modules/admin/lib/reports'
import { formatDateTime, incidentTypeLabel } from '@/modules/admin/lib/ui'
import {
  UAGRM_CAMPUS_CENTER,
  UAGRM_CAMPUS_ZONES
} from '@/modules/report/lib/campusZones'

interface CampusMapProps {
  reports: AdminReport[]
  onSelectReport?: (report: AdminReport) => void
  heightClassName?: string
}

const STATUS_HEX: Readonly<Record<string, string>> = {
  pending: '#d97706',
  in_review: '#0284c7',
  needs_triage: '#7c3aed',
  resolved: '#059669',
  rejected: '#e11d48'
}

const LEGEND_ITEMS = [
  { status: 'pending', label: 'Pendiente', color: '#d97706' },
  { status: 'in_review', label: 'En revisión', color: '#0284c7' },
  { status: 'needs_triage', label: 'Triage', color: '#7c3aed' },
  { status: 'resolved', label: 'Resuelto', color: '#059669' },
  { status: 'rejected', label: 'Rechazado', color: '#e11d48' }
] as const

const hasCoords = (report: AdminReport): boolean =>
  typeof report.latitude === 'number' &&
  typeof report.longitude === 'number' &&
  Number.isFinite(report.latitude) &&
  Number.isFinite(report.longitude)

function buildPopupElement(
  report: AdminReport,
  onSelect?: (report: AdminReport) => void
): HTMLElement {
  const root = document.createElement('div')
  root.className = 'min-w-[210px] max-w-[260px] space-y-1.5 font-sans text-slate-900'

  const header = document.createElement('div')
  header.className = 'flex items-center justify-between gap-2'

  const ticket = document.createElement('span')
  ticket.className = 'font-mono text-xs font-extrabold text-[#003399]'
  ticket.textContent = report.ticket_code ?? 'Sin ticket'

  const badge = document.createElement('span')
  badge.className =
    'rounded-full px-2 py-0.5 text-[10px] font-bold text-white'
  badge.style.backgroundColor = STATUS_HEX[report.status] ?? '#475569'
  badge.textContent = statusLabel(report.status)

  header.appendChild(ticket)
  header.appendChild(badge)
  root.appendChild(header)

  const title = document.createElement('p')
  title.className = 'text-xs font-bold text-slate-900'
  title.textContent = incidentTypeLabel(report.incident_type)
  root.appendChild(title)

  const zone = document.createElement('p')
  zone.className = 'text-[11px] text-slate-600'
  zone.textContent =
    report.campus_zone ??
    report.faculty_name ??
    report.faculty_code ??
    'Sin zona asignada'
  root.appendChild(zone)

  const date = document.createElement('p')
  date.className = 'text-[10px] text-slate-400'
  date.textContent = formatDateTime(report.created_at)
  root.appendChild(date)

  if (onSelect) {
    const button = document.createElement('button')
    button.type = 'button'
    button.className =
      'mt-1 w-full rounded-lg bg-[#003399] px-3 py-1.5 text-center text-xs font-bold text-white hover:bg-[#002068]'
    button.textContent = 'Revisar reporte'
    button.addEventListener('click', (event) => {
      event.preventDefault()
      event.stopPropagation()
      onSelect(report)
    })
    root.appendChild(button)
  }

  return root
}

export function CampusMap({
  reports,
  onSelectReport,
  heightClassName = 'h-[360px] xl:h-[430px]'
}: CampusMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const reportsLayerRef = useRef<L.LayerGroup | null>(null)
  const zonesLayerRef = useRef<L.LayerGroup | null>(null)
  const onSelectRef = useRef(onSelectReport)
  const [showModules, setShowModules] = useState(true)

  useEffect(() => {
    onSelectRef.current = onSelectReport
  }, [onSelectReport])

  const geoReports = useMemo(() => reports.filter(hasCoords), [reports])

  // Initialize Leaflet once on the client container.
  useEffect(() => {
    const container = containerRef.current
    if (!container || mapRef.current) return

    const map = L.map(container, {
      center: [UAGRM_CAMPUS_CENTER.latitude, UAGRM_CAMPUS_CENTER.longitude],
      zoom: 16,
      scrollWheelZoom: false
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(map)

    const zonesLayer = L.layerGroup().addTo(map)
    for (const zone of UAGRM_CAMPUS_ZONES) {
      const marker = L.circleMarker([zone.latitude, zone.longitude], {
        radius: zone.isPilotFocus ? 6 : 4,
        color: '#003399',
        weight: 1.5,
        fillColor: '#ffffff',
        fillOpacity: 0.9
      })
      marker.bindTooltip(zone.shortLabel, {
        direction: 'top',
        offset: [0, -4]
      })
      marker.addTo(zonesLayer)
    }

    const reportsLayer = L.layerGroup().addTo(map)

    mapRef.current = map
    zonesLayerRef.current = zonesLayer
    reportsLayerRef.current = reportsLayer

    return () => {
      map.remove()
      mapRef.current = null
      zonesLayerRef.current = null
      reportsLayerRef.current = null
    }
  }, [])

  // Toggle campus reference modules visibility.
  useEffect(() => {
    const map = mapRef.current
    const zonesLayer = zonesLayerRef.current
    if (!map || !zonesLayer) return
    if (showModules) {
      if (!map.hasLayer(zonesLayer)) zonesLayer.addTo(map)
    } else if (map.hasLayer(zonesLayer)) {
      map.removeLayer(zonesLayer)
    }
  }, [showModules])

  // Render report markers whenever the filtered report set changes.
  useEffect(() => {
    const reportsLayer = reportsLayerRef.current
    const map = mapRef.current
    if (!reportsLayer || !map) return

    reportsLayer.clearLayers()

    for (const report of geoReports) {
      const fillColor = STATUS_HEX[report.status] ?? '#475569'
      const marker = L.circleMarker([report.latitude, report.longitude], {
        radius: 9,
        color: '#ffffff',
        weight: 2.5,
        fillColor,
        fillOpacity: 0.94
      })

      marker.bindPopup(() =>
        buildPopupElement(report, (selected) => {
          onSelectRef.current?.(selected)
        })
      )

      marker.addTo(reportsLayer)
    }
  }, [geoReports])

  const handleCenterCampus = () => {
    mapRef.current?.setView(
      [UAGRM_CAMPUS_CENTER.latitude, UAGRM_CAMPUS_CENTER.longitude],
      16,
      { animate: true }
    )
  }

  const handleFitReports = () => {
    const map = mapRef.current
    if (!map || geoReports.length === 0) {
      handleCenterCampus()
      return
    }
    const bounds = L.latLngBounds(
      geoReports.map((r) => [r.latitude, r.longitude] as [number, number])
    )
    map.fitBounds(bounds.pad(0.2), { maxZoom: 17, animate: true })
  }

  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
          <h3 className="font-display text-sm font-bold text-on-surface">
            Mapa georreferenciado del campus
          </h3>
          <span className="rounded-full bg-primary/10 px-2 py-0.5 font-mono text-[11px] font-bold text-primary">
            {geoReports.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowModules((prev) => !prev)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
              showModules
                ? 'border-primary/30 bg-primary/5 text-primary'
                : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            Módulos
          </button>
          <button
            type="button"
            onClick={handleCenterCampus}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors hover:border-primary/40 hover:text-primary"
          >
            <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
            UAGRM
          </button>
          {geoReports.length > 0 && (
            <button
              type="button"
              onClick={handleFitReports}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors hover:border-primary/40 hover:text-primary"
            >
              Ajustar vista
            </button>
          )}
        </div>
      </div>

      <div className={`relative w-full ${heightClassName}`}>
        <div ref={containerRef} className="z-0 h-full w-full" />
        {geoReports.length === 0 && (
          <div className="pointer-events-none absolute bottom-3 left-3 z-[400] max-w-xs rounded-xl border border-slate-200/90 bg-white/95 px-3.5 py-2.5 shadow-sm backdrop-blur-xs">
            <p className="text-xs font-bold text-slate-800">
              Sin reportes geolocalizados en esta vista
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Los pines aparecerán aquí por color de estado en cuanto ingresen reportes.
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-slate-200 bg-surface px-4 py-2.5 text-[11px] font-semibold text-slate-600">
        {LEGEND_ITEMS.map((item) => (
          <span key={item.status} className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full ring-2 ring-white"
              style={{ backgroundColor: item.color }}
            />
            {item.label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5 text-primary">
          <span className="h-2.5 w-2.5 rounded-full border-2 border-primary bg-white" />
          Módulo UAGRM
        </span>
      </div>
    </div>
  )
}
