import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { cloneTopBanks, findReferenceBank, type BankQuote } from "@/lib/banks";
import { defaultSettings, type Deposit, type Settings } from "@/lib/interest";
import type { ContributionSchedule } from "@/lib/contribution-schedules";
import type { SettlementRecord } from "@/lib/deposit-contract";
import { DEFAULT_SAVINGS_GOALS, type SavingsGoal } from "@/lib/savings-goals";
import { canTransferFromPiggy, type PiggyEntry, type PiggyReminderFrequency } from "@/lib/piggy-bank";
import { defaultDailyInterest, defaultMarketAssets, type DailyInterestSettings, type DailyMoneyTransaction, type MarketAsset, type ZaloPayCheckin } from "@/lib/market-tools";
import type { WalletEntry } from "@/lib/wallet-ledger";

type Updater = Omit<Deposit, "id">;
export type DolaChatLine = { role: "user" | "assistant"; text: string };

type SavingsState = {
  deposits: Deposit[];
  savingsGoals: SavingsGoal[];
  setSavingsGoals: (goals: SavingsGoal[]) => void;
  dolaConversation: DolaChatLine[];
  setDolaConversation: (lines: DolaChatLine[]) => void;
  schedules: ContributionSchedule[];
  settlements: SettlementRecord[];
  /** Deposit IDs explicitly confirmed as handled in the maturity center. */
  maturityHandledIds: string[];
  markMaturityHandled: (depositId: string) => void;
  walletEntries: WalletEntry[];
  walletOpeningBalance: number;
  walletOpeningDate: string;
  addWalletEntry: (entry: Omit<WalletEntry, "id"> & { id?: string }) => void;
  setWalletOpeningBalance: (amount: number) => void;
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

const IDB_NAME = "lai-kep-local-data";
const IDB_STORE = "account-state";
let idbPromise: Promise<IDBDatabase> | null = null;
let savingsStorageError: string | null = null;

const memoryStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

function openSavingsDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") return Promise.reject(new Error("IndexedDB không được hỗ trợ."));
  if (!idbPromise) {
    idbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(IDB_NAME, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(IDB_STORE)) request.result.createObjectStore(IDB_STORE);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        idbPromise = null;
        reject(request.error ?? new Error("Không mở được bộ nhớ IndexedDB."));
      };
      request.onblocked = () => {
        idbPromise = null;
        reject(new Error("Bộ nhớ IndexedDB đang bị khóa bởi một phiên ứng dụng khác."));
      };
    });
  }
  return idbPromise;
}

async function readIndexedValue(key: string): Promise<string | null> {
  const db = await openSavingsDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction(IDB_STORE, "readonly").objectStore(IDB_STORE).get(key);
    request.onsuccess = () => resolve(typeof request.result === "string" ? request.result : null);
    request.onerror = () => reject(request.error ?? new Error("Không đọc được dữ liệu IndexedDB."));
  });
}

let indexedWriteQueue: Promise<void> = Promise.resolve();

function writeIndexedValue(key: string, value: string): Promise<void> {
  const write = indexedWriteQueue.then(async () => {
    const db = await openSavingsDatabase();
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(IDB_STORE, "readwrite");
      transaction.objectStore(IDB_STORE).put(value, key);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error ?? new Error("Không ghi được dữ liệu IndexedDB."));
      transaction.onabort = () => reject(transaction.error ?? new Error("Giao dịch ghi IndexedDB bị hủy."));
    });
  });
  indexedWriteQueue = write.catch(() => undefined);
  return write;
}

async function removeIndexedValue(key: string): Promise<void> {
  const db = await openSavingsDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(IDB_STORE, "readwrite");
    transaction.objectStore(IDB_STORE).delete(key);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Không xóa được dữ liệu IndexedDB."));
    transaction.onabort = () => reject(transaction.error ?? new Error("Giao dịch xóa IndexedDB bị hủy."));
  });
}

/**
 * Each Google UID has its own local namespace. localStorage is written first
 * and mirrored to IndexedDB; if localStorage is unavailable, IndexedDB remains
 * available as the durable fallback. Older unscoped data is recovered explicitly.
 */
const scopedStorage = {
  getItem: async (name: string): Promise<string | null> => {
    if (typeof window === "undefined") return null;
    const scopedKey = `${name}:${activeScope}`;
    try {
      const local = window.localStorage.getItem(scopedKey);
      if (local !== null) {
        try { await writeIndexedValue(scopedKey, local); } catch { /* localStorage remains a valid fallback */ }
        savingsStorageError = null;
        return local;
      }
    } catch (error) {
      savingsStorageError = error instanceof Error ? error.message : "Không đọc được bộ nhớ trên thiết bị.";
    }
    try {
      const indexed = await readIndexedValue(scopedKey);
      if (indexed !== null) {
        savingsStorageError = null;
        return indexed;
      }
    } catch {
      // Both durable stores may be unavailable; expose the error below.
    }

    // Preserve the original guest-only migration. Signed-in accounts can recover
    // an older unscoped record only after an explicit confirmation in Backup.
    if (activeScope === "guest") {
      let legacy: string | null = null;
      try { legacy = window.localStorage.getItem(name); } catch { /* try IndexedDB below */ }
      if (legacy === null) {
        try { legacy = await readIndexedValue(name); } catch { /* no legacy record */ }
      }
      if (legacy !== null) {
        try { await writeIndexedValue(scopedKey, legacy); } catch { /* localStorage copy remains */ }
        try { window.localStorage.setItem(scopedKey, legacy); } catch { /* IndexedDB copy remains */ }
        try { window.localStorage.removeItem(name); } catch { /* IndexedDB copy is retained */ }
        try { await removeIndexedValue(name); } catch { /* scoped copy is retained */ }
        return legacy;
      }
    }
    return null;
  },
  setItem: async (name: string, value: string): Promise<void> => {
    if (suppressScopedWrites || typeof window === "undefined") return;
    const scopedKey = `${name}:${activeScope}`;
    let saved = false;
    try {
      window.localStorage.setItem(scopedKey, value);
      saved = true;
    } catch {
      // Remove a stale local copy so it cannot override a newer IndexedDB write.
      try { window.localStorage.removeItem(scopedKey); } catch { /* IndexedDB may still succeed */ }
    }
    try {
      await writeIndexedValue(scopedKey, value);
      saved = true;
    } catch {
      // localStorage remains a fallback if IndexedDB is unavailable.
    }
    savingsStorageError = saved ? null : "Không thể lưu dữ liệu. Bộ nhớ trên thiết bị có thể đã đầy hoặc bị chặn.";
  },
  removeItem: async (name: string): Promise<void> => {
    if (typeof window === "undefined") return;
    const scopedKey = `${name}:${activeScope}`;
    try { window.localStorage.removeItem(scopedKey); } catch { /* remove from IndexedDB too */ }
    try { await removeIndexedValue(scopedKey); } catch { /* nothing else can be removed */ }
  },
};


export async function verifySavingsGoalPersisted(kind: "monthly" | "piggy", expected: number): Promise<boolean> {
  if (typeof window === "undefined") return false;
  await indexedWriteQueue;
  const key = `${STORAGE_NAME}:${activeScope}`;
  const candidates: string[] = [];
  try { const local = window.localStorage.getItem(key); if (local !== null) candidates.push(local); } catch { /* try IndexedDB */ }
  try { const indexed = await readIndexedValue(key); if (indexed !== null) candidates.push(indexed); } catch { /* report verification failure below */ }
  return candidates.some((raw) => {
    try {
      const parsed = JSON.parse(raw) as { state?: { settings?: { monthlyTarget?: number }; piggyGoal?: number } };
      const actual = kind === "piggy" ? parsed.state?.piggyGoal : parsed.state?.settings?.monthlyTarget;
      return actual === expected;
    } catch { return false; }
  });
}

export function getSavingsStorageError(): string | null {
  return savingsStorageError;
}

export async function hasLegacyUnscopedSavingsData(): Promise<boolean> {
  if (typeof window === "undefined" || activeScope === "guest") return false;
  try { if (window.localStorage.getItem(STORAGE_NAME) !== null) return true; } catch { /* check IndexedDB */ }
  try { return (await readIndexedValue(STORAGE_NAME)) !== null; } catch { return false; }
}

export const useSavings = create<SavingsState>()(
  persist(
    (set) => ({
      deposits: [],
      savingsGoals: DEFAULT_SAVINGS_GOALS,
      setSavingsGoals: (goals) => set({ savingsGoals: goals.slice(0, 12) }),
      dolaConversation: [],
      setDolaConversation: (lines) => set({ dolaConversation: lines.slice(-80) }),
      schedules: [],
      settlements: [],
      maturityHandledIds: [],
      walletEntries: [],
      walletOpeningBalance: 92055,
      walletOpeningDate: "2026-12-30",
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
      markMaturityHandled: (depositId) => set((state) => ({
        maturityHandledIds: [...new Set([...(state.maturityHandledIds ?? []), depositId])],
      })),
      addWalletEntry: (entry) => set((state) => ({
        walletEntries: [{ ...entry, id: entry.id ?? crypto.randomUUID() }, ...(state.walletEntries ?? [])],
      })),
      setWalletOpeningBalance: (amount) => set({ walletOpeningBalance: amount }),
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
      removePiggyEntry: (id) => set((state) => {
        const linked = state.piggyEntries.find((entry) => entry.id === id)?.linkedWalletEntryId;
        return {
          piggyEntries: state.piggyEntries.filter((entry) => entry.kind === "transfer" || entry.id !== id),
          ...(linked ? { walletEntries: (state.walletEntries ?? []).filter((entry) => entry.id !== linked) } : {}),
        };
      }),
      updatePiggyEntry: (id, patch) => set((state) => {
        const target = state.piggyEntries.find((entry) => entry.id === id && entry.kind === "add");
        return {
          piggyEntries: state.piggyEntries.map((entry) => entry.id === id && entry.kind === "add" ? { ...entry, ...patch, id, kind: "add" } : entry),
          ...(target?.linkedWalletEntryId ? {
            walletEntries: (state.walletEntries ?? []).map((entry) => entry.id === target.linkedWalletEntryId
              ? { ...entry, ...(patch.amount !== undefined ? { amount: patch.amount } : {}), ...(patch.date !== undefined ? { date: patch.date } : {}), ...(patch.note !== undefined ? { note: patch.note + " · chuyển nội bộ sang Heo đất" } : {}) }
              : entry),
          } : {}),
        };
      }),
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
      version: 4,
      migrate: (persistedState) => {
        const saved = (persistedState ?? {}) as Partial<SavingsState>;
        return {
          ...saved,
          piggyReminderFrequency: saved.piggyReminderFrequency ?? "daily",
          piggyReminderDay: saved.piggyReminderDay ?? 0,
          piggyReminderEnabled: saved.piggyReminderEnabled ?? false,
          piggyReminderTime: saved.piggyReminderTime ?? "20:00",
          savingsGoals: saved.savingsGoals ?? DEFAULT_SAVINGS_GOALS,
          maturityHandledIds: saved.maturityHandledIds ?? [],
          walletEntries: saved.walletEntries ?? [],
          walletOpeningBalance: saved.walletOpeningBalance === undefined || (saved.walletOpeningBalance === 0 && !(saved.walletEntries ?? []).length) ? 92055 : saved.walletOpeningBalance,
          walletOpeningDate: saved.walletOpeningDate ?? "2026-12-30",
        } as SavingsState;
      },
      skipHydration: true,
      storage: createJSONStorage(() =>
        typeof window === "undefined" ? memoryStorage : scopedStorage,
      ),
    },
  ),
);

/**
 * Explicitly move an older unscoped local backup into the currently signed-in
 * Google account. This is never done automatically, so guest/account data stays
 * isolated unless the user confirms recovery in the Backup screen.
 */
export async function restoreLegacyUnscopedSavingsData(): Promise<boolean> {
  if (typeof window === "undefined" || activeScope === "guest") return false;
  const scopedKey = `${STORAGE_NAME}:${activeScope}`;
  let current: string | null = null;
  try { current = window.localStorage.getItem(scopedKey); } catch { /* check IndexedDB */ }
  if (current === null) {
    try { current = await readIndexedValue(scopedKey); } catch { /* no current record */ }
  }
  if (current !== null) throw new Error("Tài khoản hiện tại đã có dữ liệu. Hãy xuất bản sao lưu trước khi khôi phục.");

  let legacy: string | null = null;
  try { legacy = window.localStorage.getItem(STORAGE_NAME); } catch { /* check IndexedDB */ }
  if (legacy === null) {
    try { legacy = await readIndexedValue(STORAGE_NAME); } catch { /* no legacy record */ }
  }
  if (legacy === null) return false;

  let parsed: unknown;
  try { parsed = JSON.parse(legacy); } catch { throw new Error("Dữ liệu cũ không đọc được; hãy giữ nguyên thiết bị và liên hệ hỗ trợ trước khi xóa ứng dụng."); }
  if (!parsed || typeof parsed !== "object" || !("state" in parsed)) {
    throw new Error("Dữ liệu cũ không đúng định dạng sổ Lãi kép.");
  }

  await scopedStorage.setItem(STORAGE_NAME, legacy);
  const verifiedCopy = await scopedStorage.getItem(STORAGE_NAME);
  if (verifiedCopy !== legacy) {
    throw new Error("Không xác minh được bản khôi phục. Dữ liệu cũ vẫn được giữ nguyên để thử lại.");
  }
  try {
    await useSavings.persist.rehydrate();
  } catch (error) {
    try { window.localStorage.removeItem(scopedKey); } catch { /* retain any IndexedDB copy for recovery */ }
    try { await removeIndexedValue(scopedKey); } catch { /* no additional recovery action */ }
    throw error;
  }
  try { window.localStorage.removeItem(STORAGE_NAME); } catch { /* scoped account copy is already restored */ }
  try { await removeIndexedValue(STORAGE_NAME); } catch { /* scoped account copy is already restored */ }
  return true;
}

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
      savingsGoals: DEFAULT_SAVINGS_GOALS,
      dolaConversation: [],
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
