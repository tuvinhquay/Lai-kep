import { useCallback, useEffect, useState } from "react";
import { Activity, Plus, RefreshCw, Trash2, Wifi, WifiOff } from "lucide-react";
import { useSavings } from "@/lib/savings-store";
import { defaultMarketAssets } from "@/lib/market-tools";
import { Button } from "@/components/ui/button";

const money=(v:number,u:string)=>new Intl.NumberFormat("vi-VN",{maximumFractionDigits:4}).format(v)+" "+u;
const stamp=(v:string|null)=>v?new Date(v).toLocaleString("vi-VN"):"Chưa cập nhật";

export function MarketTicker(){
 const assets=useSavings(s=>s.marketAssets).filter(a=>a.visible);
 return <section className="app-market-ticker border-t border-amber-300/20 bg-emerald-950 text-white" aria-label="Theo dõi giá tài sản thị trường">
  <div className="mx-auto max-w-6xl px-4 py-2 lg:px-6"><div className="flex items-center gap-4 overflow-x-auto whitespace-nowrap">
   <span className="shrink-0 rounded-md border border-amber-300/30 bg-amber-400/10 px-2 py-1 text-[10px] font-bold tracking-wider text-amber-200">GIÁ TÀI SẢN</span>
   {assets.map(a=>{const delta=a.price!==null&&a.previousPrice!==null?a.price-a.previousPrice:null;return <span key={a.id} className="inline-flex shrink-0 items-center gap-2 text-xs">
    <strong>{a.name}</strong><b className="text-amber-200">{a.price===null?"Đang chờ dữ liệu":money(a.price,a.unit)}</b>
    <span className={delta===null?"text-emerald-200":delta>=0?"text-emerald-300":"text-rose-300"}>{delta===null?"—":(delta>=0?"+":"")+new Intl.NumberFormat("vi-VN",{maximumFractionDigits:3}).format(delta)}{a.price!==null&&a.previousPrice!==null&&a.previousPrice!==0?" ("+((delta!/a.previousPrice)*100).toFixed(2)+"%)":""}</span>
    <small className="text-emerald-100/60">{stamp(a.updatedAt)}</small>
   </span>;})}
  </div></div>
 </section>;
}

export function MarketTrackerPanel(){
 const assets=useSavings(s=>s.marketAssets),endpoint=useSavings(s=>s.marketEndpoint),setAssets=useSavings(s=>s.setMarketAssets),setEndpoint=useSavings(s=>s.setMarketEndpoint);
 const [url,setUrl]=useState(endpoint),[status,setStatus]=useState("Chưa kết nối nguồn giá. Cấu hình máy chủ dữ liệu thị trường để tự động cập nhật."),[busy,setBusy]=useState(false),[autoRefresh,setAutoRefresh]=useState(true),[drafts,setDrafts]=useState<Record<string,string>>({});
 const [newSymbol,setNewSymbol]=useState(""),[newName,setNewName]=useState(""),[newUnit,setNewUnit]=useState("VND"),[newPrice,setNewPrice]=useState("");
 useEffect(()=>{const current=useSavings.getState().marketAssets;const known=new Set(current.map(a=>a.symbol));const missing=defaultMarketAssets.filter(a=>!known.has(a.symbol));if(missing.length)useSavings.getState().setMarketAssets([...current,...missing.map(a=>({...a}))]);},[]);
 const refresh=useCallback(async()=>{
  const savedEndpoint=useSavings.getState().marketEndpoint;
  if(!savedEndpoint.trim()){setStatus("Chưa có endpoint nguồn giá. Không hiển thị số liệu giả; hãy kết nối nguồn DNSE hoặc máy chủ dữ liệu của bạn.");return;}
  let target:URL;try{target=new URL(savedEndpoint);if(target.protocol!=="https:")throw new Error();}catch{setStatus("Endpoint phải là URL HTTPS hợp lệ.");return;}
  setBusy(true);const controller=new AbortController(),timer=window.setTimeout(()=>controller.abort(),7000);
  try{const response=await fetch(target,{signal:controller.signal,headers:{Accept:"application/json"}});if(!response.ok)throw new Error("HTTP "+response.status);
   const payload=await response.json() as Record<string,unknown>,data=(payload.data&&typeof payload.data==="object"?payload.data:payload) as Record<string,unknown>;
   const current=useSavings.getState().marketAssets;let count=0;
   const next=current.map(a=>{const raw=data[a.symbol];if(!raw||typeof raw!=="object")return a;const quote=raw as {price?:unknown;previousPrice?:unknown;change?:unknown;updatedAt?:unknown};const price=Number(quote.price);if(!Number.isFinite(price)||price<0)return a;count++;const previousRaw=quote.previousPrice!==undefined?Number(quote.previousPrice):quote.change!==undefined?price-Number(quote.change):a.price;const previous=previousRaw===null?null:Number(previousRaw);return {...a,previousPrice:previous!==null&&Number.isFinite(previous)?previous:a.price,price,updatedAt:typeof quote.updatedAt==="string"?quote.updatedAt:new Date().toISOString(),source:"automatic" as const};});
   if(!count)throw new Error("Không tìm thấy mã trùng watchlist hoặc trường price");
   useSavings.getState().setMarketAssets(next);setStatus("Đã nhận dữ liệu tự động cho "+count+" mã · "+new Date().toLocaleTimeString("vi-VN")+".");
  }catch(e){setStatus("Nguồn giá chưa kết nối hoặc lỗi mạng ("+(e instanceof Error?e.message:"lỗi không xác định")+"). Giữ nguyên giá gần nhất; ứng dụng vẫn hoạt động offline.");}
  finally{clearTimeout(timer);setBusy(false);}
 },[]);
 useEffect(()=>{if(!autoRefresh||!endpoint.trim())return;void refresh();const timer=window.setInterval(()=>void refresh(),15000);return()=>window.clearInterval(timer);},[autoRefresh,endpoint,refresh]);
 function savePrice(id:string){const raw=drafts[id]??"",value=Number(raw.replace(/\s/g,"").replace(",", "."));if(!raw.trim()||!Number.isFinite(value)||value<0){setStatus("Giá nhập không hợp lệ.");return;}setAssets(assets.map(a=>a.id===id?{...a,previousPrice:a.price,price:value,updatedAt:new Date().toISOString(),source:"manual"}:a));setDrafts(p=>({...p,[id]:""}));setStatus("Đã lưu giá nhập tay trên thiết bị.");}
 function addAsset(){const code=newSymbol.trim().toUpperCase(),label=newName.trim(),value=newPrice.trim()?Number(newPrice.replace(/\s/g,"").replace(",", ".")):null;if(!code||!label||assets.some(a=>a.symbol===code)){setStatus("Mã/tên không hợp lệ hoặc mã đã tồn tại.");return;}if(value!==null&&(!Number.isFinite(value)||value<0)){setStatus("Giá ban đầu không hợp lệ.");return;}setAssets([...assets,{id:"custom-"+code.toLowerCase(),symbol:code,name:label,unit:newUnit.trim()||"đơn vị",price:value,previousPrice:null,updatedAt:value===null?null:new Date().toISOString(),source:value===null?"none":"manual",visible:true,custom:true}]);setNewSymbol("");setNewName("");setNewPrice("");setStatus("Đã thêm tài sản.");}
 return <section className="panel p-4">
  <div className="flex items-center gap-2"><Activity className="size-5 text-emerald-800"/><div><h2 className="font-semibold">Theo dõi giá tài sản thị trường</h2><p className="text-xs text-muted">Mã cổ phiếu tham khảo trên thị trường DNSE, cùng USD/VND, vàng, bạc, USDT và BTC.</p></div></div>
  <div className="mt-3 rounded-xl bg-emerald-950/5 p-3">
   <label className="block text-sm font-medium">Địa chỉ HTTPS của máy chủ dữ liệu thị trường<input className="mt-1 h-10 w-full rounded-lg border px-3" value={url} onChange={e=>setUrl(e.target.value)} placeholder="https://your-secure-market-proxy.example/prices"/></label>
   <p className="mt-1 text-xs text-muted">Máy chủ trả JSON dạng <code>{"{ \"ACB\": { \"price\": 25.4, \"previousPrice\": 25.1 }, \"FPT\": { \"price\": 120.5 } }"}</code>. Giá cổ phiếu tính theo nghìn đồng/cổ phiếu. Nguồn DNSE cần API Key/Secret và chữ ký ở máy chủ bảo mật; không nhập khóa bí mật trực tiếp vào app.</p>
   <div className="mt-2 flex flex-wrap items-center gap-2"><Button size="sm" variant="secondary" onClick={()=>{setEndpoint(url.trim());setStatus("Đã lưu endpoint. Đang thử lấy dữ liệu…");}}>Lưu nguồn dữ liệu</Button><Button size="sm" onClick={()=>void refresh()} disabled={busy}><RefreshCw className="size-4"/>{busy?"Đang cập nhật…":"Cập nhật ngay"}</Button><label className="ml-auto flex items-center gap-2 text-xs"><input type="checkbox" checked={autoRefresh} onChange={e=>setAutoRefresh(e.target.checked)}/> Tự làm mới mỗi 15 giây</label></div>
  </div>
  <p role="status" className="mt-2 flex items-center gap-2 text-xs text-muted">{endpoint?<Wifi className="size-4"/>:<WifiOff className="size-4"/>}{status}</p>
  <div className="mt-3 flex flex-col gap-2">{assets.map(a=><div key={a.id} className="rounded-xl border border-border bg-white/60 p-3">
   <div className="flex items-center justify-between gap-2"><label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={a.visible} onChange={e=>setAssets(assets.map(x=>x.id===a.id?{...x,visible:e.target.checked}:x))}/>{a.name}<small className="text-muted">{a.symbol}</small></label><span className="text-[10px] text-muted">{a.source==="automatic"?"Giá tự động":a.source==="manual"?"Giá nhập tay":"Chưa có kết nối"}</span></div>
   <div className="mt-1 flex flex-wrap justify-between gap-2 text-xs"><strong>{a.price===null?"Chưa có giá":money(a.price,a.unit)}</strong><span className="text-muted">{stamp(a.updatedAt)}</span></div>
   <div className="mt-2 flex gap-2"><input aria-label={"Giá mới "+a.name} className="h-9 min-w-0 flex-1 rounded-lg border px-2 text-sm" inputMode="decimal" placeholder="Nhập giá mới" value={drafts[a.id]??""} onChange={e=>setDrafts(p=>({...p,[a.id]:e.target.value}))}/><Button size="sm" variant="secondary" onClick={()=>savePrice(a.id)}>Lưu giá</Button><Button size="sm" variant="ghost" onClick={()=>setAssets(assets.filter(x=>x.id!==a.id))} aria-label={"Xóa "+a.name}><Trash2 className="size-4"/></Button></div>
  </div>)}</div>
  <div className="mt-3 rounded-xl border border-dashed border-border p-3"><h3 className="text-sm font-semibold">Thêm tài sản</h3><div className="mt-2 grid grid-cols-2 gap-2"><input className="h-10 rounded-lg border px-2 text-sm" placeholder="Mã: VNM, ETF…" value={newSymbol} onChange={e=>setNewSymbol(e.target.value)}/><input className="h-10 rounded-lg border px-2 text-sm" placeholder="Tên tài sản" value={newName} onChange={e=>setNewName(e.target.value)}/><input className="h-10 rounded-lg border px-2 text-sm" placeholder="Đơn vị" value={newUnit} onChange={e=>setNewUnit(e.target.value)}/><input className="h-10 rounded-lg border px-2 text-sm" placeholder="Giá ban đầu (tùy chọn)" value={newPrice} onChange={e=>setNewPrice(e.target.value)}/></div><Button className="mt-2" size="sm" onClick={addAsset}><Plus className="size-4"/>Thêm tài sản</Button></div>
  <p className="mt-3 text-xs text-muted">ZaloPay cung cấp tài khoản chứng khoán do DNSE vận hành. Danh sách mã bên trên là watchlist tham khảo, không phải danh mục chính thức đầy đủ hay xác nhận mã nào đang được mở giao dịch trong tài khoản của bạn. DNSE cung cấp dữ liệu realtime qua WebSocket nhưng yêu cầu API Key/Secret; cần máy chủ proxy bảo mật để cấp giá thật. Tự làm mới 15 giây chỉ là chu kỳ hỏi proxy, không bảo đảm dữ liệu sàn cập nhật mỗi 15 giây. Đây là thông tin tham khảo, không phải lệnh giao dịch hay khuyến nghị đầu tư.</p>
 </section>;
}
