/// <reference types="vite/client" />

interface Data {
  time: string;
  packet_count: number;
  rocket_id: number;
  altitude: number;
  latitude: number;
  longitude: number;
  gps_altitude: number;
  sats: number;
  acceleration_x: number;
  acceleration_y: number;
  acceleration_z: number;
  gyro_x: number;
  gyro_y: number;
  gyro_z: number;
  flight_state: number;
}
interface Window {
  // expose in the `electron/preload/index.ts`
  // ipcRenderer: import('electron').IpcRenderer
  backend: {
    getPorts: () => Promise<{
      ports: string[];
    }>;
    writePort: (data: string) => Promise<{
      message: string;
      success: boolean;
    }>;
    saveData: () => Promise<{
      message: string;
      success: boolean;
      path: string;
    }>;
    getStream: (port: string) => Promise<void>;
    flushData: () => void;
    closeStream: () => void;
    getData: () => Data[];
    showSavedFile: (path: string) => void;
  };
}
