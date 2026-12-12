export type SmallSavingsProductType = "online-term" | "flexible-deposit" | "contribution";

export type SmallSavingsProduct = {
  id: string;
  bankName: string;
  productName: string;
  type: SmallSavingsProductType;
  minimumInitialVnd: number;
  minimumSubsequentVnd?: number;
  sourceUrl: string;
  sourceLabel: string;
  note: string;
};

export const SMALL_SAVINGS_PRODUCTS_AS_OF = "2026-12-12";

/**
 * Product-specific reference data, not a universal minimum for every product
 * offered by each bank. Verify the current terms in the bank app before deposit.
 */
export const SMALL_SAVINGS_PRODUCTS: SmallSavingsProduct[] = [
  {
    id: "nam-a-online",
    bankName: "Nam A Bank",
    productName: "Tiết kiệm Online",
    type: "online-term",
    minimumInitialVnd: 100_000,
    sourceUrl: "https://www.namabank.com.vn/tiet-kiem-online",
    sourceLabel: "Trang sản phẩm Nam A Bank",
    note: "Trang sản phẩm công bố số tiền tối thiểu 100.000đ; khách hàng cần có tài khoản và dịch vụ ngân hàng điện tử.",
  },
  {
    id: "mb-flexible",
    bankName: "MB",
    productName: "Tiền gửi linh hoạt",
    type: "flexible-deposit",
    minimumInitialVnd: 200_000,
    sourceUrl: "https://www.mbbank.com.vn/tin-tuc/blog/mo-so-tiet-kiem-can-bao-nhieu-tien",
    sourceLabel: "Thông tin sản phẩm trên website MB",
    note: "Mức 200.000đ áp dụng cho sản phẩm Tiền gửi linh hoạt; sản phẩm tiền gửi số cố định có thể yêu cầu mức khác.",
  },
  {
    id: "tpbank-contribution",
    bankName: "TPBank",
    productName: "Tiết kiệm Gửi góp",
    type: "contribution",
    minimumInitialVnd: 100_000,
    minimumSubsequentVnd: 50_000,
    sourceUrl: "https://tpb.vn/wps/portal/vni/faqs/ngan-hang-ca-nhan",
    sourceLabel: "FAQ chính thức TPBank",
    note: "Lần gửi đầu tối thiểu 100.000đ; các lần gửi tiếp theo tối thiểu 50.000đ. Đây là sản phẩm gửi góp.",
  },
  {
    id: "agribank-contribution",
    bankName: "Agribank",
    productName: "Tiết kiệm gửi góp không theo định kỳ",
    type: "contribution",
    minimumInitialVnd: 100_000,
    sourceUrl: "https://www.agribank.com.vn/vn/ca-nhan/san-pham/dtl1/%21ut/p/z0/jYzBCsIwEES_psdlY6mtHkVE6UkRoc1F1hqSNbppJYr-vaX1LN5m3jwGNVaohZ5sKXIQuva91vkxnayyTbZX2_VUzdQuL8pDWsxTtVRYov4t9A986Tq9QN0EieYVsSJ7IvGJagjEkSTKPhgiGwGydx63oX55BM_mNrAxDoMNLXgXxEJ0JsCZxYF__2dh63X9Ab2LhIM%21/",
    sourceLabel: "Trang sản phẩm Agribank",
    note: "Sản phẩm gửi góp công bố mức tối thiểu 100.000đ; điều kiện và kỳ hạn theo sản phẩm Agribank.",
  },
  {
    id: "bvbank-dong-hanh",
    bankName: "BVBank",
    productName: "Tiết kiệm Tích lũy Đồng Hành trực tuyến",
    type: "contribution",
    minimumInitialVnd: 100_000,
    sourceUrl: "https://bvbank.net.vn/wp-content/uploads/2026/08/TnC-TIET-KIEM-TRUC-TUYEN.pdf",
    sourceLabel: "Điều khoản tiền gửi trực tuyến BVBank (PDF)",
    note: "Mức 100.000đ áp dụng riêng cho sản phẩm Tích lũy Đồng Hành; tiền gửi trực tuyến thông thường trong cùng tài liệu có mức tối thiểu cao hơn.",
  },
  {
    id: "shb-contribution",
    bankName: "SHB",
    productName: "Tiết kiệm gửi góp online",
    type: "contribution",
    minimumInitialVnd: 200_000,
    minimumSubsequentVnd: 200_000,
    sourceUrl: "https://www.shb.com.vn/tiet-kiem-gui-gop-online/",
    sourceLabel: "Trang sản phẩm SHB",
    note: "Mức gửi tối thiểu 200.000đ cho lần đầu và các lần tiếp theo; đây là sản phẩm gửi góp online.",
  },
];
