export const RATE_AS_OF = "2026-12-08";
export const RATE_SOURCE = "Lãi suất tiền gửi VND cá nhân, kênh trực tuyến (online), trả lãi cuối kỳ; bảng tổng hợp 24HMoney cập nhật 08/12/2026 14:30. Đây là dữ liệu tham khảo theo kỳ hạn, không phải giá trực tiếp từng giây. Xác nhận lại trên ứng dụng ngân hàng trước khi gửi.";
export type BankQuote = { id: string; name: string; fullName: string; rate6: number; rate12: number; note: string };
const quote = (id: string, name: string, fullName: string, rate6: number, rate12: number): BankQuote => ({ id, name, fullName, rate6, rate12, note: "Lãi suất online tham khảo ngày 08/12/2026." });

export const TOP_BANKS: BankQuote[] = [
  quote("saigonbank","Saigonbank","Ngân hàng TMCP Sài Gòn Công Thương",6.9,7.2),
  quote("lpbank","LPBank","Ngân hàng TMCP Lộc Phát Việt Nam",7.0,7.2),
  quote("bacabank","Bắc Á Bank","Ngân hàng TMCP Bắc Á",7.05,7.1),
  quote("vpbank","VPBank","Ngân hàng TMCP Việt Nam Thịnh Vượng",6.2,6.2),
  quote("sacombank","Sacombank","Ngân hàng TMCP Sài Gòn Thương Tín",6.8,7.0),
  quote("mb","MBBank","Ngân hàng TMCP Quân đội",5.7,6.3),
  quote("techcombank","Techcombank","Ngân hàng TMCP Kỹ Thương Việt Nam",6.7,6.9),
];

export const MORE_BANKS: BankQuote[] = [
  { ...quote("mbv","MBV","Ngân hàng TNHH MTV Việt Nam Hiện Đại",0,0), note: "Chưa có mức lãi online trong bảng tham khảo ngày 08/12/2026. Nhập theo biểu lãi thực tế của ngân hàng." },
  quote("bvbank","BVBank","Ngân hàng TMCP Bản Việt",6.7,6.9),
  quote("msb","MSB","Ngân hàng TMCP Hàng Hải Việt Nam",6.3,6.8),
  quote("agribank","Agribank","Ngân hàng Nông nghiệp và Phát triển Nông thôn Việt Nam",6.6,6.8),
  quote("bidv","BIDV","Ngân hàng TMCP Đầu tư và Phát triển Việt Nam",6.6,6.8),
  quote("ocb","OCB","Ngân hàng TMCP Phương Đông",6.4,6.7),
  quote("cimb","CIMB Bank","Ngân hàng TNHH MTV CIMB Việt Nam",6.2,6.6),
  quote("nam-a","Nam Á Bank","Ngân hàng TMCP Nam Á",6.4,6.6),
  quote("shb","SHB","Ngân hàng TMCP Sài Gòn - Hà Nội",6.2,6.5),
  quote("baoviet","Bảo Việt Bank","Ngân hàng TMCP Bảo Việt",6.4,6.5),
  quote("ncb","NCB","Ngân hàng TMCP Quốc Dân",6.2,6.4),
  quote("tpbank","TPBank","Ngân hàng TMCP Tiên Phong",6.0,6.2),
  quote("an-binh","ABBank","Ngân hàng TMCP An Bình",6.25,6.25),
  quote("shinhan","Shinhan Bank","Ngân hàng TNHH MTV Shinhan Việt Nam",5.4,6.2),
  quote("vietbank","VietBank","Ngân hàng TMCP Việt Nam Thương Tín",5.9,6.1),
  quote("vietinbank","VietinBank","Ngân hàng TMCP Công Thương Việt Nam",3.5,5.9),
  quote("vietcombank","Vietcombank","Ngân hàng TMCP Ngoại thương Việt Nam",3.5,5.9),
  quote("woori","Woori Bank","Ngân hàng TNHH MTV Woori Việt Nam",4.5,5.9),
  quote("kienlong","KienlongBank","Ngân hàng TMCP Kiên Long",5.5,5.5),
  quote("acb","ACB","Ngân hàng TMCP Á Châu",4.9,5.7),
  quote("viet-a","Viet A Bank","Ngân hàng TMCP Việt Á",5.1,5.6),
  quote("pvcombank","PVcomBank","Ngân hàng TMCP Đại Chúng Việt Nam",5.3,5.6),
  quote("gpbank","GPBank","Ngân hàng TM TNHH MTV Dầu khí Toàn Cầu",5.25,5.55),
  quote("hdbank","HDBank","Ngân hàng TMCP Phát triển TP. Hồ Chí Minh",5.0,5.3),
  quote("eximbank","Eximbank","Ngân hàng TMCP Xuất Nhập khẩu Việt Nam",5.4,5.3),
  quote("seabank","SeABank","Ngân hàng TMCP Đông Nam Á",4.5,5.0),
  quote("scb","SCB","Ngân hàng TMCP Sài Gòn",2.9,3.7),
  quote("hsbc","HSBC","Ngân hàng TNHH MTV HSBC Việt Nam",2.75,3.25),
  quote("uob","UOB","Ngân hàng United Overseas Bank Việt Nam",7.1,7.1),
  quote("pgbank","PGBank","Ngân hàng TMCP Thịnh vượng và Phát triển",6.9,7.0),
  quote("vib","VIB","Ngân hàng TMCP Quốc tế Việt Nam",5.7,7.0),
  quote("vcbneo","VCBNeo","Ngân hàng số VCBNeo",6.5,7.0),
];

export const CUSTOM_BANK_ID = "khac";
export function cloneTopBanks(): BankQuote[] { return TOP_BANKS.map((bank) => ({ ...bank })); }
export function findReferenceBank(id: string): BankQuote | undefined {
  return TOP_BANKS.find((bank) => bank.id === id) ?? MORE_BANKS.find((bank) => bank.id === id);
}

/** Replace untouched legacy defaults with the current reference rates, but preserve user edits. */
const LEGACY_DEFAULT_RATES: Record<string, [number, number]> = {
  mbv: [6.5, 7.0],
  lpbank: [6.5, 6.7],
  saigonbank: [6.4, 6.7],
  vpbank: [6.5, 6.6],
  bacabank: [6.55, 6.6],
  sacombank: [6.3, 6.5],
  mb: [4.1, 5.7],
};
export function withCurrentBankRates(bank: BankQuote): BankQuote {
  const legacy = LEGACY_DEFAULT_RATES[bank.id];
  const latest = findReferenceBank(bank.id);
  if (legacy && latest && bank.rate6 === legacy[0] && bank.rate12 === legacy[1]) {
    return { ...bank, rate6: latest.rate6, rate12: latest.rate12, note: latest.note };
  }
  return bank;
}

/** Build one deduplicated directory while retaining saved user rate overrides. */
export function mergeBankOptions(savedBanks: BankQuote[]): BankQuote[] {
  const saved = savedBanks.map(withCurrentBankRates);
  const ids = new Set(saved.map((bank) => bank.id));
  const reference = [...TOP_BANKS, ...MORE_BANKS].filter((bank) => !ids.has(bank.id));
  return [...saved, ...reference];
}
