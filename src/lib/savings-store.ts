import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { cloneTopBanks, findReferenceBank, type BankQuote } from "@/lib/banks";
import { defaultSettings, type Deposit, type Settings } from "@/lib/interest";
import type { ContributionSchedule } from "@/lib/contribution-schedules";
import type { SettlementRecord } from "@/lib/deposit-contract";
import { canTransferFromPiggy, type PiggyEntry, type PiggyReminderFrequency } from "@/lib/piggy-bank";
import { defaultDailyInterest, defaultMarketAssets, type DailyInterestSettings, type DailyMoneyTransaction, type MarketAsset, type ZaloPayCheckin } from "@/lib/market-tools";

type Updater = Omit<Deposit, "id">;

type SavingsState = {
  deposits: Deposit[];
  schedules: ContributionSchedule[];
  settlements: SettlementRecord[];
  piggyEntries: PiggyEntry[];
  piggyGoal: number;
  piggyReminderFrequency: PiggyReminderFrequency;
  piggyReminderDay: number;
  piggyReminderEnabled: boolean;
  piggyReminderTime: string;
  settings: Settings;
  banks: BankQuote[];
  lastNotifiedOn: string | null;
  dailyInterest: DailyInterestSettings;
  marketAssets: MarketAsset[];
  marketEndpoint: string;
  zaloPayCheckins: ZaloPayCheckin[];
  zaloPayReminderEnabled: boolean;
  zaloPayReminderTime: string;
  updateDailyInterest: (config: DailyInterestSettings) => void;
  addDailyTransaction: (transaction: Omit<DailyMoneyTransaction, "id">) => void;
  updateDailyTransaction: (id: string, transaction: Omit<DailyMoneyTransaction, "id">) => void;
  removeDailyTransaction: (id: string) => void;
  setMarketAssets: (assets: MarketAsset[]) => void;
  setMarketEndpoint: (endpoint: string) => void;
  addZaloPayCheckin: (record: ZaloPayCheckin) => void;
  setZaloPayReminder: (enabled: boolean, time: string) => void;
  addDeposit: (deposit: Updater, id?: string) => void;
  addSchedule: (schedule: Omit<ContributionSchedule, "id" | "completedDates">) => void;
  updateSchedule: (id: string, patch: Partial<ContributionSchedule>) => void;
  removeSchedule: (id: string) => void;
  completeScheduleOccurrence: (id: string, date: string) => void;
  addSettlement: (record: Omit<SettlementRecord, "id">) => void;
  addPiggyEntry: (entry: Omit<PiggyEntry, "id">) => void;
  transferPiggy: (entry: Omit<PiggyEntry, "id" | "kind">) => boolean;
  removePiggyEntry: (id: string) => void;
  updatePiggyEntry: (id: string, patch: Partial<Pick<PiggyEntry, "amount" | "date" | "note">>) => void;
  setPiggyGoal: (goal: number) => void;
  setPiggyReminder: (frequency: PiggyReminderFrequency, day: number) => void;
  setPiggyReminderEnabled: (enabled: boolean) => void;
  setPiggyReminderTime: (time: string) => void;
  updateDeposit: (id: string, deposit: Updater) => void;
  removeDeposit: (id: string) => void;
  patchSettings: (patch: Partial<Settings>) => void;
  setBankRates: (id: string, rates: { rate6?: number; rate12?: number }) => void;
  resetBanks: () => void;
  markNotified: (day: string) => void;
};

const STORAGE_NAME = "lai-kep-so-tiet-kiem";
let activeScope = "guest";
let suppressScopedWrites = false;

const memoryStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

/**
 * Persist each account to a separate browser key. Guest data is kept separately
 * and never copied into a Google account automatically.
 */
const scopedStorage = {
  getItem: (name: string) => {
    if (typeof window === "undefined") return null;
    const scopedKey = `${name}:${activeScope}`;
    const value = window.localStorage.getItem(scopedKey);
    // One-time legacy migration is allowed only for the anonymous guest scope.
    if (value === null && activeScope === "guest") {
      const legacy = window.localStorage.getItem(name);
      if (legacy !== null) {
        window.localStorage.setItem(scopedKey, legacy);
        window.localStorage.removeItem(name);
        return legacy;
      }
    }
    return value;
  },
  setItem: (name: string, value: string) => {
    if (suppressScopedWrites) return;
    if (typeof window !== "undefined") window.localStorage.setItem(`${name}:${activeScope}`, value);
  },
  removeItem: (name: string) => {
    if (typeof window !== "undefined") window.localStorage.removeItem(`${name}:${activeScope}`);
  },
};

export const useSavings = create<SavingsState>()(
  persist(
    (set) => ({
      deposits: [],
      schedules: [],
      settlements: [],
      piggyEntries: [],
      piggyGoal: 500000,
      piggyReminderFrequency: "daily",
      piggyReminderDay: 0,
      piggyReminderEnabled: false,
      piggyReminderTime: "20:00",
      settings: defaultSettings,
      banks: cloneTopBanks(),
      lastNotifiedOn: null,
      dailyInterest: { ...defaultDailyInterest, transactions: [], holidays: [] },
      marketAssets: defaultMarketAssets.map((asset) => ({ ...asset })),
      marketEndpoint: "",
      zaloPayCheckins: [],
      zaloPayReminderEnabled: false,
      zaloPayReminderTime: "09:00",
      updateDailyInterest: (config) => set({ dailyInterest: config }),
      addDailyTransaction: (transaction) => set((state) => ({ dailyInterest: { ...state.dailyInterest, transactions: [{ ...transaction, id: crypto.randomUUID() }, ...state.dailyInterest.transactions] } })),
      updateDailyTransaction: (id, transaction) => set((state) => ({ dailyInterest: { ...state.dailyInterest, transactions: state.dailyInterest.transactions.map((item) => item.id === id ? { ...transaction, id } : item) } })),
      removeDailyTransaction: (id) => set((state) => ({ dailyInterest: { ...state.dailyInterest, transactions: state.dailyInterest.transactions.filter((item) => item.id !== id) } })),
      setMarketAssets: (assets) => set({ marketAssets: assets }),
      setMarketEndpoint: (endpoint) => set({ marketEndpoint: endpoint }),
      addZaloPayCheckin: (record) => set((state) => ({ zaloPayCheckins: [...state.zaloPayCheckins.filter((item) => item.date !== record.date), record].sort((a, b) => b.date.localeCompare(a.date)) })),
      setZaloPayReminder: (enabled, time) => set({ zaloPayReminderEnabled: enabled, zaloPayReminderTime: time }),
      addDeposit: (deposit, id) =>
        set((state) => ({
          deposits: [{ ...deposit, id: id ?? crypto.randomUUID() }, ...state.deposits],
        })),
      addSchedule: (schedule) => set((state) => ({
        schedules: [{ ...schedule, id: crypto.randomUUID(), completedDates: [] }, ...state.schedules],
      })),
      updateSchedule: (id, patch) => set((state) => ({
        schedules: state.schedules.map((item) => item.id === id ? { ...item, ...patch, id } : item),
      })),
      removeSchedule: (id) => set((state) => ({ schedules: state.schedules.filter((item) => item.id !== id) })),
      completeScheduleOccurrence: (id, date) => set((state) => ({
        schedules: state.schedules.map((item) => item.id === id
          ? { ...item, completedDates: [...new Set([...(item.completedDates ?? []), date])] }
          : item),
      })),
      addSettlement: (record) => set((state) => ({
        settlements: [{ ...record, id: crypto.randomUUID() }, ...state.settlements],
      })),
      addPiggyEntry: (entry) => set((state) => ({
        piggyEntries: [{ ...entry, id: crypto.randomUUID() }, ...state.piggyEntries],
      })),
      transferPiggy: (entry) => {
        const current = useSavings.getState();
        if (!canTransferFromPiggy(current.piggyEntries ?? [], entry.amount)) return false;
        set((state) => ({
          piggyEntries: [{ ...entry, kind: "transfer" as const, id: crypto.randomUUID() }, ...state.piggyEntries],
        }));
        return true;
      },
      removePiggyEntry: (id) => set((state) => ({ piggyEntries: state.piggyEntries.filter((entry) => entry.kind === "transfer" || entry.id !== id) })),
      updatePiggyEntry: (id, patch) => set((state) => ({
        piggyEntries: state.piggyEntries.map((entry) => entry.id === id && entry.kind === "add" ? { ...entry, ...patch, id, kind: "add" } : entry),
      })),
      setPiggyGoal: (goal) => set({ piggyGoal: goal }),
      setPiggyReminder: (frequency, day) => set({ piggyReminderFrequency: frequency, piggyReminderDay: day }),
      setPiggyReminderEnabled: (enabled) => set({ piggyReminderEnabled: enabled }),
      setPiggyReminderTime: (time) => set({ piggyReminderTime: time }),
      updateDeposit: (id, deposit) =>
        set((state) => ({
          deposits: state.deposits.map((item) => (item.id === id ? { ...deposit, id } : item)),
        })),
      removeDeposit: (id) =>
        set((state) => ({
          deposits: state.deposits.filter((item) => item.id !== id),
          piggyEntries: state.piggyEntries.filter((entry) => entry.linkedDepositId !== id),
        })),
      patchSettings: (patch) =>
        set((state) => ({ settings: { ...state.settings, ...patch } })),
      setBankRates: (id, rates) =>
        set((state) => {
          const exists = state.banks.some((bank) => bank.id === id);
          const reference = findReferenceBank(id);
          return {
            banks: exists
              ? state.banks.map((bank) => (bank.id === id ? { ...bank, ...rates } : bank))
              : reference ? [...state.banks, { ...reference, ...rates }] : state.banks,
          };
        }),
      resetBanks: () => set({ banks: cloneTopBanks() }),
      markNotified: (day) => set({ lastNotifiedOn: day }),
    }),
    {
      name: STORAGE_NAME,
      version: 3,
      migrate: (persistedState) => {
        const saved = (persistedState ?? {}) as Partial<SavingsState>;
        return {
          ...saved,
          piggyReminderFrequency: saved.piggyReminderFrequency ?? "daily",
          piggyReminderDay: saved.piggyReminderDay ?? 0,
          piggyReminderEnabled: saved.piggyReminderEnabled ?? false,
          piggyReminderTime: saved.piggyReminderTime ?? "20:00",
        } as SavingsState;
      },
      skipHydration: true,
      storage: createJSONStorage(() =>
        typeof window === "undefined" ? memoryStorage : scopedStorage,
      ),
    },
  ),
);

/** Switch local persistence namespace after Firebase Auth identifies a user. */
export async function setSavingsAccountScope(uid: string | null): Promise<void> {
  const nextScope = uid || "guest";
  if (nextScope === activeScope) return;
  // Avoid writing the temporary empty state into the destination account namespace.
  suppressScopedWrites = true;
  activeScope = nextScope;
  try {
    useSavings.setState({
      deposits: [],
      schedules: [],
      settlements: [],
      piggyEntries: [],
      piggyGoal: 500000,
      piggyReminderFrequency: "daily",
      piggyReminderDay: 0,
      piggyReminderEnabled: false,
      piggyReminderTime: "20:00",
      settings: defaultSettings,
      banks: cloneTopBanks(),
      lastNotifiedOn: null,
      dailyInterest: { ...defaultDailyInterest, transactions: [], holidays: [] },
      marketAssets: defaultMarketAssets.map((asset) => ({ ...asset })),
      marketEndpoint: "",
      zaloPayCheckins: [],
      zaloPayReminderEnabled: false,
      zaloPayReminderTime: "09:00",
    });
  } finally {
    suppressScopedWrites = false;
  }
  useSavings.persist.setOptions({ name: STORAGE_NAME });
  await useSavings.persist.rehydrate();
}
