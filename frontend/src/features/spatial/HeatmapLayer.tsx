import React, { useEffect } from "react";
import { useMap } from "react-leaflet";
import L from "leaflet";

// Ensure L is on window before importing Leaflet plugins
if (typeof window !== "undefined") {
  (window as any).L = L;
}
import "leaflet.heat";
import { SpatialPointItem } from "../../types/analytics";

interface HeatmapLayerProps {
  points: SpatialPointItem[];
}

export const HeatmapLayer: React.FC<HeatmapLayerProps> = ({ points }) => {
  const map = useMap();

  useEffect(() => {
    if (!map || !points.length) return;

    // Genuine spatial crash points with observed severity weighting
    // (injury-involved crashes have full 1.0 weight, non-injury 0.6 weight)
    const heatData: [number, number, number][] = points.map((p) => [
      p.lat,
      p.lon,
      p.injury_occurred ? 1.0 : 0.6,
    ]);

    // Create genuine Leaflet heat layer
    const heatLayer = (L as any).heatLayer(heatData, {
      radius: 20,
      blur: 15,
      maxZoom: 15,
      minOpacity: 0.35,
      gradient: {
        0.2: "#0D9488", // teal-600 (low frequency)
        0.4: "#14B8A6", // teal-500
        0.6: "#F59E0B", // amber-500 (moderate concentration)
        0.8: "#EA580C", // orange-600
        1.0: "#BE123C", // rose-700 (high density corridor)
      },
    });

    heatLayer.addTo(map);

    return () => {
      map.removeLayer(heatLayer);
    };
  }, [map, points]);

  return null;
};
