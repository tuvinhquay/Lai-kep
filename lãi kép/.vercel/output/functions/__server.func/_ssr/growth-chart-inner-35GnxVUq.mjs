import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { n as formatVnd } from "./routes-BX5My39B.mjs";
import { a as CartesianGrid, i as Area, n as YAxis, o as ResponsiveContainer, r as XAxis, s as Tooltip, t as AreaChart } from "../_libs/recharts+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/growth-chart-inner-35GnxVUq.js
var import_jsx_runtime = require_jsx_runtime();
function axisVnd(value) {
	if (value >= 1e9) return `${Math.round(value / 1e9)} tỷ`;
	if (value >= 1e6) return `${Math.round(value / 1e6)} tr`;
	if (value >= 1e3) return `${Math.round(value / 1e3)} nghìn`;
	return String(Math.round(value));
}
function GrowthChartInner({ points, showPlan }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, {
		width: "100%",
		height: "100%",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AreaChart, {
			data: points,
			margin: {
				top: 8,
				right: 8,
				left: 0,
				bottom: 0
			},
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
					stroke: "var(--color-border)",
					vertical: false
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
					dataKey: "label",
					tick: {
						fill: "var(--color-muted)",
						fontSize: 12
					},
					tickLine: false,
					axisLine: false,
					interval: "preserveStartEnd"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
					tickFormatter: axisVnd,
					tick: {
						fill: "var(--color-muted)",
						fontSize: 12
					},
					tickLine: false,
					axisLine: false,
					width: 56
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, {
					formatter: (value, name) => [formatVnd(Number(value ?? 0)), name === "ifRegular" ? "Nếu gửi đủ" : "Tiền đã ghi"],
					labelFormatter: (_label, payload) => {
						const key = payload?.[0]?.payload?.key;
						return typeof key === "string" ? key.split("-").reverse().join("/") : "";
					}
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Area, {
					type: "monotone",
					dataKey: "recorded",
					name: "recorded",
					stroke: "var(--color-accent)",
					fill: "var(--color-accent)",
					fillOpacity: .12,
					strokeWidth: 2,
					dot: false
				}),
				showPlan ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Area, {
					type: "monotone",
					dataKey: "ifRegular",
					name: "ifRegular",
					stroke: "var(--color-positive)",
					fill: "transparent",
					strokeWidth: 2,
					strokeDasharray: "4 4",
					dot: false
				}) : null
			]
		})
	});
}
//#endregion
export { GrowthChartInner };
