import { i as __toESM } from "../_runtime.mjs";
import { n as require_react } from "../_libs/@radix-ui/react-compose-refs+[...].mjs";
import { n as require_jsx_runtime } from "../_libs/radix-ui__react-context+react.mjs";
import { i as addMonths, n as format, r as differenceInCalendarDays, t as vi } from "../_libs/date-fns.mjs";
import { a as Bell, i as Landmark, r as Plus, t as X } from "../_libs/lucide-react.mjs";
import { n as persist, r as create, t as createJSONStorage } from "../_libs/zustand.mjs";
import { a as DialogOverlay, i as DialogDescription, l as Slot, n as DialogClose, o as DialogPortal, r as DialogContent, s as DialogTitle, t as Dialog$1 } from "../_libs/@radix-ui/react-dialog+[...].mjs";
import { n as clsx, t as cva } from "../_libs/class-variance-authority+clsx.mjs";
import { t as twMerge } from "../_libs/tailwind-merge.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-BX5My39B.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var __defProp = Object.defineProperty;
var __exportAll = (all, no_symbols) => {
	let target = {};
	for (var name in all) __defProp(target, name, {
		get: all[name],
		enumerable: true
	});
	if (!no_symbols) __defProp(target, Symbol.toStringTag, { value: "Module" });
	return target;
};
var vnd = new Intl.NumberFormat("vi-VN", {
	style: "currency",
	currency: "VND",
	maximumFractionDigits: 0
});
var percent = new Intl.NumberFormat("vi-VN", {
	minimumFractionDigits: 0,
	maximumFractionDigits: 2
});
function formatVnd(value) {
	return vnd.format(Math.round(value));
}
function formatPercent(value) {
	return `${percent.format(value)}%/năm`;
}
function formatVietnameseDate(date) {
	const raw = format(date, "EEEE, d 'tháng' M 'năm' yyyy", { locale: vi });
	return raw.charAt(0).toUpperCase() + raw.slice(1);
}
function startOfDay(date) {
	return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}
function formatDay(date) {
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function parseDay(iso) {
	const [y, m, d] = iso.split("-").map(Number);
	return new Date(y, (m || 1) - 1, d || 1);
}
/** Tiền Việt: 2.000.000, 2,000,000 hoặc 2000000. */
function parseVnd(input) {
	const trimmed = input.trim().replace(/\s/g, "").replace(/đ|vnd/gi, "");
	if (!trimmed) return null;
	const digits = trimmed.replace(/\./g, "").replace(/,/g, "");
	if (!/^\d+$/.test(digits)) return null;
	const value = Number(digits);
	if (!Number.isFinite(value) || value < 0 || value > 0x38d7ea4c68000) return null;
	return value;
}
/** Lãi suất %/năm. Dấu phẩy hoặc chấm đều được. */
function parsePercent(input) {
	const trimmed = input.trim().replace("%", "").replace(/\s/g, "").replace(",", ".");
	if (!/^\d+(\.\d+)?$/.test(trimmed)) return null;
	const value = Number(trimmed);
	if (!Number.isFinite(value) || value < 0 || value > 30) return null;
	return value;
}
var RATE_AS_OF = "2026-11-30";
var RATE_SOURCE = "Lãi gửi online, trả cuối kỳ, cùng nguồn ngày 30/11/2026. Xếp theo kỳ 12 tháng. Không lấy mức khuyến mại kèm điều kiện (ví dụ một số bảng ghi PVcomBank tới 9%/năm ở kỳ 12–13 tháng). Hãy đối chiếu trên app ngân hàng trước khi gửi — lãi thực tế còn tùy số tiền và kênh gửi.";
/** Bảy ngân hàng có lãi kỳ 12 tháng cao và đủ số kỳ 6 tháng cùng ngày. */
var TOP_BANKS = [
	{
		id: "mbv",
		name: "MBV",
		fullName: "Ngân hàng TNHH MTV Việt Nam Hiện Đại",
		rate6: 6.5,
		rate12: 7,
		note: "Cao nhất kỳ 12 tháng trong nhóm đã đối chiếu. Hôm 30/11 không đổi so với hôm trước."
	},
	{
		id: "lpbank",
		name: "LPBank",
		fullName: "Ngân hàng TMCP Lộc Phát Việt Nam",
		rate6: 6.5,
		rate12: 6.7,
		note: "Lãi 6 tháng và 12 tháng sát nhau."
	},
	{
		id: "saigonbank",
		name: "Saigonbank",
		fullName: "Ngân hàng TMCP Sài Gòn Công Thương",
		rate6: 6.4,
		rate12: 6.7,
		note: "Cùng nhóm đầu kỳ 12 tháng, hôm 30/11 không đổi."
	},
	{
		id: "vpbank",
		name: "VPBank",
		fullName: "Ngân hàng TMCP Việt Nam Thịnh Vượng",
		rate6: 6.5,
		rate12: 6.6,
		note: "Ngân hàng lớn, lãi 6 tháng và 12 tháng gần bằng nhau."
	},
	{
		id: "bacabank",
		name: "Bắc Á Bank",
		fullName: "Ngân hàng TMCP Bắc Á",
		rate6: 6.55,
		rate12: 6.6,
		note: "Biểu lãi đều nhất. Đang cao nhất kỳ 6 tháng."
	},
	{
		id: "sacombank",
		name: "Sacombank",
		fullName: "Ngân hàng TMCP Sài Gòn Thương Tín",
		rate6: 6.3,
		rate12: 6.5,
		note: "Lãi tăng nhẹ khi gửi dài hơn, quy mô lớn."
	},
	{
		id: "mb",
		name: "MB",
		fullName: "Ngân hàng TMCP Quân đội",
		rate6: 4.1,
		rate12: 5.7,
		note: "Kỳ 12 tháng khá trong nhóm ngân hàng lớn. Kỳ 6 tháng thấp hơn rõ, đừng nhìn mỗi một con số."
	}
];
/** Thêm lựa chọn quen thuộc khi tạo sổ. Không nằm trong top 7. */
var MORE_BANKS = [
	{
		id: "techcombank",
		name: "Techcombank",
		fullName: "Ngân hàng TMCP Kỹ Thương Việt Nam",
		rate6: 5.45,
		rate12: 5.65,
		note: "Biểu lãi rất đều giữa 6 và 12 tháng."
	},
	{
		id: "hdbank",
		name: "HDBank",
		fullName: "Ngân hàng TMCP Phát triển TP. Hồ Chí Minh",
		rate6: 5,
		rate12: 5.3,
		note: "Lãi đều, mức trung bình."
	},
	{
		id: "vietcombank",
		name: "Vietcombank",
		fullName: "Ngân hàng TMCP Ngoại thương Việt Nam",
		rate6: 3,
		rate12: 5.4,
		note: "Nhóm Big4. Kỳ dưới 6 tháng thấp vì trần lãi suất."
	},
	{
		id: "bidv",
		name: "BIDV",
		fullName: "Ngân hàng TMCP Đầu tư và Phát triển Việt Nam",
		rate6: 3,
		rate12: 5.4,
		note: "Nhóm Big4, sát Vietcombank ở kỳ 12 tháng."
	},
	{
		id: "vietinbank",
		name: "VietinBank",
		fullName: "Ngân hàng TMCP Công Thương Việt Nam",
		rate6: 3,
		rate12: 5.4,
		note: "Nhóm Big4."
	},
	{
		id: "agribank",
		name: "Agribank",
		fullName: "Ngân hàng Nông nghiệp và Phát triển Nông thôn",
		rate6: 3.5,
		rate12: 5.4,
		note: "Big4, kỳ 6 tháng nhỉnh hơn ba ngân hàng nhà nước còn lại."
	},
	{
		id: "acb",
		name: "ACB",
		fullName: "Ngân hàng TMCP Á Châu",
		rate6: 4,
		rate12: 4.8,
		note: "Mức niêm yết online thấp hơn nhóm dẫn đầu."
	}
];
var CUSTOM_BANK_ID = "khac";
function cloneTopBanks() {
	return TOP_BANKS.map((bank) => ({ ...bank }));
}
var defaultSettings = {
	defaultRate: 6.6,
	reminderDay: 5,
	monthlyTarget: 2e6
};
/**
* Lãi kép hàng tháng.
* Đủ một tháng kể từ ngày gửi thì lãi nhập gốc theo lãi suất năm / 12.
* Ngày lẻ còn lại tính lãi đơn trên số dư mới: gốc × lãi năm × số ngày / 365.
*/
function accrue(principal, annualPercent, from, to) {
	const start = startOfDay(from);
	const end = startOfDay(to);
	if (!(principal > 0) || end.getTime() <= start.getTime()) return {
		balance: principal > 0 ? principal : 0,
		interest: 0,
		fullMonths: 0,
		stubDays: 0
	};
	const monthly = annualPercent / 100 / 12;
	let balance = principal;
	let fullMonths = 0;
	while (fullMonths < 1200) {
		if (addMonths(start, fullMonths + 1).getTime() > end.getTime()) break;
		balance *= 1 + monthly;
		fullMonths += 1;
	}
	const cursor = addMonths(start, fullMonths);
	const stubDays = Math.max(0, differenceInCalendarDays(end, cursor));
	if (stubDays > 0 && annualPercent > 0) balance *= 1 + annualPercent / 100 * (stubDays / 365);
	return {
		balance,
		interest: balance - principal,
		fullMonths,
		stubDays
	};
}
function valueDeposit(deposit, asOf) {
	const from = parseDay(deposit.date);
	const scheduled = startOfDay(from).getTime() > startOfDay(asOf).getTime();
	const accrued = scheduled ? {
		balance: deposit.amount,
		interest: 0,
		fullMonths: 0,
		stubDays: 0
	} : accrue(deposit.amount, deposit.annualRate, from, asOf);
	return {
		...deposit,
		...accrued,
		scheduled
	};
}
function summarize(deposits, asOf) {
	const lines = deposits.map((deposit) => valueDeposit(deposit, asOf)).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
	let deposited = 0;
	let interest = 0;
	let scheduled = 0;
	for (const line of lines) if (line.scheduled) scheduled += line.amount;
	else {
		deposited += line.amount;
		interest += line.interest;
	}
	return {
		deposited,
		interest,
		total: deposited + interest,
		scheduled,
		lines
	};
}
function monthKey(year, month) {
	return `${year}-${month}`;
}
function depositsInMonth(deposits, year, month, asOf) {
	const end = startOfDay(asOf).getTime();
	return deposits.reduce((sum, deposit) => {
		const date = parseDay(deposit.date);
		if (date.getFullYear() !== year || date.getMonth() !== month) return sum;
		if (startOfDay(date).getTime() > end) return sum;
		return sum + deposit.amount;
	}, 0);
}
/** Phần còn thiếu so với mục tiêu, chỉ từ hôm nay trở đi — không bịa các tháng đã qua. */
function plannedTopUps(deposits, settings, today, asOf) {
	if (!(settings.monthlyTarget > 0)) return [];
	const start = startOfDay(today);
	const end = startOfDay(asOf);
	const extras = [];
	let year = start.getFullYear();
	let month = start.getMonth();
	for (let guard = 0; guard < 240; guard += 1) {
		if (new Date(year, month, 1).getTime() > new Date(end.getFullYear(), end.getMonth(), 1).getTime()) break;
		const reminder = new Date(year, month, settings.reminderDay);
		const when = year === start.getFullYear() && month === start.getMonth() && reminder.getTime() < start.getTime() ? start : reminder;
		if (when.getTime() >= start.getTime() && when.getTime() <= end.getTime()) {
			const already = depositsInMonth(deposits, year, month, end);
			const shortfall = Math.max(0, settings.monthlyTarget - already);
			if (shortfall > 0) extras.push({
				id: `ke-hoach-${monthKey(year, month)}`,
				amount: shortfall,
				date: formatDay(when),
				bankId: "ke-hoach",
				bankName: "Gửi theo mục tiêu",
				annualRate: settings.defaultRate,
				note: ""
			});
		}
		month += 1;
		if (month > 11) {
			month = 0;
			year += 1;
		}
	}
	return extras;
}
function project(deposits, settings, today, months = 12) {
	const start = startOfDay(today);
	const points = [];
	for (let step = 0; step <= months; step += 1) {
		const asOf = step === 0 ? start : addMonths(start, step);
		const recorded = summarize(deposits, asOf).total;
		const withPlan = summarize([...deposits, ...plannedTopUps(deposits, settings, start, asOf)], asOf).total;
		points.push({
			key: formatDay(asOf),
			label: step === 0 ? "Nay" : `${step}`,
			recorded,
			ifRegular: withPlan
		});
	}
	return points;
}
function reminderFor(deposits, settings, today) {
	const start = startOfDay(today);
	const sent = depositsInMonth(deposits, start.getFullYear(), start.getMonth(), start);
	const target = settings.monthlyTarget;
	const day = settings.reminderDay;
	const reminder = new Date(start.getFullYear(), start.getMonth(), day);
	const next = start.getTime() <= reminder.getTime() ? reminder : new Date(start.getFullYear(), start.getMonth() + 1, day);
	const nextLabel = `ngày ${next.getDate()} tháng ${next.getMonth() + 1}`;
	if (target > 0 && sent >= target) return {
		tone: "ok",
		title: "Tháng này đã gửi đủ mục tiêu",
		body: `Đã ghi ${sent.toLocaleString("vi-VN")} đ. Lần nhắc kế tiếp vào ${nextLabel}.`,
		shouldPing: false
	};
	if (target === 0 && sent > 0) return {
		tone: "ok",
		title: "Tháng này đã có khoản gửi",
		body: `Đã ghi ${sent.toLocaleString("vi-VN")} đ. Bạn chưa đặt số tiền mục tiêu, nên app chỉ nhắc khi cả tháng chưa gửi.`,
		shouldPing: false
	};
	const missing = target > 0 ? target - sent : 0;
	if (!(start.getTime() > reminder.getTime())) {
		const daysLeft = differenceInCalendarDays(reminder, start);
		return {
			tone: "soon",
			title: daysLeft === 0 ? "Hôm nay là ngày nhắc" : `Còn ${daysLeft} ngày tới ngày ${day}`,
			body: target > 0 ? `Mục tiêu tháng này ${target.toLocaleString("vi-VN")} đ. Đã gửi ${sent.toLocaleString("vi-VN")} đ, còn thiếu ${missing.toLocaleString("vi-VN")} đ.` : "Đặt số tiền muốn gửi mỗi tháng ở phần thông số nếu bạn muốn app nhắc đúng số.",
			shouldPing: false
		};
	}
	return {
		tone: "due",
		title: "Đã qua ngày nhắc, tháng này chưa gửi đủ",
		body: target > 0 ? `Ngày nhắc là ngày ${day}. Đã gửi ${sent.toLocaleString("vi-VN")} đ, còn thiếu ${missing.toLocaleString("vi-VN")} đ.` : `Ngày nhắc là ngày ${day}. Tháng này chưa thấy khoản gửi nào.`,
		shouldPing: true
	};
}
function describeAccrual(line) {
	if (line.scheduled) return "Chưa tới ngày gửi, chưa tính lãi.";
	if (line.fullMonths === 0 && line.stubDays === 0) return "Mới gửi, chưa phát sinh lãi.";
	const parts = [];
	if (line.fullMonths > 0) parts.push(`đã nhập gốc ${line.fullMonths} tháng`);
	if (line.stubDays > 0) parts.push(`${line.stubDays} ngày lẻ`);
	return parts.join(", ");
}
var memoryStorage = {
	getItem: () => null,
	setItem: () => {},
	removeItem: () => {}
};
var useSavings = create()(persist((set) => ({
	deposits: [],
	settings: defaultSettings,
	banks: cloneTopBanks(),
	lastNotifiedOn: null,
	addDeposit: (deposit) => set((state) => ({ deposits: [{
		...deposit,
		id: crypto.randomUUID()
	}, ...state.deposits] })),
	updateDeposit: (id, deposit) => set((state) => ({ deposits: state.deposits.map((item) => item.id === id ? {
		...deposit,
		id
	} : item) })),
	removeDeposit: (id) => set((state) => ({ deposits: state.deposits.filter((item) => item.id !== id) })),
	patchSettings: (patch) => set((state) => ({ settings: {
		...state.settings,
		...patch
	} })),
	setBankRates: (id, rates) => set((state) => ({ banks: state.banks.map((bank) => bank.id === id ? {
		...bank,
		...rates
	} : bank) })),
	resetBanks: () => set({ banks: cloneTopBanks() }),
	markNotified: (day) => set({ lastNotifiedOn: day })
}), {
	name: "lai-kep-so-tiet-kiem",
	version: 1,
	skipHydration: true,
	storage: createJSONStorage(() => typeof window === "undefined" ? memoryStorage : window.localStorage)
}));
function cn(...inputs) {
	return twMerge(clsx(inputs));
}
var buttonVariants = cva("press inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-[background-color,opacity] duration-150 ease-out disabled:pointer-events-none disabled:opacity-50", {
	variants: {
		variant: {
			primary: "bg-accent text-accent-fg hover:bg-accent-hover",
			secondary: "border border-border bg-surface text-fg hover:bg-sunken",
			ghost: "text-fg hover:bg-sunken",
			danger: "bg-danger text-danger-fg hover:opacity-90"
		},
		size: {
			md: "h-11 px-4",
			sm: "h-11 px-3"
		}
	},
	defaultVariants: {
		variant: "primary",
		size: "md"
	}
});
function Button({ className, variant, size, asChild, type = "button", ...props }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(asChild ? Slot : "button", {
		className: cn(buttonVariants({
			variant,
			size
		}), className),
		type,
		...props
	});
}
function RateField({ label, value, onCommit }) {
	const [text, setText] = (0, import_react.useState)(String(value).replace(".", ","));
	const [error, setError] = (0, import_react.useState)("");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "block",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-sm text-muted",
				children: label
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "mt-1 flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					inputMode: "decimal",
					value: text,
					onChange: (event) => {
						setText(event.target.value);
						setError("");
					},
					onBlur: () => {
						const parsed = parsePercent(text);
						if (parsed === null) {
							setError("Từ 0 đến 30");
							setText(String(value).replace(".", ","));
							return;
						}
						onCommit(parsed);
						setText(String(parsed).replace(".", ","));
					},
					className: "h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm tabular-nums",
					"aria-label": label
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-sm text-muted",
					children: "%"
				})]
			}),
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "mt-1 block text-sm text-danger",
				children: error
			}) : null
		]
	});
}
function BankRail() {
	const banks = useSavings((state) => state.banks);
	const setBankRates = useSavings((state) => state.setBankRates);
	const resetBanks = useSavings((state) => state.resetBanks);
	const [openId, setOpenId] = (0, import_react.useState)(null);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-base font-semibold",
				children: "7 ngân hàng lãi đều"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-1 text-sm text-muted",
				children: [
					"Kỳ 12 tháng, gửi online, cập nhật ",
					RATE_AS_OF.split("-").reverse().join("/"),
					". Bấm một dòng để sửa lãi nếu app ngân hàng của bạn đang khác."
				]
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
				className: "flex flex-col gap-2",
				children: banks.map((bank, index) => {
					const original = TOP_BANKS.find((item) => item.id === bank.id);
					const edited = original !== void 0 && (original.rate6 !== bank.rate6 || original.rate12 !== bank.rate12);
					const open = openId === bank.id;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
						className: "rounded-2xl border border-border bg-surface",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							className: "flex w-full items-start gap-3 rounded-2xl p-3 text-left hover:bg-sunken",
							onClick: () => setOpenId(open ? null : bank.id),
							"aria-expanded": open,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mt-0.5 w-5 text-sm font-medium tabular-nums text-muted",
								children: index + 1
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "flex items-baseline justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium",
										children: bank.name
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-sm font-medium tabular-nums text-positive",
										children: formatPercent(bank.rate12)
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "mt-0.5 block text-sm text-muted",
									children: [
										"6 tháng ",
										formatPercent(bank.rate6).replace("/năm", ""),
										edited ? " · đã sửa" : ""
									]
								})]
							})]
						}), open ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3 border-t border-border px-3 pt-3 pb-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-muted",
									children: bank.fullName
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm",
									children: bank.note
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RateField, {
										label: "Kỳ 12 tháng",
										value: bank.rate12,
										onCommit: (rate12) => setBankRates(bank.id, { rate12 })
									}, `${bank.id}-12-${bank.rate12}`), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RateField, {
										label: "Kỳ 6 tháng",
										value: bank.rate6,
										onCommit: (rate6) => setBankRates(bank.id, { rate6 })
									}, `${bank.id}-6-${bank.rate6}`)]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-muted",
									children: "Sửa ở đây chỉ đổi gợi ý khi tạo sổ mới. Sổ đã ghi giữ nguyên lãi đã thỏa thuận."
								})
							]
						}) : null]
					}, bank.id);
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "secondary",
				onClick: resetBanks,
				children: "Đưa về số ngày 30/11/2026"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted",
				children: RATE_SOURCE
			})
		]
	});
}
function Dialog({ open, onOpenChange, title, description, children, wide }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog$1, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogPortal, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogOverlay, { className: "fixed inset-0 z-40 bg-fg/30" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: cn("panel fixed inset-x-4 top-4 bottom-4 z-50 mx-auto flex flex-col overflow-hidden p-4", "sm:top-16 sm:bottom-16", wide ? "max-w-xl" : "max-w-md"),
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mb-4 flex items-start justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
					className: "text-lg font-semibold tracking-tight",
					children: title
				}), description ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, {
					className: "mt-1 text-sm text-muted",
					children: description
				}) : null] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogClose, {
					className: "flex size-11 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-sunken hover:text-fg",
					"aria-label": "Đóng",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "size-5" })
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "min-h-0 flex-1 overflow-y-auto pr-1",
				children
			})]
		})] })
	});
}
function draftFrom(deposit, fallbackRate, fallbackBankId) {
	if (!deposit) return {
		amount: "",
		date: formatDay(startOfDay(/* @__PURE__ */ new Date())),
		bankId: fallbackBankId,
		bankName: "",
		rate: String(fallbackRate).replace(".", ","),
		note: ""
	};
	return {
		amount: String(deposit.amount),
		date: deposit.date,
		bankId: deposit.bankId,
		bankName: deposit.bankId === "khac" ? deposit.bankName : "",
		rate: String(deposit.annualRate).replace(".", ","),
		note: deposit.note
	};
}
function DepositDialog({ mode, onClose }) {
	const banks = useSavings((state) => state.banks);
	const settings = useSavings((state) => state.settings);
	const addDeposit = useSavings((state) => state.addDeposit);
	const updateDeposit = useSavings((state) => state.updateDeposit);
	const open = mode !== null;
	const editing = mode?.type === "edit" ? mode.deposit : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange: (next) => {
			if (!next) onClose();
		},
		title: editing ? "Sửa lần gửi" : "Ghi một lần gửi",
		description: "Mỗi lần gửi giữ riêng ngày, số tiền và lãi suất trên sổ.",
		children: open ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DepositForm, {
			editing,
			banks,
			fallbackRate: banks[0]?.rate12 ?? settings.defaultRate,
			onClose,
			onSave: (value) => {
				if (editing) updateDeposit(editing.id, value);
				else addDeposit(value);
				onClose();
			}
		}, editing?.id ?? "new") : null
	});
}
function DepositForm({ editing, banks, fallbackRate, onSave, onClose }) {
	const firstBank = banks[0]?.id ?? "khac";
	const [draft, setDraft] = (0, import_react.useState)(() => draftFrom(editing, fallbackRate, firstBank));
	const [error, setError] = (0, import_react.useState)("");
	const options = [
		...banks.map((bank) => ({
			id: bank.id,
			name: bank.name,
			rate12: bank.rate12
		})),
		...MORE_BANKS.map((bank) => ({
			id: bank.id,
			name: bank.name,
			rate12: bank.rate12
		})),
		{
			id: CUSTOM_BANK_ID,
			name: "Ngân hàng khác",
			rate12: fallbackRate
		}
	];
	function chooseBank(id) {
		const picked = options.find((item) => item.id === id);
		setDraft((current) => ({
			...current,
			bankId: id,
			rate: picked ? String(picked.rate12).replace(".", ",") : current.rate
		}));
	}
	function submit() {
		const amount = parseVnd(draft.amount);
		const rate = parsePercent(draft.rate);
		if (amount === null || amount <= 0) {
			setError("Nhập số tiền lớn hơn 0. Có thể gõ 2000000 hoặc 2.000.000.");
			return;
		}
		if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date)) {
			setError("Chọn ngày gửi.");
			return;
		}
		if (rate === null) {
			setError("Lãi suất từ 0 đến 30%/năm.");
			return;
		}
		const known = options.find((item) => item.id === draft.bankId);
		const bankName = draft.bankId === "khac" ? draft.bankName.trim() || "Ngân hàng khác" : known?.name ?? "Ngân hàng";
		onSave({
			amount,
			date: draft.date,
			bankId: draft.bankId,
			bankName,
			annualRate: rate,
			note: draft.note.trim()
		});
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
		className: "flex flex-col gap-4",
		onSubmit: (event) => {
			event.preventDefault();
			submit();
		},
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "block",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-sm font-medium",
					children: "Số tiền gửi"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					inputMode: "numeric",
					autoFocus: true,
					value: draft.amount,
					onChange: (event) => setDraft({
						...draft,
						amount: event.target.value
					}),
					placeholder: "2.000.000",
					className: "mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 tabular-nums"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "block",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-sm font-medium",
					children: "Ngày gửi"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					type: "date",
					value: draft.date,
					onChange: (event) => setDraft({
						...draft,
						date: event.target.value
					}),
					className: "mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "block",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-sm font-medium",
					children: "Ngân hàng"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
					value: draft.bankId,
					onChange: (event) => chooseBank(event.target.value),
					className: "mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3",
					children: options.map((bank) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
						value: bank.id,
						children: bank.name
					}, bank.id))
				})]
			}),
			draft.bankId === "khac" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "block",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-sm font-medium",
					children: "Tên ngân hàng"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					value: draft.bankName,
					onChange: (event) => setDraft({
						...draft,
						bankName: event.target.value
					}),
					placeholder: "Ví dụ: PG Bank",
					className: "mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3"
				})]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "block",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-sm font-medium",
						children: "Lãi suất trên sổ (%/năm)"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						inputMode: "decimal",
						value: draft.rate,
						onChange: (event) => setDraft({
							...draft,
							rate: event.target.value
						}),
						className: "mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 tabular-nums"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mt-1 block text-sm text-muted",
						children: "Lấy từ kỳ 12 tháng của ngân hàng vừa chọn. Bạn sửa được nếu sổ của bạn là mức khác."
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "block",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-sm font-medium",
					children: "Ghi chú"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					value: draft.note,
					onChange: (event) => setDraft({
						...draft,
						note: event.target.value
					}),
					placeholder: "Ví dụ: sổ online, gửi cuối tháng",
					className: "mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3"
				})]
			}),
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-danger",
				children: error
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col-reverse gap-2 sm:flex-row sm:justify-end",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					onClick: onClose,
					children: "Hủy"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					type: "submit",
					children: editing ? "Lưu sửa" : "Ghi vào sổ"
				})]
			})
		]
	});
}
function GrowthChart(props) {
	const [Inner, setInner] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		let alive = true;
		import("./growth-chart-inner-35GnxVUq.mjs").then((mod) => {
			if (alive) setInner(() => mod.GrowthChartInner);
		});
		return () => {
			alive = false;
		};
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "panel p-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-base font-semibold",
				children: "12 tháng tới"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-muted",
				children: "Nét liền là tiền đã ghi trong sổ, tính tiếp tới từng mốc. Nét đứt cộng thêm phần còn thiếu so với mục tiêu gửi mỗi tháng, theo lãi suất mặc định."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4 h-64",
				children: Inner ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Inner, { ...props }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-full rounded-lg bg-sunken" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("dl", {
				className: "mt-3 grid gap-2 text-sm sm:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
					className: "text-muted",
					children: "Nếu không gửi thêm"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
					className: "font-medium tabular-nums",
					children: formatVnd(props.points.at(-1)?.recorded ?? 0)
				})] }), props.showPlan ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
					className: "text-muted",
					children: "Nếu gửi đủ mục tiêu"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
					className: "font-medium tabular-nums text-positive",
					children: formatVnd(props.points.at(-1)?.ifRegular ?? 0)
				})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
					className: "text-muted",
					children: "Nếu gửi đủ mục tiêu"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", { children: "Đặt số tiền mỗi tháng để thấy đường này." })] })]
			})
		]
	});
}
function useReady() {
	const [ready, setReady] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		const api = useSavings.persist;
		if (api.hasHydrated()) {
			setReady(true);
			return;
		}
		const unsub = api.onFinishHydration(() => setReady(true));
		api.rehydrate();
		return unsub;
	}, []);
	return ready;
}
function Dashboard() {
	const ready = useReady();
	const deposits = useSavings((state) => state.deposits);
	const settings = useSavings((state) => state.settings);
	const lastNotifiedOn = useSavings((state) => state.lastNotifiedOn);
	const markNotified = useSavings((state) => state.markNotified);
	const removeDeposit = useSavings((state) => state.removeDeposit);
	const [today, setToday] = (0, import_react.useState)(null);
	const [editor, setEditor] = (0, import_react.useState)(null);
	const [banksOpen, setBanksOpen] = (0, import_react.useState)(false);
	const [pendingDelete, setPendingDelete] = (0, import_react.useState)(null);
	const [notifyNote, setNotifyNote] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		setToday(/* @__PURE__ */ new Date());
	}, []);
	(0, import_react.useEffect)(() => {
		if (!ready || !today) return;
		if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
		const key = formatDay(today);
		if (lastNotifiedOn === key) return;
		const reminder = reminderFor(deposits, settings, today);
		if (!reminder.shouldPing) return;
		try {
			new Notification("Lãi kép", { body: `${reminder.title}. ${reminder.body}` });
			markNotified(key);
		} catch {}
	}, [
		ready,
		today,
		deposits,
		settings,
		lastNotifiedOn,
		markNotified
	]);
	const summary = ready && today ? summarize(deposits, today) : null;
	const reminder = ready && today ? reminderFor(deposits, settings, today) : null;
	const points = ready && today ? project(deposits, settings, today, 12) : [];
	async function enableNotify() {
		if (!today) return;
		if (typeof Notification === "undefined") {
			setNotifyNote("Máy này không hiện thông báo ngoài app. Nhắc trên trang vẫn còn.");
			return;
		}
		if (await Notification.requestPermission() !== "granted") {
			setNotifyNote("Chưa được phép thông báo. Bạn vẫn thấy nhắc ngay trên trang.");
			return;
		}
		setNotifyNote("Đã bật nhắc trên máy này, mỗi ngày một lần khi quá ngày gửi.");
		const state = useSavings.getState();
		const due = reminderFor(state.deposits, state.settings, today);
		const key = formatDay(today);
		if (due.shouldPing && state.lastNotifiedOn !== key) {
			new Notification("Lãi kép", { body: `${due.title}. ${due.body}` });
			state.markNotified(key);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-screen",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
				className: "border-b border-border",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mx-auto flex max-w-6xl items-end justify-between gap-4 px-4 py-5 lg:px-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-medium text-muted",
						children: "Sổ tiết kiệm"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-2xl font-semibold tracking-tight",
						children: "Lãi kép"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-right text-sm text-muted",
						children: today ? formatVietnameseDate(today) : "Đang lấy ngày"
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[18rem_minmax(0,1fr)] lg:px-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
					className: "hidden lg:block",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "panel sticky top-4 max-h-screen overflow-y-auto p-4",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BankRail, {})
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
					className: "flex min-w-0 flex-col gap-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-2 sm:flex-row",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								className: "lg:hidden",
								variant: "secondary",
								onClick: () => setBanksOpen(true),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Landmark, { className: "size-4" }), "Top 7 ngân hàng"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								onClick: () => setEditor({ type: "new" }),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "size-4" }), "Ghi lần gửi"]
							})]
						}),
						reminder ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: cn("panel p-4", reminder.tone === "due" && "border-danger", reminder.tone === "ok" && "border-positive"),
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-base font-semibold",
									children: reminder.title
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1 text-sm",
									children: reminder.body
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-3 flex flex-col gap-2 sm:flex-row sm:items-center",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										variant: "secondary",
										size: "sm",
										onClick: () => void enableNotify(),
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bell, { className: "size-4" }), "Bật nhắc trên máy"]
									}), notifyNote ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm text-muted",
										children: notifyNote
									}) : null]
								})
							]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", { className: "panel h-28 p-4" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "grid gap-3 sm:grid-cols-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
									className: "panel p-4 sm:col-span-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
											className: "text-sm font-medium text-muted",
											children: "Tổng cộng, gốc và lãi tới hôm nay"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-2 text-3xl font-semibold tabular-nums tracking-tight",
											children: summary ? formatVnd(summary.total) : "—"
										}),
										summary && summary.scheduled > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-2 text-sm text-muted",
											children: [
												"Chưa tính ",
												formatVnd(summary.scheduled),
												" ghi cho ngày mai trở đi."
											]
										}) : null
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
									className: "panel p-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-sm font-medium text-muted",
										children: "Tổng đã gửi"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-2 text-2xl font-semibold tabular-nums",
										children: summary ? formatVnd(summary.deposited) : "—"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
									className: "panel p-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-sm font-medium text-muted",
										children: "Lãi đã sinh ra"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-2 text-2xl font-semibold tabular-nums text-positive",
										children: summary ? formatVnd(summary.interest) : "—"
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SettingsBar, { ready }),
						today && ready ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GrowthChart, {
							points,
							showPlan: settings.monthlyTarget > 0
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "panel p-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-baseline justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-base font-semibold",
										children: "Các lần gửi"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm text-muted",
										children: ready ? `${deposits.length} dòng` : ""
									})]
								}),
								!ready ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-4 text-sm text-muted",
									children: "Đang mở sổ trên máy này…"
								}) : null,
								ready && deposits.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm",
										children: "Chưa có lần gửi nào. Ghi số tiền, ngày và lãi suất ngân hàng đang áp cho sổ của bạn. App sẽ cộng lãi kép tới hôm nay."
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
										className: "mt-4",
										onClick: () => setEditor({ type: "new" }),
										children: "Ghi lần gửi đầu"
									})]
								}) : null,
								ready && summary ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
									className: "mt-4 flex flex-col gap-3",
									children: summary.lines.map((line) => {
										const confirming = pendingDelete === line.id;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
											className: "rounded-2xl bg-bg p-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "min-w-0",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "font-medium",
															children: formatVietnameseDate(parseDay(line.date))
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "mt-1 text-sm text-muted",
															children: [
																line.bankName,
																" · ",
																formatPercent(line.annualRate),
																line.note ? ` · ${line.note}` : ""
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "mt-2 text-lg font-semibold tabular-nums",
															children: formatVnd(line.amount)
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "text-sm text-positive tabular-nums",
															children: [
																"Lãi ",
																formatVnd(line.interest),
																" · còn lại ",
																formatVnd(line.balance)
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-sm text-muted",
															children: describeAccrual(line)
														})
													]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex shrink-0 gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
														variant: "secondary",
														size: "sm",
														onClick: () => setEditor({
															type: "edit",
															deposit: line
														}),
														children: "Sửa"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
														variant: "ghost",
														size: "sm",
														onClick: () => setPendingDelete(line.id),
														children: "Xóa"
													})]
												})]
											}), confirming ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "mt-3 flex flex-col gap-2 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm",
													children: "Xóa lần gửi này khỏi sổ?"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
														variant: "secondary",
														size: "sm",
														onClick: () => setPendingDelete(null),
														children: "Giữ lại"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
														variant: "danger",
														size: "sm",
														onClick: () => {
															removeDeposit(line.id);
															setPendingDelete(null);
														},
														children: "Xóa hẳn"
													})]
												})]
											}) : null]
										}, line.id);
									})
								}) : null,
								summary && summary.lines.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mt-4 border-t border-border pt-4",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm text-muted",
											children: "Tổng kết"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-1 text-sm",
											children: ["Đã gửi ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-medium tabular-nums",
												children: formatVnd(summary.deposited)
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-sm",
											children: ["Lãi ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-medium tabular-nums text-positive",
												children: formatVnd(summary.interest)
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-1 text-lg font-semibold tabular-nums",
											children: ["Tổng cộng ", formatVnd(summary.total)]
										})
									]
								}) : null
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("details", {
							className: "panel p-4 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("summary", {
								className: "cursor-pointer font-medium",
								children: "Cách app tính lãi kép"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-3 flex flex-col gap-2 text-muted",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Cứ đủ một tháng kể từ đúng ngày bạn gửi, tiền lãi được nhập vào gốc. Tháng sau tính lãi trên số mới. Tháng nào không có ngày đó, ví dụ gửi ngày 31 mà gặp tháng 2, thì nhập gốc vào ngày cuối tháng, tháng sau trở lại đúng ngày. Lãi một tháng bằng số dư nhân lãi suất năm chia 12." }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Những ngày chưa đủ tháng tính theo số ngày thực chia 365, trên số dư vừa nhập gốc. Tiền làm tròn đến đồng khi hiện ra, phép tính bên trong giữ phần lẻ." }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Mỗi lần gửi mang lãi suất riêng. Sửa bảng ngân hàng bên cạnh không đổi sổ cũ. Khoản ghi ngày mai trở đi chưa cộng lãi và chưa tính vào tổng đã gửi." }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "Đây là cách theo dõi sổ gửi góp, không phải bảng tính của ngân hàng. Khi tất toán, ngân hàng có thể tính khác một chút tùy ngày làm việc và cách trả lãi trên hợp đồng." })
								]
							})]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DepositDialog, {
				mode: editor,
				onClose: () => setEditor(null)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: banksOpen,
				onOpenChange: setBanksOpen,
				title: "7 ngân hàng lãi đều",
				description: "Chọn mức gần với sổ của bạn, rồi ghi lần gửi.",
				wide: true,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BankRail, {})
			})
		]
	});
}
function SettingsBar({ ready }) {
	const settings = useSavings((state) => state.settings);
	const patchSettings = useSavings((state) => state.patchSettings);
	const [target, setTarget] = (0, import_react.useState)("");
	const [rate, setRate] = (0, import_react.useState)("");
	const [day, setDay] = (0, import_react.useState)("");
	const [error, setError] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		if (!ready) return;
		const current = useSavings.getState().settings;
		setTarget(current.monthlyTarget.toLocaleString("vi-VN"));
		setRate(String(current.defaultRate).replace(".", ","));
		setDay(String(current.reminderDay));
	}, [ready]);
	function commit() {
		const nextTarget = parseVnd(target);
		const nextRate = parsePercent(rate);
		const nextDay = Number(day);
		if (nextTarget === null) {
			setError("Số tiền mỗi tháng không đọc được.");
			return;
		}
		if (nextRate === null) {
			setError("Lãi suất mặc định từ 0 đến 30%/năm.");
			return;
		}
		if (!Number.isInteger(nextDay) || nextDay < 1 || nextDay > 28) {
			setError("Ngày nhắc từ 1 đến 28, để tháng nào cũng có ngày đó.");
			return;
		}
		setError("");
		patchSettings({
			monthlyTarget: nextTarget,
			defaultRate: nextRate,
			reminderDay: nextDay
		});
		setTarget(nextTarget.toLocaleString("vi-VN"));
		setRate(String(nextRate).replace(".", ","));
	}
	function reset() {
		patchSettings(defaultSettings);
		setTarget(defaultSettings.monthlyTarget.toLocaleString("vi-VN"));
		setRate(String(defaultSettings.defaultRate).replace(".", ","));
		setDay(String(defaultSettings.reminderDay));
		setError("");
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "panel p-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-base font-semibold",
					children: "Thông số"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 text-sm text-muted",
					children: "Sửa rồi bấm ra ngoài ô để lưu. Các lần gửi đã ghi không bị đổi theo."
				})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "ghost",
					size: "sm",
					onClick: reset,
					children: "Về mặc định"
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 grid gap-3 sm:grid-cols-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block text-sm font-medium",
						children: ["Muốn gửi mỗi tháng", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							inputMode: "numeric",
							value: target,
							onChange: (event) => setTarget(event.target.value),
							onBlur: () => {
								if (ready) commit();
							},
							disabled: !ready,
							className: "mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 font-normal tabular-nums"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block text-sm font-medium",
						children: ["Lãi mặc định (%/năm)", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							inputMode: "decimal",
							value: rate,
							onChange: (event) => setRate(event.target.value),
							onBlur: () => {
								if (ready) commit();
							},
							disabled: !ready,
							className: "mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 font-normal tabular-nums"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "block text-sm font-medium",
						children: ["Ngày nhắc trong tháng", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							inputMode: "numeric",
							value: day,
							onChange: (event) => setDay(event.target.value),
							onBlur: () => {
								if (ready) commit();
							},
							disabled: !ready,
							className: "mt-1 h-11 w-full rounded-lg border border-border bg-bg px-3 font-normal tabular-nums"
						})]
					})
				]
			}),
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-danger",
				children: error
			}) : null,
			ready ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-3 text-sm text-muted",
				children: [
					"Đang dùng: gửi ",
					formatVnd(settings.monthlyTarget),
					" vào ngày ",
					settings.reminderDay,
					", lãi gợi ý ",
					formatPercent(settings.defaultRate),
					"."
				]
			}) : null
		]
	});
}
var routes_exports = /* @__PURE__ */ __exportAll({ component: () => Home });
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dashboard, {});
}
//#endregion
export { formatVnd as n, routes_exports as t };
