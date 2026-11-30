import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { cloneTopBanks, type BankQuote } from "@/lib/banks";
import { defaultSettings, type Deposit, type Settings } from "@/lib/interest";

type Updater = Omit<Deposit, "id">;

type SavingsState = {
  deposits: Deposit[];
  settings: Settings;
  banks: BankQuote[];
  lastNotifiedOn: string | null;
  addDeposit: (deposit: Updater) => void;
  updateDeposit: (id: string, deposit: Updater) => void;
  removeDeposit: (id: string) => void;
  patchSettings: (patch: Partial<Settings>) => void;
  setBankRates: (id: string, rates: { rate6?: number; rate12?: number }) => void;
  resetBanks: () => void;
  markNotified: (day: string) => void;
};

const memoryStorage = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

export const useSavings = create<SavingsState>()(
  persist(
    (set) => ({
      deposits: [],
      settings: defaultSettings,
      banks: cloneTopBanks(),
      lastNotifiedOn: null,
      addDeposit: (deposit) =>
        set((state) => ({
          deposits: [{ ...deposit, id: crypto.randomUUID() }, ...state.deposits],
        })),
      updateDeposit: (id, deposit) =>
        set((state) => ({
          deposits: state.deposits.map((item) => (item.id === id ? { ...deposit, id } : item)),
        })),
      removeDeposit: (id) =>
        set((state) => ({ deposits: state.deposits.filter((item) => item.id !== id) })),
      patchSettings: (patch) =>
        set((state) => ({ settings: { ...state.settings, ...patch } })),
      setBankRates: (id, rates) =>
        set((state) => ({
          banks: state.banks.map((bank) => (bank.id === id ? { ...bank, ...rates } : bank)),
        })),
      resetBanks: () => set({ banks: cloneTopBanks() }),
      markNotified: (day) => set({ lastNotifiedOn: day }),
    }),
    {
      name: "lai-kep-so-tiet-kiem",
      version: 1,
      skipHydration: true,
      storage: createJSONStorage(() =>
        typeof window === "undefined" ? memoryStorage : window.localStorage,
      ),
    },
  ),
);
