import React, { useEffect } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";

// Ensure L is on window before importing Leaflet plugins
if (typeof window !== "undefined") {
  (window as any).L = L;
}
import "leaflet.markercluster";
import { SpatialPointItem } from "../../types/analytics";

interface MarkerClusterLayerProps {
  points: SpatialPointItem[];
}

export const MarkerClusterLayer: React.FC<MarkerClusterLayerProps> = ({ points }) => {
  const map = useMap();

  useEffect(() => {
    if (!map) return;

    // Create MarkerClusterGroup with custom teal/amber/rose theme
    const clusterGroup = (L as any).markerClusterGroup({
      chunkedLoading: true,
      showCoverageOnHover: false,
      maxClusterRadius: 50,
      spiderfyOnMaxZoom: true,
      zoomToBoundsOnClick: true,
      disableClusteringAtZoom: 16,
      iconCreateFunction: (cluster: any) => {
        const count = cluster.getChildCount();
        let clusterClass = "cluster-teal";
        if (count >= 100) {
          clusterClass = "cluster-rose";
        } else if (count >= 20) {
          clusterClass = "cluster-amber";
        }

        return L.divIcon({
          html: `<div class="cluster-badge ${clusterClass}"><span>${count.toLocaleString()}</span></div>`,
          className: "urbanpulse-cluster-icon",
          iconSize: L.point(40, 40),
          iconAnchor: L.point(20, 20),
        });
      },
    });

    // Populate cluster group with individual markers
    points.forEach((pt) => {
      const isInjury = pt.injury_occurred;
      const isUnrecorded = pt.injuries_total === null || pt.injuries_total === undefined;
      const marker = L.circleMarker([pt.lat, pt.lon], {
        radius: isInjury ? 5.5 : 4,
        color: isInjury ? "#BE123C" : isUnrecorded ? "#475569" : "#0F766E",
        fillColor: isInjury ? "#E11D48" : isUnrecorded ? "#94A3B8" : "#14B8A6",
        fillOpacity: 0.85,
        weight: isInjury ? 1.5 : 1,
      });

      const dateStr = pt.crash_date || pt.date || "Unknown";
      let injuryHtml = "";
      if (pt.injuries_total !== null && pt.injuries_total !== undefined) {
        if (pt.injuries_total > 0) {
          injuryHtml = `<span class="text-rose-600 font-bold">${pt.injuries_total} reported (Injury)</span>`;
        } else {
          injuryHtml = `<span class="text-slate-600 font-medium">0 reported (No injuries)</span>`;
        }
      } else {
        injuryHtml = `<span class="text-amber-600 font-medium">Unrecorded / Not reported</span>`;
      }

      const popupHtml = `
        <div class="text-xs font-sans">
          <div class="font-bold text-slate-900 text-sm mb-1">${pt.first_crash_type}</div>
          <div class="space-y-1 text-slate-700">
            <div><strong>Date:</strong> ${dateStr}</div>
            <div><strong>Injuries:</strong> ${injuryHtml}</div>
            ${pt.posted_speed_limit !== null && pt.posted_speed_limit !== undefined ? `<div><strong>Speed Limit:</strong> ${pt.posted_speed_limit} mph</div>` : ""}
            ${pt.weather_condition ? `<div><strong>Weather:</strong> ${pt.weather_condition}</div>` : ""}
            ${pt.lighting_condition ? `<div><strong>Lighting:</strong> ${pt.lighting_condition}</div>` : ""}
            <div class="text-[10px] text-slate-400 pt-1 border-t border-slate-100" title="${pt.id}">ID: ${pt.id.length > 20 ? pt.id.substring(0, 20) + "..." : pt.id}</div>
          </div>
        </div>
      `;
      marker.bindPopup(popupHtml);
      clusterGroup.addLayer(marker);
    });

    map.addLayer(clusterGroup);

    return () => {
      map.removeLayer(clusterGroup);
    };
  }, [map, points]);

  return null;
};
