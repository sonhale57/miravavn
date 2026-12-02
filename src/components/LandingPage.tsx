"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";

type Language = "vi" | "en";
type CategoryKey = "startup" | "sme" | "bidding";
type Action = { icon: string; title: string; desc: string; action: "consult" | "calc" | "bid" };
type Category = { name: string; badge: string; title: string; highlight: string; desc: string; cta: string; actions: Action[] };
type ChatMessage = { sender: "user" | "bot"; text: string };
type Identity = { name: string; tagline: string; hotline: string; email?: string };

const categoryData: Record<Language, Record<CategoryKey, Category>> = {
  vi: {
    startup: {
      name: "Khởi sự kinh doanh",
      badge: "Dành cho Nhà Khởi Nghiệp & Startup",
      title: "Bệ phóng vững chắc cho hành trình",
      highlight: "Khởi sự kinh doanh",
      desc: "Giải pháp thành lập doanh nghiệp trọn gói, hoàn thiện pháp lý, hóa đơn điện tử, chữ ký số và chiến lược thuế ban đầu chỉ trong 48 giờ làm việc.",
      cta: "Nhận báo giá gói khởi sự",
      actions: [
        { icon: "fa-file-signature", title: "Đăng ký GPKD", desc: "Cấp phép nhanh trong 3 ngày", action: "consult" },
        { icon: "fa-coins", title: "Dự toán ban đầu", desc: "Ước tính thuế & chi phí", action: "calc" },
        { icon: "fa-book-bookmark", title: "Tra mã ngành", desc: "Chuẩn hóa VSIC 2026", action: "bid" },
        { icon: "fa-user-tie", title: "Gặp chuyên viên", desc: "Tư vấn miễn phí 30 phút", action: "consult" },
      ],
    },
    sme: {
      name: "Doanh nghiệp SME",
      badge: "Quản Trị Doanh Nghiệp Vừa & Nhỏ",
      title: "Chuẩn hóa quản trị và bứt phá",
      highlight: "Tăng trưởng SME",
      desc: "Đồng hành cùng SME với dịch vụ Kế toán trưởng chuyên trách, Pháp chế doanh nghiệp thường xuyên và tối ưu hóa hệ thống vận hành thực tế.",
      cta: "Khám phá gói giải pháp SME",
      actions: [
        { icon: "fa-scale-balanced", title: "Soát xét pháp lý", desc: "Đánh giá rủi ro hợp đồng", action: "consult" },
        { icon: "fa-file-invoice-dollar", title: "Quyết toán thuế", desc: "Tối ưu chi phí hợp lệ", action: "calc" },
        { icon: "fa-chart-pie", title: "Tài chính nội bộ", desc: "Báo cáo dòng tiền tức thì", action: "consult" },
        { icon: "fa-shield-halved", title: "Bảo hộ nhãn hiệu", desc: "Đăng ký sở hữu trí tuệ", action: "consult" },
      ],
    },
    bidding: {
      name: "Dịch vụ Đấu thầu",
      badge: "Hệ Thống Đấu Thầu Chuyên Nghiệp VNEPS",
      title: "Nâng tầm năng lực chiến thắng trong",
      highlight: "Mọi Gói Thầu Lớn",
      desc: "Hỗ trợ lập E-HSDT, rà soát E-HSMT, phân tích hồ sơ và hướng dẫn quy trình đấu thầu qua mạng.",
      cta: "Tư vấn hồ sơ thầu",
      actions: [
        { icon: "fa-magnifying-glass-chart", title: "Săn thầu tiềm năng", desc: "Tư vấn cơ hội phù hợp", action: "bid" },
        { icon: "fa-file-shield", title: "Lập E-HSDT chuẩn", desc: "Rà soát hồ sơ dự thầu", action: "consult" },
        { icon: "fa-calculator", title: "Ước tính giá thầu", desc: "Phân tích điểm hòa vốn", action: "calc" },
        { icon: "fa-certificate", title: "Chứng thư số thầu", desc: "Tư vấn chứng thư số", action: "consult" },
      ],
    },
  },
  en: {
    startup: {
      name: "Business Startup",
      badge: "For Entrepreneurs & Startups",
      title: "Solid foundation for your",
      highlight: "Startup Journey",
      desc: "Full-service business incorporation, legal licensing, digital invoices, tokens, and tax strategy within 48 business hours.",
      cta: "Get Startup Quote",
      actions: [
        { icon: "fa-file-signature", title: "Business License", desc: "Fast issue in 3 days", action: "consult" },
        { icon: "fa-coins", title: "Budget Estimation", desc: "Estimated setup cost", action: "calc" },
        { icon: "fa-book-bookmark", title: "Industry Search", desc: "Standardized VSIC codes", action: "bid" },
        { icon: "fa-user-tie", title: "Meet Specialist", desc: "30-minute free consult", action: "consult" },
      ],
    },
    sme: {
      name: "SME Solutions",
      badge: "Small & Medium Enterprises Management",
      title: "Streamline governance and boost",
      highlight: "SME Growth",
      desc: "Dedicated accounting, regular corporate legal counsel, and operational financial optimization for your business.",
      cta: "Explore SME Solutions",
      actions: [
        { icon: "fa-scale-balanced", title: "Legal Review", desc: "Commercial contract audit", action: "consult" },
        { icon: "fa-file-invoice-dollar", title: "Tax Finalization", desc: "Legitimate cost planning", action: "calc" },
        { icon: "fa-chart-pie", title: "Internal Finance", desc: "Cashflow reporting", action: "consult" },
        { icon: "fa-shield-halved", title: "Trademark Filing", desc: "IP protection", action: "consult" },
      ],
    },
    bidding: {
      name: "Bidding Services",
      badge: "National Procurement VNEPS Hub",
      title: "Enhance your capacity to win",
      highlight: "Major Tenders",
      desc: "Tender dossier review, bid preparation, and guidance for online bidding workflows.",
      cta: "Consult Bidding Dossier",
      actions: [
        { icon: "fa-magnifying-glass-chart", title: "Tender Scouting", desc: "Find suitable opportunities", action: "bid" },
        { icon: "fa-file-shield", title: "E-Bid Drafting", desc: "Review bid documents", action: "consult" },
        { icon: "fa-calculator", title: "Bid Estimator", desc: "Break-even analysis", action: "calc" },
        { icon: "fa-certificate", title: "Digital Certificates", desc: "Certificate consultation", action: "consult" },
      ],
    },
  },
};

const labels = {
  vi: {
    startup: "Khởi sự kinh doanh", sme: "Doanh nghiệp SME", bidding: "Đấu thầu",
    services: "Sản phẩm & Dịch vụ", tools: "Công cụ & Tiện ích", contact: "Liên hệ & Hỗ trợ",
    request: "Yêu cầu tư vấn", quick: "Tiện ích nhanh theo nhu cầu", view: "Đang xem:",
    calc: "Dự toán ngân sách thành lập", search: "Tra cứu mã ngành & Gói thầu", docs: "Tải biểu mẫu pháp lý",
    book: "Đặt lịch tư vấn 1-1", chat: "Chat hỗ trợ trực tuyến",
    dialogTitle: "Dự toán ngân sách trọn gói", capital: "Mức vốn điều lệ dự kiến",
    token: "Chữ ký số Token (3 năm sử dụng)", invoice: "Phần mềm Hóa đơn điện tử (1.000 số)",
    accounting: "Báo cáo thuế & Kế toán 6 tháng đầu", total: "Tổng chi phí ước tính trọn gói:",
    exact: "Đăng ký nhận báo giá chính xác", submit: "Gửi yêu cầu ngay", sending: "Đang gửi...",
    yourName: "Họ tên của Quý khách", phone: "Số điện thoại liên hệ", need: "Nhu cầu tư vấn",
    message: "Lời nhắn / Yêu cầu cụ thể", hello: "Xin chào! Bạn quan tâm đến dịch vụ nào của Mirava?",
    chatPlaceholder: "Nhập câu hỏi của Quý khách...", send: "Gửi",
    success: "Cảm ơn Quý khách! Chúng tôi đã tiếp nhận yêu cầu.",
    askConsult: "Gặp chuyên viên", quickStartup: "Thành lập công ty", quickSme: "Kế toán SME", quickBid: "Hồ sơ thầu E-HSDT",
  },
  en: {
    startup: "Business Startup", sme: "SME Business", bidding: "Bidding",
    services: "Products & Services", tools: "Tools & Utilities", contact: "Contact & Support",
    request: "Request Consultation", quick: "Quick On-Demand Actions", view: "Viewing:",
    calc: "Startup Budget Estimate", search: "Industry & Tender Search", docs: "Legal Templates",
    book: "Book a Consultation", chat: "Chat with Support",
    dialogTitle: "Business Setup Estimate", capital: "Expected charter capital",
    token: "Digital signature token (3 years)", invoice: "E-invoice software (1,000 invoices)",
    accounting: "Tax & accounting (first 6 months)", total: "Estimated total package cost:",
    exact: "Request an accurate quote", submit: "Send Request", sending: "Sending...",
    yourName: "Your name", phone: "Phone number", need: "Service you're interested in",
    message: "Message / Specific request", hello: "Hello! Which Mirava service are you interested in?",
    chatPlaceholder: "Type your question...", send: "Send",
    success: "Thank you! Your request has been received.",
    askConsult: "Talk to a specialist", quickStartup: "Start a company", quickSme: "SME accounting", quickBid: "E-bid documents",
  },
} as const;

const quickReplies = {
  vi: ["Thành lập công ty", "Kế toán SME", "Hồ sơ thầu E-HSDT"],
  en: ["Start a company", "SME accounting", "E-bid documents"],
};

export default function LandingPage() {
  const [language, setLanguage] = useState<Language>("vi");
  const [category, setCategory] = useState<CategoryKey>("startup");
  const [modal, setModal] = useState<"consult" | "calc" | "bid" | null>(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const [chatBusy, setChatBusy] = useState(false);
  const [chatError, setChatError] = useState("");
  const [siteError, setSiteError] = useState("");
  const [leadError, setLeadError] = useState("");
  const [leadSent, setLeadSent] = useState(false);
  const [leadBusy, setLeadBusy] = useState(false);
  const [identity, setIdentity] = useState<Identity>({
    name: "MIRAVA", tagline: "Enterprise & Bidding Hub", hotline: "1900 6888",
  });
  const [estimate, setEstimate] = useState(3450000);
  const [chatInput, setChatInput] = useState("");
  const chatEnd = useRef<HTMLDivElement>(null);
  const data = categoryData[language][category];
  const text = labels[language];
  const serviceDetails = useMemo(() => ({
    startup: ["Thành lập doanh nghiệp 48h", "Chữ ký số & Hóa đơn điện tử", "Đăng ký thuế ban đầu"],
    sme: ["Dịch vụ Kế toán trưởng", "Tối ưu thuế & Pháp chế", "Cố vấn dòng tiền"],
    bidding: ["Tư vấn Lập E-HSDT", "Thẩm định E-HSMT", "Đào tạo đấu thầu qua mạng"],
  }), []);

  useEffect(() => {
    fetch("/api/site")
      .then(async (response) => {
        const result = await response.json() as { identity?: Identity | null; error?: string };
        if (!response.ok) throw new Error(result.error || "Không tải được site identity.");
        if (result.identity) setIdentity((current) => ({ ...current, ...result.identity }));
        setSiteError("");
      })
      .catch((error: unknown) => {
        console.error("Site identity could not be loaded:", error);
        setSiteError(error instanceof Error ? error.message : "Không tải được cài đặt website.");
      });
  }, []);

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  function openConsult() {
    setLeadSent(false);
    setLeadError("");
    setModal("consult");
  }

  function estimateCost() {
    const form = document.getElementById("estimate-form") as HTMLFormElement | null;
    if (!form) return;
    const values = new FormData(form);
    let total = 1500000;
    if (values.get("capital") === "above10") total += 500000;
    if (values.has("token")) total += 1200000;
    if (values.has("invoice")) total += 750000;
    if (values.has("accounting")) total += 3000000;
    setEstimate(total);
  }

  async function submitLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLeadBusy(true);
    setLeadError("");
    const form = event.currentTarget;
    const values = new FormData(form);
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.get("name"),
          phone: values.get("phone"),
          email: values.get("email"),
          service: values.get("service"),
          message: values.get("message"),
          website: values.get("website"),
        }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Không gửi được yêu cầu.");
      setLeadSent(true);
      form.reset();
      window.setTimeout(() => setModal(null), 2200);
    } catch (error) {
      setLeadError(error instanceof Error ? error.message : "Không gửi được yêu cầu.");
    } finally {
      setLeadBusy(false);
    }
  }

  async function sendChat(event?: FormEvent<HTMLFormElement>, quickText?: string) {
    event?.preventDefault();
    const message = (quickText ?? chatInput).trim();
    if (!message || chatBusy) return;
    setChat((previous) => [...previous, { sender: "user", text: message }]);
    setChatInput("");
    setChatBusy(true);
    setChatError("");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, language }),
      });
      const result = await response.json() as { reply?: string; error?: string };
      if (!response.ok || !result.reply) throw new Error(result.error || "Không thể kết nối trợ lý.");
      setChat((previous) => [...previous, { sender: "bot", text: result.reply! }]);
    } catch (error) {
      const messageText = error instanceof Error ? error.message : "Không thể kết nối trợ lý.";
      setChatError(messageText);
      setChat((previous) => [...previous, {
        sender: "bot",
        text: language === "vi" ? "Xin lỗi, hiện chưa thể kết nối trợ lý. Vui lòng thử lại sau hoặc gửi yêu cầu tư vấn." : "Sorry, the assistant is unavailable. Please try again or request a consultation.",
      }]);
    } finally {
      setChatBusy(false);
    }
  }

  function actionClick(action: Action["action"]) {
    if (action === "calc") setModal("calc");
    else if (action === "bid") setModal("bid");
    else openConsult();
  }

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-slate-900 font-sans text-slate-800 antialiased selection:bg-mirava-600 selection:text-white">
      <header className="relative z-40 w-full shrink-0 shadow-sm">
        <div className="border-b border-slate-200/90 bg-slate-100 text-xs text-slate-600">
          <div className="mx-auto flex h-8 max-w-7xl items-center justify-between px-3 sm:h-9 sm:px-6 lg:px-8">
            <div className="no-scrollbar flex h-full flex-nowrap space-x-1 overflow-x-auto py-0.5 sm:space-x-2">
              {(["startup", "sme", "bidding"] as CategoryKey[]).map((key) => (
                <button key={key} onClick={() => setCategory(key)} className={`inline-flex h-full shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 border-transparent px-2.5 font-semibold transition-colors sm:px-4 ${category === key ? "tab-active" : "text-slate-600 hover:text-mirava-600"}`}>
                  <i className={`fa-solid ${key === "startup" ? "fa-rocket" : key === "sme" ? "fa-building-user" : "fa-gavel"} text-xs`} />
                  {text[key]}
                </button>
              ))}
            </div>
            <div className="flex shrink-0 items-center gap-2 pl-2 text-slate-600 sm:gap-4">
              <a href={`tel:${identity.hotline.replace(/\s/g, "")}`} className="hidden items-center gap-1.5 whitespace-nowrap font-medium hover:text-mirava-600 md:flex">
                <i className="fa-solid fa-phone-volume text-mirava-600" /> Hotline: <strong className="text-slate-800">{identity.hotline}</strong>
              </a>
              <span className="hidden text-slate-300 md:inline">|</span>
              <div className="flex items-center rounded border border-slate-200 bg-white p-0.5 shadow-sm">
                {(["vi", "en"] as Language[]).map((lang) => (
                  <button key={lang} onClick={() => setLanguage(lang)} aria-label={lang === "vi" ? "Tiếng Việt" : "English"} className={`rounded px-1.5 py-0.5 text-[11px] font-bold transition-all ${language === lang ? "bg-mirava-50 text-mirava-600" : "text-slate-500 hover:text-slate-800"}`}>
                    {lang === "vi" ? "🇻🇳 VI" : "🇬🇧 EN"}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <nav className="glass-nav border-b border-slate-200">
          <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
            <div className="flex h-14 items-center justify-between sm:h-16">
              <div className="flex shrink-0 items-center gap-3 lg:gap-7">
                <a href="/" className="group flex shrink-0 items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-md bg-gradient-to-tr from-mirava-700 via-mirava-600 to-rose-500 text-xl font-extrabold text-white shadow-md shadow-mirava-600/30 transition-transform group-hover:scale-105 sm:h-10 sm:w-10 sm:text-2xl">M</span>
                  <span className="flex flex-col">
                    <span className="whitespace-nowrap text-lg font-extrabold leading-normal tracking-wider text-slate-900 sm:text-xl">{identity.name}</span>
                    <span className="hidden whitespace-nowrap text-[9px] font-bold uppercase tracking-widest text-mirava-600 sm:inline">{identity.tagline}</span>
                  </span>
                </a>
                <div className="hidden items-center space-x-1 lg:flex">
                  <div className="dropdown-parent relative">
                    <button className="flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-mirava-600 xl:px-4">{text.services}<i className="fa-solid fa-chevron-down text-[10px] opacity-70" /></button>
                    <div className="dropdown-menu absolute left-0 top-full w-[620px] pt-2 xl:w-[680px]">
                      <div className="flex overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
                        <div className="w-5/12 space-y-1 bg-slate-50/70 p-3">
                          <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">{language === "vi" ? "Danh mục giải pháp" : "Solution categories"}</div>
                          {(["startup", "sme", "bidding"] as CategoryKey[]).map((key) => (
                            <button key={key} onMouseEnter={() => setCategory(key)} onClick={() => setCategory(key)} className={`flex w-full items-center justify-between rounded-md p-2.5 text-left text-sm transition-all ${category === key ? "menu-category-active" : "text-slate-700 hover:bg-white hover:text-mirava-600"}`}>
                              <span className="flex items-center gap-2.5 truncate"><i className={`fa-solid ${key === "startup" ? "fa-rocket" : key === "sme" ? "fa-chart-line" : "fa-gavel"} w-4 text-center`} />{text[key]}</span>
                              <i className="fa-solid fa-chevron-right ml-1 text-xs opacity-60" />
                            </button>
                          ))}
                        </div>
                        <div className="flex w-7/12 flex-col justify-between bg-white p-4">
                          <div>
                            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-mirava-700"><i className="fa-solid fa-star text-xs text-amber-500" />{text.services}: {text[category]}</div>
                            <div className="space-y-1">
                              {serviceDetails[category].map((item) => <button key={item} onClick={openConsult} className="group w-full rounded-md border border-transparent p-2.5 text-left transition-all hover:border-rose-100 hover:bg-rose-50/60"><span className="flex items-center justify-between text-[13px] font-bold leading-snug text-slate-800 group-hover:text-mirava-600">{item}<i className="fa-solid fa-arrow-right text-[10px] opacity-0 transition-opacity group-hover:opacity-100" /></span><span className="mt-1 block text-[11px] leading-normal text-slate-500">{language === "vi" ? "Giải pháp chuyên nghiệp, phù hợp nhu cầu doanh nghiệp" : "Professional services tailored to your business needs"}</span></button>)}
                            </div>
                          </div>
                          <button onClick={openConsult} className="flex justify-between border-t border-slate-100 pt-3 text-xs text-slate-500"><span>{language === "vi" ? "Cần giải pháp riêng?" : "Need a tailored solution?"}</span><strong className="text-mirava-600">{text.askConsult} →</strong></button>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="dropdown-parent relative">
                    <button className="flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-mirava-600 xl:px-4">{text.tools}<i className="fa-solid fa-chevron-down text-[10px] opacity-70" /></button>
                    <div className="dropdown-menu absolute left-0 top-full w-64 pt-2">
                      <div className="space-y-1 rounded-lg border border-slate-100 bg-white p-2 shadow-xl">
                        <button onClick={() => setModal("calc")} className="flex w-full items-center gap-3 whitespace-nowrap rounded-md p-2 text-left text-sm hover:bg-mirava-50"><i className="fa-solid fa-calculator w-5 text-center text-mirava-600" />{text.calc}</button>
                        <button onClick={() => setModal("bid")} className="flex w-full items-center gap-3 whitespace-nowrap rounded-md p-2 text-left text-sm hover:bg-mirava-50"><i className="fa-solid fa-magnifying-glass w-5 text-center text-mirava-600" />{text.search}</button>
                        <button onClick={openConsult} className="flex w-full items-center gap-3 whitespace-nowrap rounded-md p-2 text-left text-sm hover:bg-mirava-50"><i className="fa-solid fa-file-arrow-down w-5 text-center text-mirava-600" />{text.docs}</button>
                      </div>
                    </div>
                  </div>
                  <div className="dropdown-parent relative">
                    <button className="flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-mirava-600 xl:px-4">{text.contact}<i className="fa-solid fa-chevron-down text-[10px] opacity-70" /></button>
                    <div className="dropdown-menu absolute left-0 top-full w-60 pt-2">
                      <div className="space-y-1 rounded-lg border border-slate-100 bg-white p-2 shadow-xl">
                        <button onClick={openConsult} className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-md p-2 text-left text-sm hover:bg-mirava-50"><i className="fa-solid fa-calendar-check w-5 text-center text-mirava-600" />{text.book}</button>
                        <button onClick={() => setChatOpen(true)} className="flex w-full items-center gap-2.5 whitespace-nowrap rounded-md p-2 text-left text-sm hover:bg-mirava-50"><i className="fa-solid fa-comments w-5 text-center text-mirava-600" />{text.chat}</button>
                        <div className="rounded-md bg-slate-50 p-2.5 text-xs text-slate-500"><strong className="text-slate-700">CSKH:</strong> {identity.hotline} (24/7)</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center space-x-1.5 sm:space-x-3">
                <button onClick={() => setSearchOpen((open) => !open)} title="Search" className="flex h-8 w-8 items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-slate-100 hover:text-mirava-600 sm:h-9 sm:w-9"><i className="fa-solid fa-magnifying-glass text-sm sm:text-base" /></button>
                <button onClick={openConsult} className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-gradient-to-r from-mirava-600 to-mirava-700 px-3 py-2 text-xs font-semibold text-white shadow-md shadow-mirava-600/30 transition-all hover:-translate-y-0.5 hover:from-mirava-700 hover:to-mirava-800 sm:px-4 sm:py-2.5 sm:text-sm"><i className="fa-solid fa-paper-plane text-xs" /><span className="hidden sm:inline">{text.request}</span><span className="sm:hidden">{language === "vi" ? "Tư vấn" : "Consult"}</span></button>
                <button onClick={() => setMobileMenu((open) => !open)} aria-label="Toggle menu" className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-100 text-slate-700 sm:h-9 sm:w-9 lg:hidden"><i className={`fa-solid ${mobileMenu ? "fa-xmark" : "fa-bars"} text-sm`} /></button>
              </div>
            </div>
          </div>
          {searchOpen && <div className="border-t border-slate-200 bg-white px-4 py-2.5 shadow-inner"><div className="mx-auto flex max-w-4xl items-center gap-3"><i className="fa-solid fa-magnifying-glass shrink-0 text-slate-400" /><input autoFocus placeholder={language === "vi" ? "Tìm kiếm dịch vụ..." : "Search services..."} className="w-full py-1 text-sm text-slate-800 outline-none" /><button onClick={() => setSearchOpen(false)} className="shrink-0 text-xs font-semibold uppercase text-slate-400">{language === "vi" ? "Đóng" : "Close"}</button></div></div>}
          {mobileMenu && <div className="max-h-[75vh] space-y-3 overflow-y-auto border-t border-slate-200 bg-white p-3 sm:p-4 lg:hidden">
            <div className="px-2 text-[11px] font-bold uppercase text-slate-400">{text.services}</div>
            {(["startup", "sme", "bidding"] as CategoryKey[]).map((key) => <button key={key} onClick={() => { setCategory(key); setMobileMenu(false); }} className="block w-full rounded-md px-3 py-2 text-left text-sm font-medium hover:bg-slate-50">{text[key]}</button>)}
            <hr className="border-slate-100" />
            <button onClick={() => { setModal("calc"); setMobileMenu(false); }} className="block w-full px-3 py-2 text-left text-sm">{text.calc}</button>
            <button onClick={() => { openConsult(); setMobileMenu(false); }} className="block w-full px-3 py-2 text-left text-sm">{text.book}</button>
            <button onClick={() => { setChatOpen(true); setMobileMenu(false); }} className="block w-full px-3 py-2 text-left text-sm">{text.chat}</button>
            <a href={`tel:${identity.hotline.replace(/\s/g, "")}`} className="block rounded-md bg-rose-50 px-3 py-2 text-sm font-bold text-mirava-700">Hotline: {identity.hotline}</a>
          </div>}
        </nav>
      </header>
      {siteError && <div role="alert" className="fixed bottom-3 left-3 z-30 max-w-[min(28rem,calc(100vw-1.5rem))] rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950 shadow-lg">
        {language === "vi" ? `Chưa tải được site identity từ MySQL: ${siteError}` : `Could not load site identity from MySQL: ${siteError}`}
      </div>}

      <main className="relative flex min-h-0 flex-1 flex-col justify-between overflow-hidden">
        <div className="absolute inset-0 z-0">
          <picture>
            <source media="(max-width: 640px)" srcSet="/Mirava_mobilebg.jpg" />
            <source media="(max-width: 1024px)" srcSet="/Mirava_tabletbg.jpg" />
            <img src="/Mirava_bg.gif" alt="" className="h-full w-full scale-100 object-cover object-center transition-all duration-700" />
          </picture>
          <div className="hero-overlay absolute inset-0" />
        </div>
        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-4 py-2 sm:px-6 sm:py-4 lg:px-8">
          <div className="max-w-2xl text-white">
            <div className="mb-3 inline-flex max-w-full items-center gap-2 whitespace-nowrap rounded-md border border-mirava-500/40 bg-mirava-600/30 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-rose-200 backdrop-blur-md sm:text-xs">
              <span className="h-2 w-2 shrink-0 animate-ping rounded-full bg-rose-400" /><span className="truncate">{data.badge}</span>
            </div>
            <h1 className="mb-3 text-xl font-extrabold leading-snug tracking-wide sm:mb-4 sm:text-3xl sm:leading-tight md:text-4xl lg:text-5xl">{data.title} <span className="text-rose-400 underline decoration-mirava-500/60">{data.highlight}</span></h1>
            <p className="mb-5 line-clamp-3 max-w-xl text-xs font-normal leading-relaxed tracking-wide text-slate-200 sm:mb-6 sm:line-clamp-none sm:text-sm md:text-base">{data.desc}</p>
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <button onClick={openConsult} className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md bg-white px-4 py-2.5 text-xs font-bold tracking-wide text-mirava-700 shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-slate-100 sm:px-6 sm:py-3 sm:text-sm">{data.cta}<i className="fa-solid fa-arrow-right text-[11px]" /></button>
              <button onClick={() => setModal("calc")} className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md border border-white/30 bg-white/15 px-3.5 py-2.5 text-xs font-semibold tracking-wide text-white backdrop-blur-md transition-all duration-200 hover:bg-white/25 sm:px-5 sm:py-3 sm:text-sm"><i className="fa-solid fa-calculator text-rose-300" />{language === "vi" ? "Tính dự toán chi phí" : "Estimate Budget"}</button>
            </div>
          </div>
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl shrink-0 px-3 pb-3 sm:px-6 sm:pb-5 lg:px-8">
          <div className="floating-action-shadow rounded-lg border border-white/60 bg-white/95 p-2.5 backdrop-blur-md sm:p-4">
            <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-1.5 sm:mb-2.5 sm:pb-2">
              <div className="flex min-w-0 items-center gap-1.5 whitespace-nowrap text-xs font-bold text-slate-800 sm:gap-2 sm:text-sm"><i className="fa-solid fa-bolt shrink-0 text-mirava-600" /><span className="truncate">{text.quick}</span></div>
              <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-[11px] text-slate-500"><span className="hidden sm:inline">{text.view}</span><span className="rounded border border-rose-100 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-mirava-700 sm:text-[11px]">{data.name}</span></div>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
              {data.actions.map((item) => <button key={item.title} onClick={() => actionClick(item.action)} className="group flex min-w-0 items-center gap-2.5 overflow-hidden rounded-md border border-slate-200/80 bg-slate-50 p-2.5 text-left transition-all hover:border-rose-200 hover:bg-rose-50/50 sm:gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-rose-100 text-mirava-600 transition-transform group-hover:scale-105"><i className={`fa-solid ${item.icon} text-xs sm:text-sm`} /></span>
                <span className="min-w-0 flex-1 overflow-hidden"><span className="block truncate whitespace-nowrap text-xs font-bold leading-snug text-slate-800 group-hover:text-mirava-600 sm:text-[13px]">{item.title}</span><span className="mt-0.5 block truncate whitespace-nowrap text-[10px] leading-normal text-slate-500 sm:text-[11px]">{item.desc}</span></span>
              </button>)}
            </div>
          </div>
        </div>
      </main>

      {modal === "calc" && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}>
        <section className="relative my-auto w-full max-w-md rounded-lg bg-white p-5 shadow-2xl sm:p-6">
          <button onClick={() => setModal(null)} aria-label="Close" className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded text-slate-400 hover:bg-slate-100"><i className="fa-solid fa-xmark text-lg" /></button>
          <div className="mb-4 flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-md bg-rose-100 text-mirava-600"><i className="fa-solid fa-calculator text-lg" /></span><div><h2 className="text-base font-bold text-slate-900">{text.dialogTitle}</h2><p className="text-xs text-slate-500">{language === "vi" ? "Ước tính theo quy mô & dịch vụ bổ trợ" : "Estimate by business size and add-on services"}</p></div></div>
          <form id="estimate-form" onChange={estimateCost} className="my-3 space-y-3.5">
            <label className="block"><span className="mb-1 block text-xs font-semibold text-slate-700">{text.capital}</span><select name="capital" className="w-full rounded border border-slate-300 p-2 text-xs outline-none focus:ring-2 focus:ring-mirava-600 sm:text-sm"><option value="under10">{language === "vi" ? "Dưới 10 tỷ VNĐ" : "Under VND 10 billion"}</option><option value="above10">{language === "vi" ? "Trên 10 tỷ VNĐ" : "Over VND 10 billion"}</option><option value="branch">{language === "vi" ? "Chi nhánh / VPĐD" : "Branch / Representative office"}</option></select></label>
            <div className="space-y-2 text-xs text-slate-600 sm:text-sm">{[["token", text.token, true], ["invoice", text.invoice, true], ["accounting", text.accounting, false]].map(([name, label, checked]) => <label key={String(name)} className="flex cursor-pointer items-center gap-2"><input name={String(name)} type="checkbox" defaultChecked={Boolean(checked)} className="h-4 w-4 rounded text-mirava-600 focus:ring-mirava-600" />{String(label)}</label>)}</div>
            <div className="rounded-md border border-rose-200 bg-rose-50 p-3.5"><div className="text-xs font-medium text-rose-800">{text.total}</div><div className="mt-0.5 text-2xl font-extrabold text-mirava-700">{estimate.toLocaleString("vi-VN")} VNĐ</div><div className="mt-1 text-[10px] text-rose-600">* {language === "vi" ? "Chi phí chỉ mang tính tham khảo." : "Estimate only; final fees may vary."}</div></div>
          </form>
          <button onClick={openConsult} className="w-full rounded-md bg-mirava-600 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-mirava-700">{text.exact}</button>
        </section>
      </div>}

      {modal === "consult" && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}>
        <section className="relative my-auto max-h-[94dvh] w-full max-w-md overflow-y-auto rounded-lg bg-white p-5 shadow-2xl sm:p-6">
          <button onClick={() => setModal(null)} aria-label="Close" className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded text-slate-400 hover:bg-slate-100"><i className="fa-solid fa-xmark text-lg" /></button>
          <div className="mb-4 flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-md bg-rose-100 text-mirava-600"><i className="fa-solid fa-headset text-lg" /></span><div><h2 className="text-base font-bold text-slate-900">{language === "vi" ? "Liên hệ & Đặt lịch tư vấn" : "Contact & Book a Consultation"}</h2><p className="text-xs text-slate-500">{language === "vi" ? "Chuyên viên Mirava sẽ liên hệ lại" : "A Mirava specialist will contact you"}</p></div></div>
          <form onSubmit={submitLead} className="space-y-3">
            <label className="block"><span className="mb-1 block text-xs font-semibold text-slate-700">{text.yourName}</span><input name="name" required maxLength={160} placeholder="Nguyễn Văn A" className="w-full rounded border border-slate-300 p-2.5 text-sm outline-none focus:ring-2 focus:ring-mirava-600" /></label>
            <label className="block"><span className="mb-1 block text-xs font-semibold text-slate-700">{text.phone}</span><input name="phone" required type="tel" maxLength={40} placeholder="090 123 4567" className="w-full rounded border border-slate-300 p-2.5 text-sm outline-none focus:ring-2 focus:ring-mirava-600" /></label>
            <label className="block"><span className="mb-1 block text-xs font-semibold text-slate-700">Email</span><input name="email" type="email" maxLength={254} placeholder="email@example.com" className="w-full rounded border border-slate-300 p-2.5 text-sm outline-none focus:ring-2 focus:ring-mirava-600" /></label>
            <label className="block"><span className="mb-1 block text-xs font-semibold text-slate-700">{text.need}</span><select name="service" defaultValue={category} className="w-full rounded border border-slate-300 p-2.5 text-sm outline-none focus:ring-2 focus:ring-mirava-600"><option value="startup">{text.startup} / Business Startup</option><option value="sme">{text.sme} / SME</option><option value="bidding">{text.bidding} / Bidding</option></select></label>
            <label className="block"><span className="mb-1 block text-xs font-semibold text-slate-700">{text.message}</span><textarea name="message" rows={2} maxLength={4000} placeholder={language === "vi" ? "Mô tả nhu cầu của bạn..." : "Tell us what you need..."} className="w-full resize-y rounded border border-slate-300 p-2 text-sm outline-none focus:ring-2 focus:ring-mirava-600" /></label>
            <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
            {leadError && <p role="alert" className="text-xs text-red-700">{leadError}</p>}
            {leadSent && <div role="status" className="rounded-md bg-emerald-100 p-2.5 text-center text-xs font-medium text-emerald-800">{text.success}</div>}
            <button disabled={leadBusy} type="submit" className="w-full rounded-md bg-mirava-600 py-2.5 text-sm font-bold text-white shadow-md transition-all hover:bg-mirava-700 disabled:cursor-wait disabled:opacity-60">{leadBusy ? text.sending : text.submit}</button>
          </form>
        </section>
      </div>}

      {modal === "bid" && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}>
        <section className="relative w-full max-w-lg rounded-lg bg-white p-5 shadow-2xl sm:p-6">
          <button onClick={() => setModal(null)} aria-label="Close" className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded text-slate-400 hover:bg-slate-100"><i className="fa-solid fa-xmark text-lg" /></button>
          <div className="mb-4 flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-md bg-rose-100 text-mirava-600"><i className="fa-solid fa-gavel text-lg" /></span><div><h2 className="text-base font-bold text-slate-900">{language === "vi" ? "Tra cứu nhanh hồ sơ thầu" : "Tender Search"}</h2><p className="text-xs text-slate-500">{language === "vi" ? "Để lại thông tin để chuyên viên hỗ trợ tra cứu" : "Request tender research from a specialist"}</p></div></div>
          <p className="mb-4 rounded-md bg-slate-50 p-3 text-sm text-slate-600">{language === "vi" ? "Công cụ tra cứu trực tiếp VNEPS chưa được kết nối. Gửi yêu cầu để Mirava tư vấn cơ hội phù hợp." : "Live VNEPS search is not connected yet. Send a request for tailored assistance."}</p>
          <button onClick={openConsult} className="w-full rounded-md bg-mirava-600 py-2.5 text-sm font-semibold text-white hover:bg-mirava-700">{text.askConsult}</button>
        </section>
      </div>}

      <div className="fixed bottom-4 right-4 z-40 sm:bottom-6 sm:right-6">
        {chatOpen && <section className="absolute bottom-16 right-0 flex max-h-[min(500px,75dvh)] w-[min(360px,calc(100vw-2rem))] flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between bg-gradient-to-r from-mirava-700 to-mirava-600 p-3.5 text-white">
            <div className="flex items-center gap-2.5"><span className="flex h-8 w-8 items-center justify-center rounded-md bg-white/20 text-sm font-bold">M</span><span><strong className="block text-sm leading-tight">Mirava Assistant</strong><small className="flex items-center gap-1 text-[10px] text-rose-100"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />{language === "vi" ? "Trực tuyến sẵn sàng hỗ trợ" : "Online and ready to help"}</small></span></div>
            <button onClick={() => setChatOpen(false)} aria-label="Close chat" className="text-white/80 hover:text-white"><i className="fa-solid fa-xmark" /></button>
          </div>
          <div className="min-h-40 flex-1 space-y-3 overflow-y-auto bg-slate-50 p-3.5 text-xs">
            {chat.length === 0 && <div className="flex items-start gap-2"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-mirava-100 text-[10px] font-bold text-mirava-700">M</span><div className="max-w-[85%] rounded-md rounded-tl-none border border-slate-200/80 bg-white p-2.5 leading-relaxed text-slate-700 shadow-sm">{text.hello}</div></div>}
            {chat.map((item, index) => <div key={`${index}-${item.sender}`} className={`flex items-start gap-2 ${item.sender === "user" ? "justify-end" : ""}`}>
              {item.sender === "bot" && <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-mirava-100 text-[10px] font-bold text-mirava-700">M</span>}
              <div className={`max-w-[85%] whitespace-pre-wrap rounded-md p-2.5 leading-relaxed shadow-sm ${item.sender === "user" ? "rounded-tr-none bg-mirava-600 text-white" : "rounded-tl-none border border-slate-200/80 bg-white text-slate-700"}`}>{item.text}</div>
            </div>)}
            {chatBusy && <div className="text-slate-500">{language === "vi" ? "Đang tìm trong dữ liệu Mirava..." : "Searching Mirava information..."}</div>}
            {chatError && <div role="alert" className="text-[11px] text-red-700">{chatError}</div>}
            {chat.length === 0 && <div className="flex flex-wrap gap-1.5 pl-8 pt-1">{quickReplies[language].map((reply) => <button key={reply} onClick={() => void sendChat(undefined, reply)} className="rounded border border-mirava-200 bg-white px-2.5 py-1 text-[11px] text-mirava-700 transition-colors hover:bg-rose-50">{reply}</button>)}</div>}
            <div ref={chatEnd} />
          </div>
          <form onSubmit={(event) => void sendChat(event)} className="flex items-center gap-2 border-t border-slate-100 bg-white p-2.5">
            <input value={chatInput} onChange={(event) => setChatInput(event.target.value)} maxLength={1200} placeholder={text.chatPlaceholder} className="flex-1 rounded border border-slate-200 px-3 py-2 text-xs outline-none focus:border-mirava-600" />
            <button disabled={chatBusy} aria-label={text.send} type="submit" className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-mirava-600 text-white hover:bg-mirava-700 disabled:opacity-50"><i className="fa-solid fa-paper-plane text-xs" /></button>
          </form>
        </section>}
        <button onClick={() => setChatOpen((open) => !open)} aria-label="Open chat" className="group relative flex h-[3.25rem] w-[3.25rem] items-center justify-center rounded-full bg-gradient-to-tr from-mirava-700 to-mirava-600 text-white shadow-xl transition-all duration-300 hover:scale-105 hover:from-mirava-600 hover:to-rose-500 sm:h-14 sm:w-14">
          <i className={`fa-solid ${chatOpen ? "fa-xmark" : "fa-comment-dots"} text-xl sm:text-2xl`} />
          {!chatOpen && <span className="absolute right-1 top-1 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-400" />}
        </button>
      </div>
    </div>
  );
}
