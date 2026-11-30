export const RATE_AS_OF = "2026-11-30";

export const RATE_SOURCE =
  "Lãi gửi online, trả cuối kỳ, cùng nguồn ngày 30/11/2026. Xếp theo kỳ 12 tháng. Không lấy mức khuyến mại kèm điều kiện (ví dụ một số bảng ghi PVcomBank tới 9%/năm ở kỳ 12–13 tháng). Hãy đối chiếu trên app ngân hàng trước khi gửi — lãi thực tế còn tùy số tiền và kênh gửi.";

export type BankQuote = {
  id: string;
  name: string;
  fullName: string;
  rate6: number;
  rate12: number;
  note: string;
};

/** Bảy ngân hàng có lãi kỳ 12 tháng cao và đủ số kỳ 6 tháng cùng ngày. */
export const TOP_BANKS: BankQuote[] = [
  {
    id: "mbv",
    name: "MBV",
    fullName: "Ngân hàng TNHH MTV Việt Nam Hiện Đại",
    rate6: 6.5,
    rate12: 7,
    note: "Cao nhất kỳ 12 tháng trong nhóm đã đối chiếu. Hôm 30/11 không đổi so với hôm trước.",
  },
  {
    id: "lpbank",
    name: "LPBank",
    fullName: "Ngân hàng TMCP Lộc Phát Việt Nam",
    rate6: 6.5,
    rate12: 6.7,
    note: "Lãi 6 tháng và 12 tháng sát nhau.",
  },
  {
    id: "saigonbank",
    name: "Saigonbank",
    fullName: "Ngân hàng TMCP Sài Gòn Công Thương",
    rate6: 6.4,
    rate12: 6.7,
    note: "Cùng nhóm đầu kỳ 12 tháng, hôm 30/11 không đổi.",
  },
  {
    id: "vpbank",
    name: "VPBank",
    fullName: "Ngân hàng TMCP Việt Nam Thịnh Vượng",
    rate6: 6.5,
    rate12: 6.6,
    note: "Ngân hàng lớn, lãi 6 tháng và 12 tháng gần bằng nhau.",
  },
  {
    id: "bacabank",
    name: "Bắc Á Bank",
    fullName: "Ngân hàng TMCP Bắc Á",
    rate6: 6.55,
    rate12: 6.6,
    note: "Biểu lãi đều nhất. Đang cao nhất kỳ 6 tháng.",
  },
  {
    id: "sacombank",
    name: "Sacombank",
    fullName: "Ngân hàng TMCP Sài Gòn Thương Tín",
    rate6: 6.3,
    rate12: 6.5,
    note: "Lãi tăng nhẹ khi gửi dài hơn, quy mô lớn.",
  },
  {
    id: "mb",
    name: "MB",
    fullName: "Ngân hàng TMCP Quân đội",
    rate6: 4.1,
    rate12: 5.7,
    note: "Kỳ 12 tháng khá trong nhóm ngân hàng lớn. Kỳ 6 tháng thấp hơn rõ, đừng nhìn mỗi một con số.",
  },
];

/** Thêm lựa chọn quen thuộc khi tạo sổ. Không nằm trong top 7. */
export const MORE_BANKS: BankQuote[] = [
  {
    id: "techcombank",
    name: "Techcombank",
    fullName: "Ngân hàng TMCP Kỹ Thương Việt Nam",
    rate6: 5.45,
    rate12: 5.65,
    note: "Biểu lãi rất đều giữa 6 và 12 tháng.",
  },
  {
    id: "hdbank",
    name: "HDBank",
    fullName: "Ngân hàng TMCP Phát triển TP. Hồ Chí Minh",
    rate6: 5,
    rate12: 5.3,
    note: "Lãi đều, mức trung bình.",
  },
  {
    id: "vietcombank",
    name: "Vietcombank",
    fullName: "Ngân hàng TMCP Ngoại thương Việt Nam",
    rate6: 3,
    rate12: 5.4,
    note: "Nhóm Big4. Kỳ dưới 6 tháng thấp vì trần lãi suất.",
  },
  {
    id: "bidv",
    name: "BIDV",
    fullName: "Ngân hàng TMCP Đầu tư và Phát triển Việt Nam",
    rate6: 3,
    rate12: 5.4,
    note: "Nhóm Big4, sát Vietcombank ở kỳ 12 tháng.",
  },
  {
    id: "vietinbank",
    name: "VietinBank",
    fullName: "Ngân hàng TMCP Công Thương Việt Nam",
    rate6: 3,
    rate12: 5.4,
    note: "Nhóm Big4.",
  },
  {
    id: "agribank",
    name: "Agribank",
    fullName: "Ngân hàng Nông nghiệp và Phát triển Nông thôn",
    rate6: 3.5,
    rate12: 5.4,
    note: "Big4, kỳ 6 tháng nhỉnh hơn ba ngân hàng nhà nước còn lại.",
  },
  {
    id: "acb",
    name: "ACB",
    fullName: "Ngân hàng TMCP Á Châu",
    rate6: 4,
    rate12: 4.8,
    note: "Mức niêm yết online thấp hơn nhóm dẫn đầu.",
  },
];

export const CUSTOM_BANK_ID = "khac";

export function cloneTopBanks(): BankQuote[] {
  return TOP_BANKS.map((bank) => ({ ...bank }));
}

export function findReferenceBank(id: string): BankQuote | undefined {
  return TOP_BANKS.find((bank) => bank.id === id) ?? MORE_BANKS.find((bank) => bank.id === id);
}
