import { useEffect, useState } from "react";
import Chart from "@/components/Chart";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import TrailMap, { LaunchPadLatLong } from "./components/Map";

function App() {
  const [connected, setConnected] = useState(false);
  const [canexport, setCanexport] = useState(false);
  const [ports, setPorts] = useState<string[]>([]);
  const [port, setPort] = useState<null | string>(null);
  const [writedata, setWritedata] = useState("");
  const [data, setData] = useState([
    {
      time: "00:00:00",
      packet_count: 0,
      rocket_id: 0,
      altitude: 0,
      latitude: LaunchPadLatLong.lat,
      longitude: LaunchPadLatLong.lng,
      gps_altitude: 0,
      sats: 0,
      acceleration_x: 0,
      acceleration_y: 0,
      acceleration_z: 0,
      gyro_x: 0,
      gyro_y: 0,
      gyro_z: 0,
      flight_state: 0,
    },
  ]);

  const getPorts = async () => {
    const response: { ports: string[] } = await window.backend.getPorts();
    setPorts(response.ports);
  };

  const getDataStream = async (port: string) => {
    window.backend.getStream(port);

    window.addEventListener("beforeunload", async () => {
      window.backend.closeStream();
      setConnected(false);
    });
  };

  const exportData = async () => {
    const response = await window.backend.saveData();
    response.success
      ? toast(response.message, {
          action: {
            label: "Show",
            onClick: () => window.backend.showSavedFile(response.path),
          },
        })
      : toast.error(response.message);
  };

  const postData = async () => {
    const response = await window.backend.writePort(writedata);
    response.success
      ? toast.success(response.message)
      : toast.error(response.message);
  };

  useEffect(() => {
    const selectElement = document.getElementById("ports") as HTMLSelectElement;
    selectElement.addEventListener("mouseenter", function () {
      getPorts();
    });
    selectElement.addEventListener("focus", function () {
      getPorts();
    });
    selectElement.addEventListener("blur", function () {
      getPorts();
    });
    selectElement.addEventListener("change", function () {
      if (selectElement.value !== "Select Port") {
        getDataStream(selectElement.value);
        setPort(selectElement.value);
      }
      selectElement.blur();
    });
    // eslint-disable-next-line
  }, []);

  useEffect(() => {
    window.addEventListener("message", (event) => {
      if (event.source === window) {
        if (event.data === "fetch-data") {
          setData(window.backend.getData());
          setCanexport(false);
          setConnected(true);
        } else if (
          event.data === "serialport-close" ||
          event.data === "serialport-error"
        ) {
          setCanexport(true);
          setConnected(false);
          getPorts();
        }
      }
    });
  }, []);

  return (
    <>
      <Toaster />
      <div className="bg-black h-20 text-white text-3xl px-10 font-mono flex items-center justify-between">
        <span className="flex">
          <img
            src="tt.png"
            alt="Thrust Tech logo"
            className="h-10 rounded-lg"
          />
          &nbsp;Thrust&nbsp;Tech&nbsp;India
        </span>
        <div className="flex">
          {connected && (
            <div className={`px-5 text-green-600`}>Connected&nbsp;●</div>
          )}
          {!connected && (
            <div className={`px-5 text-red-600`}>
              Waiting&nbsp;for&nbsp;data...
            </div>
          )}
          <select
            id="ports"
            className="bg-gray-50 border border-gray-300 text-gray-900 mr-2 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
          >
            <option value="">Select Port</option>
            {ports.map((port) => (
              <option key={port} value={port}>
                {port}
              </option>
            ))}
          </select>
            <button
            onClick={() => {
              window.backend.flushData();
              setData([]);
            }}
            disabled={!connected}
            className="bg-gray-500 text-base p-2 rounded-md me-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-gray-200 cursor-pointer"
            >
            Flush&nbsp;Data
            </button>
            <button
            onClick={window.backend.closeStream}
            disabled={!connected}
            className="bg-red-600 text-base p-2 rounded-md mr-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-red-300 cursor-pointer"
            >
            Close&nbsp;Stream
            </button>
          <button
            onClick={exportData}
            disabled={!canexport}
            className="bg-green-600 text-base p-2 rounded-md mr-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:bg-green-300 cursor-pointer"
          >
            Export
          </button>
          <Dialog>
            <DialogTrigger
              disabled={!connected}
              className="text-base border rounded-md px-2 bg-yellow-400 disabled:opacity-50 disabled:cursor-default"
            >
              Write&nbsp;Data
            </DialogTrigger>
            <DialogContent className="z-[1001]">
              <DialogHeader className="font-bold">
                Write data to {port}
              </DialogHeader>
              <DialogDescription className="flex gap-4">
                <Input
                  type="text"
                  onChange={(e) => setWritedata(e.target.value)}
                />
                <Button
                  onClick={postData}
                  disabled={!(writedata.length > 0) || !connected}
                >
                  POST
                </Button>
              </DialogDescription>
            </DialogContent>
          </Dialog>
        </div>
      </div>
      <div className="flex flex-wrap justify-center bg-gray-900 absolute p-2 lg:p-5 gap-10 lg:overflow-hidden w-full">
        <div className="flex justify-between gap-4 w-full">
          <Chart
            name={"Altitude (m)"}
            data={data.map((item) => ({ uv: item.altitude }))}
            domainLeft={"auto"}
            domainRight={"auto"}
            className="w-full"
          />
          <TrailMap
            name={"GPS Location"}
            className="w-full"
            data={data.map((item) => ({ lat: item.latitude, lng: item.longitude }))}
          />
        </div>
        <div className="w-full h-screen">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time Stamp</TableHead>
                <TableHead>Packet Count</TableHead>
                <TableHead>Rocket ID</TableHead>
                <TableHead>Altitude (m)</TableHead>
                <TableHead>Latitude</TableHead>
                <TableHead>Longitude</TableHead>
                <TableHead>GPS Alt (m)</TableHead>
                <TableHead>Satellites</TableHead>
                <TableHead>X-Accel (m/s²)</TableHead>
                <TableHead>Y-Accel (m/s²)</TableHead>
                <TableHead>Z-Accel (m/s²)</TableHead>
                <TableHead>X-Gyro (rad/s)</TableHead>
                <TableHead>Y-Gyro (rad/s)</TableHead>
                <TableHead>Z-Gyro (rad/s)</TableHead>
                <TableHead>Flight State</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="text-white text-center">
              {data.slice(-10).reverse().map((data, index) => (
                <TableRow key={index}>
                  <TableCell>{data.time}</TableCell>
                  <TableCell>{data.packet_count}</TableCell>
                  <TableCell>{data.rocket_id}</TableCell>
                  <TableCell>{data.altitude}</TableCell>
                  <TableCell>{data.latitude}</TableCell>
                  <TableCell>{data.longitude}</TableCell>
                  <TableCell>{data.gps_altitude}</TableCell>
                  <TableCell>{data.sats}</TableCell>
                  <TableCell>{data.acceleration_x}</TableCell>
                  <TableCell>{data.acceleration_y}</TableCell>
                  <TableCell>{data.acceleration_z}</TableCell>
                  <TableCell>{data.gyro_x}</TableCell>
                  <TableCell>{data.gyro_y}</TableCell>
                  <TableCell>{data.gyro_z}</TableCell>
                  <TableCell>{data.flight_state}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </>
  );
}

export default App;
