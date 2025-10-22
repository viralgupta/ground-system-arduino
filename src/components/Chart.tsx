import { cn } from "@/lib/utils";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

type props = {
  name: string;
  domainLeft?: any;
  domainRight?: any;
  data: { uv: number }[];
  className?: string;
};

const Chart = ({ name, data, domainLeft, domainRight, className }: props) => {
  return (
    <div
      className={cn(
        "outline outline-white p-2 rounded-md aspect-video overflow-hidden",
        className
      )}
    >
      <div className="flex justify-between">
        <span className="text-white font-bold font-mono">{name}</span>
      </div>
      <ResponsiveContainer width="100%" >
        <LineChart
          style={{
            width: "100%",
            maxWidth: "700px",
            maxHeight: "70vh",
            aspectRatio: 1.618,
          }}
          data={data}
          className="mt-2"
        >
          <Line
            type="monotone"
            dataKey="uv"
            stroke="#8884d8"
            isAnimationActive={false}
          />
          <XAxis className="hey" />
          {!domainRight && <YAxis className="hey" />}
          {domainRight && <YAxis domain={[domainLeft, domainRight]} />}
          <Tooltip
            contentStyle={{
              backgroundColor: "rgba(255, 255, 255, 0.1)",
              backdropFilter: "blur(4px)",
              color: "black",
              borderRadius: "5px",
              aspectRatio: 4 / 1,
            }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default Chart;
