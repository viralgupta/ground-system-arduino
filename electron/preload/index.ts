import { ipcRenderer, contextBridge } from 'electron'
import { SerialPort } from 'serialport';
import { ReadlineParser } from '@serialport/parser-readline';
import excelJS from 'exceljs';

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

let serialport: SerialPort;
let data: Data[] = [];

const getPorts = async () => {
  const ports = await SerialPort.list()
  const pathlists = ports.map(port => port.path)
  return {
    ports: pathlists
  }
}

const writePort = async (data: string) => {
  if (serialport) {
    serialport.write(data);
    return { message: 'Data written to the device', success: true }
} else {
    return { message: 'No device connected', success: false }
}
}

const saveData = async () => {
  const path: string = await ipcRenderer.invoke('dialog:openSave')
  if (!path) {
    return { message: 'File Saving Canceled!', success: false, path: null }
  }

  const workbook = new excelJS.Workbook();
  const worksheet = workbook.addWorksheet("data");
  worksheet.columns = [
      { header: "Time Stamp", key: "time", width: 25 },
      { header: "Packet Count", key: "packet_count", width: 15 },
      { header: "Rocket ID", key: "rocket_id", width: 15 },
      { header: "Altitude (m)", key: "altitude", width: 15 },
      { header: "Latitude", key: "latitude", width: 15 },
      { header: "Longitude", key: "longitude", width: 15 },
      { header: "GPS Altitude (m)", key: "gps_altitude", width: 15 },
      { header: "Satellites", key: "sats", width: 15 },
      { header: "Acceleration-X (m/s²)", key: "acceleration_x", width: 15 },
      { header: "Acceleration-Y (m/s²)", key: "acceleration_y", width: 15 },
      { header: "Acceleration-Z (m/s²)", key: "acceleration_z", width: 15 },
      { header: "Gyro-X (rad/s)", key: "gyro_x", width: 15 },
      { header: "Gyro-Y (rad/s)", key: "gyro_y", width: 15 },
      { header: "Gyro-Z (rad/s)", key: "gyro_z", width: 15 },
      { header: "Flight State", key: "flight_state", width: 15 },
  ];

  data.forEach((data) => {
    worksheet.addRow({ ...data }); 
  });

  try {
    await workbook.xlsx.writeFile(path);
    return { message: 'Data saved successfully', success: true, path: path };
  } catch (error) {
    return { message: `Error saving data`, success: false, path: null };
  }
}

const getStream = async (port: string) => {
  const connectToDevice = () => {
    SerialPort.list().then(ports => {
        const matchingPort = ports.find(p => p.path === port);

        if (matchingPort) {
            serialport = new SerialPort({
                baudRate: 9600,
                path: matchingPort.path
            });

            const parser = serialport.pipe(new ReadlineParser({ delimiter: '\r\n' }));
            
            // Variables to track multi-line telemetry data
            let isCollectingData = false;
            let currentTelemetry: Record<string, string | number> = {};
            
            parser.on('data', (line) => {
              // Check for start line
              if (line.trim().startsWith('====== Telemetry Received ======')) {
                isCollectingData = true;
                currentTelemetry = {}; // Reset current data
                return;
              }
              
              // Check for end line
              if (line.trim().startsWith('=================================')) {
                isCollectingData = false;
                
                // Process the collected data only if we have the required fields
                if (Object.keys(currentTelemetry).length > 0) {
                  const timestamp = new Date().toLocaleTimeString();
                  
                  // Extract values with default values if not present
                  const packetCount = currentTelemetry.packetCounter || 0;
                  const rocketId = currentTelemetry.rocketId || 0;
                  const altitude = currentTelemetry.altitude || 0;
                  const latitude = currentTelemetry.latitude || 0;
                  const longitude = currentTelemetry.longitude || 0;
                  const gpsAltitude = currentTelemetry.gpsAltitude || 0;
                  const satellites = currentTelemetry.satellites || 0;
                  const gyroX = currentTelemetry.gyroX || 0;
                  const gyroY = currentTelemetry.gyroY || 0;
                  const gyroZ = currentTelemetry.gyroZ || 0;
                  const accelX = currentTelemetry.accelX || 0;
                  const accelY = currentTelemetry.accelY || 0;
                  const accelZ = currentTelemetry.accelZ || 0;
                  const flightState = currentTelemetry.flightState || 0;
                  
                  // Create a data object compatible with the existing structure
                  const newData = {
                    time: timestamp,
                    packet_count: Number(packetCount),
                    rocket_id: Number(rocketId),
                    altitude: Number(altitude),
                    latitude: (Number(latitude)/10000000),
                    longitude: (Number(longitude)/10000000),
                    gps_altitude: Number(gpsAltitude),
                    sats: Number(satellites),
                    acceleration_x: Number(accelX),
                    acceleration_y: Number(accelY),
                    acceleration_z: Number(accelZ),
                    gyro_x: Number(gyroX),
                    gyro_y: Number(gyroY),
                    gyro_z: Number(gyroZ),
                    flight_state: Number(flightState),
                  };

                  data = [...data, newData];
                  
                  window.postMessage("fetch-data", "*");
                }
                return;
              }
              
              // Process data lines when in collection mode
              if (isCollectingData) {
                // Parse different data lines
                if (line.includes('PacketCounter:')) {
                  const match = line.match(/PacketCounter:\s*(\d+)/);
                  if (match) {
                    currentTelemetry.packetCounter = parseInt(match[1]);
                  }
                } else if (line.includes('Rocket ID:')) {
                  const match = line.match(/Rocket ID:\s*(\d+)/);
                  if (match) {
                    currentTelemetry.rocketId = parseInt(match[1]);
                  }
                } else if (line.includes('AGL (m):')) {
                  const match = line.match(/AGL \(m\):\s*([\d.-]+)/);
                  if (match) {
                    currentTelemetry.altitude = parseFloat(match[1]);
                  }
                } else if (line.includes('GPS Lat (raw int32):')) {
                  const match = line.match(/GPS Lat \(raw int32\):\s*([\d.-]+)/);
                  if (match) {
                    currentTelemetry.latitude = parseFloat(match[1]);
                  }
                } else if (line.includes('GPS Lon (raw int32):')) {
                  const match = line.match(/GPS Lon \(raw int32\):\s*([\d.-]+)/);
                  if (match) {
                    currentTelemetry.longitude = parseFloat(match[1]);
                  }
                } else if (line.includes('GPS Alt (raw int32 mm?):')) {
                  const match = line.match(/GPS Alt \(raw int32 mm\?\):\s*([\d.-]+)/);
                  if (match) {
                    currentTelemetry.gpsAltitude = parseFloat(match[1]) / 1000; // Convert mm to meters
                  }
                } else if (line.includes('Satellites:')) {
                  const match = line.match(/Satellites:\s*(\d+)/);
                  if (match) {
                    currentTelemetry.satellites = parseInt(match[1]);
                  }
                } else if (line.includes('Gyro (rad/s?):')) {
                  const match = line.match(/Gyro \(rad\/s\?\):\s*([\d.-]+),\s*([\d.-]+),\s*([\d.-]+)/);
                  if (match) {
                    currentTelemetry.gyroX = parseFloat(match[1]);
                    currentTelemetry.gyroY = parseFloat(match[2]);
                    currentTelemetry.gyroZ = parseFloat(match[3]);
                  }
                } else if (line.includes('Accel (m/s^2):')) {
                  const match = line.match(/Accel \(m\/s\^2\):\s*([\d.-]+),\s*([\d.-]+),\s*([\d.-]+)/);
                  if (match) {
                    currentTelemetry.accelX = parseFloat(match[1]);
                    currentTelemetry.accelY = parseFloat(match[2]);
                    currentTelemetry.accelZ = parseFloat(match[3]);
                  }
                } else if (line.includes('Flight State:')) {
                  const match = line.match(/Flight State:\s*(\d+)/);
                  if (match) {
                    currentTelemetry.flightState = parseInt(match[1]);
                  }
                }
              }
            });

            serialport.on('error', (err) => { 
              window.postMessage("serialport-error", "*");
            })

            serialport.on('close', () => {
              window.postMessage("serialport-close", "*");
            })

        } else {
            setTimeout(connectToDevice, 1000);
        }
    });
  };

  connectToDevice();
}

const closeStream = async () => {
  if (serialport) {
    serialport.close();
  }
}

const getData = () => {
  return data;
}

const flushData = () => {
  data = [];
}

const showSavedFile = (path: string) => {
  ipcRenderer.send("shell:showInFolder", path);
}

ipcRenderer.on("close-port", () => {
  if (serialport) {
    serialport.close();
    return;
  }
})

contextBridge.exposeInMainWorld("backend", {
  getPorts,
  writePort,
  saveData,
  getStream,
  flushData,
  closeStream,
  getData,
  showSavedFile
})

// --------- Preload scripts loading ---------
function domReady(condition: DocumentReadyState[] = ['complete', 'interactive']) {
  return new Promise(resolve => {
    if (condition.includes(document.readyState)) {
      resolve(true)
    } else {
      document.addEventListener('readystatechange', () => {
        if (condition.includes(document.readyState)) {
          resolve(true)
        }
      })
    }
  })
}

const safeDOM = {
  append(parent: HTMLElement, child: HTMLElement) {
    if (!Array.from(parent.children).find(e => e === child)) {
      return parent.appendChild(child)
    }
  },
  remove(parent: HTMLElement, child: HTMLElement) {
    if (Array.from(parent.children).find(e => e === child)) {
      return parent.removeChild(child)
    }
  },
}

function useLoading() {
  const className = `loaders-css__square-spin`
  const styleContent = `
@keyframes square-spin {
  25% { transform: perspective(100px) rotateX(180deg) rotateY(0); }
  50% { transform: perspective(100px) rotateX(180deg) rotateY(180deg); }
  75% { transform: perspective(100px) rotateX(0) rotateY(180deg); }
  100% { transform: perspective(100px) rotateX(0) rotateY(0); }
}
.${className} > div {
  animation-fill-mode: both;
  width: 50px;
  height: 50px;
  background: #fff;
  animation: square-spin 3s 0s cubic-bezier(0.09, 0.57, 0.49, 0.9) infinite;
}
.app-loading-wrap {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #282c34;
  z-index: 9;
}
    `
  const oStyle = document.createElement('style')
  const oDiv = document.createElement('div')

  oStyle.id = 'app-loading-style'
  oStyle.innerHTML = styleContent
  oDiv.className = 'app-loading-wrap'
  oDiv.innerHTML = `<div class="${className}"><div></div></div>`

  return {
    appendLoading() {
      safeDOM.append(document.head, oStyle)
      safeDOM.append(document.body, oDiv)
    },
    removeLoading() {
      safeDOM.remove(document.head, oStyle)
      safeDOM.remove(document.body, oDiv)
    },
  }
}

// ----------------------------------------------------------------------

const { appendLoading, removeLoading } = useLoading()
domReady().then(appendLoading)
  

window.onmessage = (ev) => {
  ev.data.payload === 'removeLoading' && removeLoading()
}