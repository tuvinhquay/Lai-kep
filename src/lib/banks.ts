export const RATE_AS_OF = "2026-12-08";
export const RATE_SOURCE = "Bảng lãi suất tiền gửi VND trực tuyến niêm yết ngày 08/12/2026, tổng hợp bởi Báo Nghệ An. Mức 6 và 12 tháng là ảnh chụp tham khảo, không phải giá giao dịch thời gian thực; kiểm tra lại tại ngân hàng trước khi gửi.";
export const RATE_SOURCE_URL = "https://baonghean.vn/mot-nha-bang-cong-them-28-diem-phan-tram-lai-suat-tiet-kiem-truc-tuyen-6-11-thang-len-86nam-10357462.html";
export type BankQuote = { id: string; name: string; fullName: string; rate6: number; rate12: number; note: string };
const quote = (id: string, name: string, fullName: string, rate6: number, rate12: number): BankQuote => ({ id, name, fullName, rate6, rate12, note: "Lãi suất tiền gửi VND trực tuyến tham khảo ngày 08/12/2026; tùy số tiền, kỳ hạn và điều kiện từng sản phẩm." });

export const TOP_BANKS: BankQuote[] = [
  quote("vietcombank","Vietcombank","Ngân hàng TMCP Ngoại thương Việt Nam",6.6,6.8),
  quote("bidv","BIDV","Ngân hàng TMCP Đầu tư và Phát triển Việt Nam",6.6,6.8),
  quote("vietinbank","VietinBank","Ngân hàng TMCP Công Thương Việt Nam",6.6,6.8),
  quote("agribank","Agribank","Ngân hàng Nông nghiệp và Phát triển Nông thôn Việt Nam",3.5,5.4),
  quote("mb","MB","Ngân hàng TMCP Quân đội",5.3,5.85),
  quote("techcombank","Techcombank","Ngân hàng TMCP Kỹ Thương Việt Nam",6.05,6.25),
  quote("vpbank","VPBank","Ngân hàng TMCP Việt Nam Thịnh Vượng",6.5,6.6),
];

export const MORE_BANKS: BankQuote[] = [
  quote("abbank","ABBank","Ngân hàng TMCP An Bình",5.75,5.75),
  quote("bacabank","Bắc Á Bank","Ngân hàng TMCP Bắc Á",6.55,6.6),
  quote("baoviet","Bảo Việt Bank","Ngân hàng TMCP Bảo Việt",5.9,6.0),
  quote("bvbank","BVBank","Ngân hàng TMCP Bản Việt",6.7,6.9),
  quote("eximbank","Eximbank","Ngân hàng TMCP Xuất Nhập khẩu Việt Nam",4.9,4.8),
  quote("gpbank","GPBank","Ngân hàng TM TNHH MTV Dầu khí Toàn Cầu",4.75,5.05),
  quote("hdbank","HDBank","Ngân hàng TMCP Phát triển TP. Hồ Chí Minh",5.0,5.3),
  quote("kienlong","KienlongBank","Ngân hàng TMCP Kiên Long",5.0,5.0),
  quote("lpbank","LPBank","Ngân hàng TMCP Lộc Phát Việt Nam",6.5,6.7),
  quote("mbv","MBV","Ngân hàng TNHH MTV Việt Nam Hiện Đại",6.5,7.0),
  quote("msb","MSB","Ngân hàng TMCP Hàng Hải Việt Nam",5.8,6.3),
  quote("nam-a","Nam Á Bank","Ngân hàng TMCP Nam Á",5.9,6.1),
  quote("ncb","NCB","Ngân hàng TMCP Quốc Dân",5.6,5.8),
  quote("ocb","OCB","Ngân hàng TMCP Phương Đông",6.2,6.5),
  quote("pgbank","PGBank","Ngân hàng TMCP Thịnh vượng và Phát triển",6.9,7.0),
  quote("pvcombank","PVcomBank","Ngân hàng TMCP Đại Chúng Việt Nam",4.8,5.1),
  quote("sacombank","Sacombank","Ngân hàng TMCP Sài Gòn Thương Tín",6.7,7.0),
  quote("saigonbank","Saigonbank","Ngân hàng TMCP Sài Gòn Công Thương",6.4,6.7),
  quote("seabank","SeABank","Ngân hàng TMCP Đông Nam Á",4.15,4.5),
  quote("shb","SHB","Ngân hàng TMCP Sài Gòn - Hà Nội",5.7,6.0),
  quote("tpbank","TPBank","Ngân hàng TMCP Tiên Phong",5.45,5.65),
  quote("vcbneo","VCBNeo","Ngân hàng số VCBNeo",7.0,7.0),
  quote("vib","VIB","Ngân hàng TMCP Quốc tế Việt Nam",5.7,7.0),
  quote("viet-a","VietABank","Ngân hàng TMCP Việt Á",5.5,5.6),
  quote("vietbank","VietBank","Ngân hàng TMCP Việt Nam Thương Tín",5.4,5.6),
  quote("vikki","Vikki Bank","Ngân hàng Số Vikki",6.0,6.1),
  quote("cimb","CIMB","Ngân hàng TNHH MTV CIMB Việt Nam",0,0),
  quote("uob","UOB","Ngân hàng United Overseas Bank Việt Nam",0,0),
  quote("shinhan","Shinhan Bank","Ngân hàng TNHH MTV Shinhan Việt Nam",0,0),
  quote("woori","Woori Bank","Ngân hàng TNHH MTV Woori Việt Nam",0,0),
];

export const CUSTOM_BANK_ID = "khac";
export function cloneTopBanks(): BankQuote[] { return TOP_BANKS.map((bank) => ({ ...bank })); }
export function findReferenceBank(id: string): BankQuote | undefined {
  return TOP_BANKS.find((bank) => bank.id === id) ?? MORE_BANKS.find((bank) => bank.id === id);
}
const LEGACY_DEFAULT_RATES: Record<string, [number, number]> = {
  mbv: [6.5, 7.0], lpbank: [6.5, 6.7], saigonbank: [6.4, 6.7],
  vpbank: [6.5, 6.6], bacabank: [6.55, 6.6], sacombank: [6.3, 6.5], mb: [4.1, 5.7],
};
export function withCurrentBankRates(bank: BankQuote): BankQuote {
  const legacy = LEGACY_DEFAULT_RATES[bank.id];
  const latest = findReferenceBank(bank.id);
  if (legacy && latest && bank.rate6 === legacy[0] && bank.rate12 === legacy[1]) {
    return { ...bank, rate6: latest.rate6, rate12: latest.rate12, note: latest.note };
  }
  return bank;
}
export function mergeBankOptions(savedBanks: BankQuote[]): BankQuote[] {
  const saved = savedBanks.map(withCurrentBankRates);
  const ids = new Set(saved.map((bank) => bank.id));
  const reference = [...TOP_BANKS, ...MORE_BANKS].filter((bank) => !ids.has(bank.id));
  return [...saved, ...reference];
}
