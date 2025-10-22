import { cn } from "@/lib/utils";
import { LatLngExpression } from "leaflet";
import PinLogo from 'pin.png'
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
  data: LatLngExpression[];
};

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
        style={{ zIndex: 1000 }}
      >
        <span className="text-white font-bold font-mono">{name}</span>
      </div>
      <MapContainer
        center={[26.719936, 84.30434]}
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
        <Marker
          position={{
            lat: 26.719936,
            lng: 84.30434,
          }}
        />
        <Polyline positions={data} color="blue">
          <Popup>{data.slice(-1)[0].toString()}</Popup>
        </Polyline>
      </MapContainer>
    </div>
  );
};

export default TrailMap;
