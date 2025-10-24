import { cn } from "@/lib/utils";
import { LatLngLiteral } from "leaflet";
import PinLogo from "pin.png";
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  ZoomControl,
} from "react-leaflet";

type props = {
  name: string;
  className?: string;
  data: LatLngLiteral[];
};

export const LaunchPadLatLong: LatLngLiteral = { lat: 26.719936, lng: 84.30434 };

const TrailMap = ({ name, className, data = [] }: props) => {
  return (
    <div
      className={cn(
        "outline outline-white rounded-md aspect-video overflow-hidden relative",
        className
      )}
    >
      <div
        className="flex justify-between absolute top-2 left-2"
        style={{ zIndex: 401 }}
      >
        <span className="text-white font-bold font-mono">{name}</span>
      </div>
      <MapContainer
        center={LaunchPadLatLong}
        zoom={15}
        maxZoom={18}
        style={{ height: "100%" }}
        zoomControl={false}
      >
        <TileLayer
          url="https://{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}"
          attribution="&copy; Google Maps"
          maxZoom={20}
          subdomains={["mt0", "mt1", "mt2", "mt3"]}
        />
        <ZoomControl position="bottomright" />
        <Marker position={data.slice(-1)[0] ?? LaunchPadLatLong}>
          <Popup>{`Lat: ${data.slice(-1)[0]?.lat ?? LaunchPadLatLong.lat} Lng: ${data.slice(-1)[0]?.lng ?? LaunchPadLatLong.lng}`}</Popup>
        </Marker>
        <Polyline positions={data} color="red" />
      </MapContainer>
    </div>
  );
};

export default TrailMap;
