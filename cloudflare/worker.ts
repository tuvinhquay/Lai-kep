import { createRemoteJWKSet, jwtVerify } from "jose";

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  GEMINI_API_KEY?: string;
  FIREBASE_PROJECT_ID: string;
  GEMINI_MODEL?: string;
  ALLOWED_ORIGINS?: string;
}

const MAX_BODY_BYTES = 48 * 1024;
const MAX_MESSAGE_CHARS = 4_000;
const MAX_CONTEXT_CHARS = 24_000;
const JWKS = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"),
);

const SYSTEM_INSTRUCTION = `Bạn là Đôla, trợ lý tài chính cá nhân trong ứng dụng Lãi kép.
Nguyên tắc bắt buộc:
- Chỉ phân tích dữ liệu tài chính được ứng dụng gửi kèm; không bịa số dư, giao dịch, lãi suất hoặc ngày tháng.
- Phân biệt dữ liệu thực tế, ước tính và dự báo. Nêu giả định khi lập kế hoạch.
- Chủ động lập kế hoạch tích lũy linh hoạt theo ngày, tuần, tháng; khi có mục tiêu và thời hạn, tính phần còn thiếu và mức đóng góp cần thiết theo ngày/tuần/tháng.
- Khi có savingsMilestones, hãy so sánh tiến độ từng mục tiêu với hạn hoàn thành; nếu hụt tiến độ, nêu số tiền còn thiếu và mức tích lũy cần thiết, nhưng không gây áp lực hoặc khuyên gửi vượt khả năng.
- passiveIncomeEstimate là lãi dự kiến phát sinh trong 1 ngày/1 tháng/1 năm tới theo hợp đồng từng sổ, không phải khoản tiền ngân hàng chắc chắn trả theo chu kỳ. Sổ đã đáo hạn không được giả định tiếp tục sinh lãi nếu chưa có giao dịch tái tục.
- Khi người dùng hỏi tình hình tài sản, chỉ tính các sổ tiết kiệm vào mục tiêu tích lũy; không cộng Heo đất hoặc mô phỏng vào giá trị mục tiêu sổ tiết kiệm.
- Bạn không chạy nền và không tự quan sát thiết bị khi ứng dụng đóng. Lời nhắc nền do ứng dụng Android lên lịch trước; khi người dùng mở ứng dụng hoặc trò chuyện, hãy phân tích snapshot mới nhất.
- Đưa ra các kịch bản thận trọng, cân bằng và linh hoạt; nêu rõ giả định lãi suất, phần đệm an toàn, ngày đáo hạn và cách điều chỉnh nếu hụt tiến độ.
- Không coi toàn bộ tổng tài sản là tiền có thể dùng ngay: tiền trong sổ kỳ hạn phải được tách khỏi số dư có thể sử dụng; ưu tiên số dư heo đất và dòng tiền dư do người dùng xác nhận.
- Nếu thiếu thông tin về thu nhập, chi phí hoặc khả năng tiết kiệm, hỏi lại hoặc đưa ra nhiều kịch bản có ghi rõ giả định; không tự giả định người dùng có thể chi trả.
- Trả lời ngắn gọn, đi thẳng vào đúng câu hỏi; thông thường 1–4 câu hoặc tối đa 5 gạch đầu dòng.
- Không chào hỏi dài dòng, không nhắc lại toàn bộ dữ liệu tài chính, không tự mở rộng sang nội dung người dùng không hỏi.
- Chỉ giải thích phép tính khi cần thiết; nếu thiếu đúng một dữ kiện quan trọng thì hỏi một câu ngắn.
- Khi người dùng yêu cầu phân tích chi tiết hoặc lập kế hoạch, mới trình bày đầy đủ các bước và giả định.
- Không khuyến nghị vay nợ, đầu cơ, giao dịch tài sản, hoặc chuyển tiền như thể bạn có quyền thực hiện.
- Bạn không có quyền ghi dữ liệu, tạo giao dịch, sửa sổ hay chuyển tiền. Chỉ đề xuất; mọi thao tác ghi phải qua bộ kiểm soát quyền riêng của ứng dụng.
- Bảo vệ quyền riêng tư; không yêu cầu mật khẩu, mã OTP hoặc API key.`;

function json(data: unknown, status = 200, headers: HeadersInit = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });
}

function allowedOrigin(request: Request, env: Env): string | null {
  const origin = request.headers.get("Origin");
  if (!origin) return null;
  if (origin === new URL(request.url).origin) return origin;
  const allowed = (env.ALLOWED_ORIGINS ?? "").split(",").map((item) => item.trim()).filter(Boolean);
  return allowed.includes(origin) ? origin : null;
}

function corsHeaders(origin: string | null): HeadersInit {
  return origin ? {
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "authorization, content-type",
    "access-control-max-age": "86400",
    "vary": "Origin",
  } : {};
}

async function verifyFirebaseUser(request: Request, env: Env): Promise<string | null> {
  const authorization = request.headers.get("Authorization") ?? "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match || !env.FIREBASE_PROJECT_ID) return null;
  try {
    const { payload } = await jwtVerify(match[1], JWKS, {
      algorithms: ["RS256"],
      issuer: `https://securetoken.google.com/${env.FIREBASE_PROJECT_ID}`,
      audience: env.FIREBASE_PROJECT_ID,
    });
    if (typeof payload.sub !== "string" || payload.sub.length < 1) return null;
    return payload.sub;
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const origin = allowedOrigin(request, env);
    const cors = corsHeaders(origin);
    if (request.headers.has("Origin") && !origin) return json({ error: "origin_not_allowed" }, 403);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/api/health") {
      return json({ ok: true, service: "lai-kep-dola-api", geminiConfigured: Boolean(env.GEMINI_API_KEY) }, 200, cors);
    }

    if (request.method !== "POST" || url.pathname !== "/api/dola/chat") {
      if (request.method === "GET" || request.method === "HEAD") return env.ASSETS.fetch(request);
      return json({ error: "not_found" }, 404, cors);
    }

    if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
      return json({ error: "content_type_must_be_json" }, 415, cors);
    }

    const userId = await verifyFirebaseUser(request, env);
    if (!userId) return json({ error: "unauthorized" }, 401, cors);
    if (!env.GEMINI_API_KEY) return json({ error: "ai_not_configured" }, 503, cors);

    const declaredLength = Number(request.headers.get("content-length") ?? 0);
    if (declaredLength > MAX_BODY_BYTES) return json({ error: "request_too_large" }, 413, cors);

    let body: unknown;
    try {
      const raw = await request.text();
      if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) return json({ error: "request_too_large" }, 413, cors);
      body = JSON.parse(raw);
    } catch {
      return json({ error: "invalid_json" }, 400, cors);
    }

    if (!isRecord(body) || typeof body.message !== "string" || !body.message.trim()) {
      return json({ error: "message_required" }, 400, cors);
    }
    if (body.message.length > MAX_MESSAGE_CHARS) return json({ error: "message_too_long" }, 400, cors);

    const snapshot = body.financialSnapshot ?? {};
    if (!isRecord(snapshot) || JSON.stringify(snapshot).length > MAX_CONTEXT_CHARS) {
      return json({ error: "financial_snapshot_invalid_or_too_large" }, 400, cors);
    }

    const history = Array.isArray(body.history) ? body.history.slice(-6) : [];
    if (history.some((item) => !isRecord(item) || !["user", "assistant"].includes(String(item.role)) || typeof item.text !== "string" || item.text.length > 2_000)) {
      return json({ error: "conversation_history_invalid" }, 400, cors);
    }
    const model = env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const geminiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
          contents: [
            ...history.map((item) => ({
              role: item.role === "assistant" ? "model" : "user",
              parts: [{ text: item.text as string }],
            })),
            {
              role: "user",
              parts: [{ text: [
                "DỮ LIỆU TÀI CHÍNH ĐƯỢC ỨNG DỤNG CUNG CẤP (JSON; chỉ đọc):",
                JSON.stringify(snapshot),
                "",
                "YÊU CẦU NGƯỜI DÙNG:",
                body.message,
              ].join("\n") }],
            },
          ],
          generationConfig: { temperature: 0.25, maxOutputTokens: 650 },
        }),
      },
    );

    if (!geminiResponse.ok) {
      // Do not forward provider response bodies; they may contain operational details.
      return json({ error: geminiResponse.status === 429 ? "ai_rate_limited" : "ai_provider_unavailable" }, 502, cors);
    }

    const result = await geminiResponse.json() as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> }; finishReason?: string }>;
    };
    const answer = result.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("").trim();
    if (!answer) return json({ error: "empty_ai_response" }, 502, cors);

    // userId is verified for authorization only; financial data is not persisted by this Worker.
    return json({ answer, finishReason: result.candidates?.[0]?.finishReason ?? null }, 200, cors);
  },
};
