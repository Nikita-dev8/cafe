import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { QRCodeSVG } from 'qrcode.react';
import './App.css';

const SITE = "https://cafe-delta-tan.vercel.app";
const MY_UPI = "8010388235@okhdfc";
const MY_NAME = "Niksom Innovation Private Limited";
const OWNER_PIN = "1234";
const KITCHEN_PIN = "niksom123"; // Kitchen Password - Fakt Kitchen valyala sangaycha

const MENU = [
  { id: 1, name: "Cold Coffee", price: 120, desc: "Chilled, creamy", emoji: "🧋" },
  { id: 2, name: "Cappuccino", price: 99, desc: "Hot, frothy", emoji: "☕" },
  { id: 3, name: "Oreo Shake", price: 149, desc: "Thick shake", emoji: "🥤" },
  { id: 4, name: "Mango Shake", price: 129, desc: "Fresh mango", emoji: "🥭" },
  { id: 5, name: "Masala Chai", price: 30, desc: "Kulhad chai", emoji: "🍵" },
  { id: 6, name: "Cold Drink", price: 40, desc: "Chilled", emoji: "🥤" },
  { id: 7, name: "Veg Burger", price: 110, desc: "Crispy patty", emoji: "🍔" },
  { id: 8, name: "Cheese Burger", price: 139, desc: "Double cheese", emoji: "🍔" },
  { id: 9, name: "Veg Pizza", price: 199, desc: "Cheese burst", emoji: "🍕" },
  { id: 10, name: "Paneer Pizza", price: 249, desc: "Paneer loaded", emoji: "🍕" },
  { id: 11, name: "Fries", price: 99, desc: "Spicy crispy", emoji: "🍟" },
  { id: 12, name: "Peri Peri Fries", price: 129, desc: "Spicy masala", emoji: "🍟" },
  { id: 13, name: "Veg Sandwich", price: 69, desc: "Grilled", emoji: "🥪" },
  { id: 14, name: "Paneer Sandwich", price: 99, desc: "Grilled paneer", emoji: "🥪" },
  { id: 15, name: "Momos (6)", price: 89, desc: "Steamed / Fried", emoji: "🥟" },
  { id: 16, name: "Veg Maggi", price: 79, desc: "Masala maggi", emoji: "🍜" },
  { id: 17, name: "Cheese Maggi", price: 99, desc: "Cheesy", emoji: "🍜" },
  { id: 18, name: "White Sauce Pasta", price: 149, desc: "Creamy", emoji: "🍝" },
  { id: 19, name: "Brownie", price: 89, desc: "Choco brownie", emoji: "🍫" },
  { id: 20, name: "Ice Cream", price: 59, desc: "Vanilla / Choco", emoji: "🍦" },
];

export default function App() {
  const params = new URLSearchParams(window.location.search);
  const table = params.get('table') || "T05";
  const [view, setView] = useState("menu");
  const [cart, setCart] = useState([]);
  const [order, setOrder] = useState(null);
  const [fly, setFly] = useState(null);
  const [waiterSent, setWaiterSent] = useState(false);
  const [rating, setRating] = useState(0);
  const [tables, setTables] = useState([]);
  const [liveOrders, setLiveOrders] = useState([]);
  const [showPay, setShowPay] = useState(false);
  const [ownerPin, setOwnerPin] = useState("");
  const [ownerUnlocked, setOwnerUnlocked] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }));
  const [showHistory, setShowHistory] = useState(false);
  // Kitchen Password sathi navin state - Juna kahi delete nahi kela
  const [kitchenPin, setKitchenPin] = useState("");
  const [kitchenUnlocked, setKitchenUnlocked] = useState(false);

  const total = cart.reduce((s, i) => s + i.price, 0);
  const tax = Math.round(total * 0.05);
  const grand = total + tax;

  const getISTDate = (d) => {
    try { return new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }); } catch (e) { return String(d).slice(0, 10); }
  };

  useEffect(() => {
    const load = async () => {
      const { data: tData } = await supabase.from('tables').select('*').order('id');
      if (tData && tData.length > 0) setTables(tData);
      else setTables(Array.from({ length: 10 }, (_, i) => ({ id: i + 1, name: `T${String(i + 1).padStart(2, '0')}` })));
      const { data: oData } = await supabase.from('orders').select('*').order('created_at', { ascending: false });
      if (oData) setLiveOrders(oData);
    };
    load();
    const iv = setInterval(load, 3000);
    return () => clearInterval(iv);
  }, []);

  const createRipple = (e) => {
    const button = e.currentTarget;
    const circle = document.createElement("span");
    const diameter = Math.max(button.clientWidth, button.clientHeight);
    const radius = diameter / 2;
    circle.style.width = circle.style.height = `${diameter}px`;
    circle.style.left = `${e.clientX - button.getBoundingClientRect().left - radius}px`;
    circle.style.top = `${e.clientY - button.getBoundingClientRect().top - radius}px`;
    circle.classList.add("ripple");
    button.appendChild(circle);
    setTimeout(() => circle.remove(), 600);
  };

  const sendOrder = async (e) => {
    createRipple(e);
    if (cart.length === 0) return;
    const { data, error } = await supabase.from('orders').insert([{ table_no: table, items: cart, total: grand, status: 'new', payment_status: 'pending' }]).select().single();
    if (error) alert("Supabase Error: " + error.message);
    else { setOrder({ id: data?.id, items: cart, total: grand }); setView("track"); }
  };

  const markPaid = async (id, tName) => {
    await supabase.from('orders').update({ payment_status: 'paid', status: 'done' }).eq('id', id);
    alert(`Table ${tName} - Paid ✅ - Owner History madhe gela!`);
  };

  return (
    <div className="smart">
      {/* ===== TOPBAR - LOGO + NIKSOM INNOVATION PRIVATE LIMITED ===== */}
      <div className="topbar" style={{display:'flex', alignItems:'center', justifyContent:'space-between'}}>
        <span style={{display:'flex', alignItems:'center', gap:'8px'}}>
          <img src="/logo.jpeg" alt="Niksom Logo" style={{width:'38px', height:'38px', borderRadius:'50%', objectFit:'cover', border:'2px solid #FFB800', background:'white'}} />
          <span style={{display:'flex', flexDirection:'column', lineHeight:'1.1'}}>
            <span style={{fontSize:'13px', fontWeight:'800', letterSpacing:'0.5px'}}>NIKSOM INNOVATION</span>
            <span style={{fontSize:'9px', letterSpacing:'2px', color:'#FFB800'}}>PRIVATE LIMITED</span>
          </span>
        </span>
        <span className="table-badge">Table {table}</span>
      </div>

      <div className="nav">
        {["menu", "track", "bill", "kitchen", "owner"].map(v => (
          <button key={v} className={view === v ? "active" : ""} onClick={(e) => { createRipple(e); setView(v); }}>{v.toUpperCase()}</button>
        ))}
      </div>

      {view === "menu" && (
        <div>
          <h2 className="title">Scan. Menu opens.<br /><span>No waiting.</span></h2>
          <div className="list">
            {MENU.map(item => (
              <div className="item" key={item.id}>
                <div className="emoji">{item.emoji}</div>
                <div className="info"><b>{item.name}</b><p>{item.desc}</p></div>
                <b>₹{item.price}</b>
                <button onClick={(e) => { createRipple(e); setCart([...cart, item]); setFly(item.id); setTimeout(() => setFly(null), 600); }}>{fly === item.id ? "✓" : "+"}</button>
              </div>
            ))}
          </div>
          <div className="service">
            <h3>One tap for anything.</h3>
            <div className="item"><span>🔔 Call a Waiter</span><button onClick={(e) => { createRipple(e); setWaiterSent(true); }}>{waiterSent ? "Sent ✓" : "Tap"}</button></div>
            {waiterSent && <p className="green">Waiter notified - Table {table}</p>}
            <div className="item"><span>📶 WiFi: cafe123</span><button onClick={(e) => { createRipple(e); navigator.clipboard.writeText("cafe123"); }}>Copy</button></div>
          </div>
          {cart.length > 0 && (
            <div className="cartbar"><span>{cart.length} items - ₹{total}</span><button onClick={sendOrder}>Send Order →</button></div>
          )}
        </div>
      )}

      {view === "track" && (
        <div className="card-center">
          {!order ? <p>Aadhi Order kara!</p> : (
            <div>
              <div className="tick">✓</div><h3>Order Confirmed</h3><p>#{order.id} • Table {table}</p><p>Estimated: <b style={{ color: "#FFB800" }}>15-20 min</b></p>
              <div className="steps"><span className="done">● Received</span><span>● Preparing</span><span>● Ready</span><span>● Served</span></div>
              <button className="gold-btn" onClick={(e) => { createRipple(e); setView("bill"); }}>View Bill</button>
            </div>
          )}
        </div>
      )}

      {view === "bill" && (
        <div className="bill">
          <h3>YOUR BILL</h3><p>Table {table} - Order #{order?.id || ""}</p><hr />
          {cart.length === 0 ? <p>Cart empty ahe.</p> : cart.map((i, idx) => (<div className="bill-row" key={idx}><span>{i.name}</span><span>₹{i.price}</span></div>))}
          <div className="bill-row"><span>Subtotal</span><span>₹{total}</span></div>
          <div className="bill-row"><span>Tax (5%)</span><span>₹{tax}</span></div>
          <div className="bill-row total"><b>TOTAL</b><b>₹{grand}</b></div>
          <div className="pay-row">
            <button className="gold-btn" onClick={(e) => { createRipple(e); setShowPay(true); }}>Online</button>
            <button onClick={createRipple}>Cash</button>
            <button onClick={createRipple}>Counter</button>
          </div>
          {showPay && (
            <div style={{ background: 'white', padding: 20, borderRadius: 16, marginTop: 16, textAlign: 'center', color: 'black', border: '1px solid #ddd' }}>
              <h3 style={{ margin: 0 }}>Scan to Pay - ₹{grand}</h3>
              <p style={{ fontSize: 13, color: '#666' }}>{MY_NAME} - {MY_UPI}</p>
              <div style={{ display: 'flex', justifyContent: 'center', margin: '10px 0' }}>
                <QRCodeSVG value={`upi://pay?pa=${MY_UPI}&pn=${encodeURIComponent(MY_NAME)}&am=${grand}&cu=INR`} size={180} />
              </div>
              <p style={{ fontSize: 13 }}>GPay / PhonePe / Paytm ne Scan kara</p>
              <button onClick={() => setShowPay(false)} style={{ background: '#111', color: 'white', border: 'none', padding: '10px 20px', borderRadius: 20, marginTop: 8 }}>Close ✕</button>
            </div>
          )}
          <h3 style={{ marginTop: 20 }}>How was your meal?</h3>
          <div className="stars">{[1, 2, 3, 4, 5].map(s => (<span key={s} onClick={() => setRating(s)} style={{ fontSize: 30, cursor: 'pointer', color: s <= rating ? "#FFB800" : "#ccc" }}>★</span>))}</div>
          {rating === 5 && <button className="gold-btn" style={{ marginTop: 10 }}>Review us on Google →</button>}
        </div>
      )}

      {/* ===== KITCHEN - PASSWORD PROTECTED - FAKT KITCHEN VALYALA ===== */}
      {view === "kitchen" && (
        <div>
          {!kitchenUnlocked ? (
            <div className="card-center">
              <h2>🔒 Kitchen Only</h2><p>Fakt Kitchen Staff sathi!</p>
              <input type="password" placeholder="Kitchen Password - niksom123" value={kitchenPin} onChange={(e) => setKitchenPin(e.target.value)} style={{ padding: 12, borderRadius: 12, border: 'none', textAlign: 'center', fontSize: 18, width: '80%' }} />
              <br /><br />
              <button className="gold-btn" onClick={() => { if (kitchenPin === KITCHEN_PIN) setKitchenUnlocked(true); else alert("Wrong Password! Fakt Kitchen Staff!"); }}>Unlock Kitchen 🔓</button>
            </div>
          ) : (
            <div>
              <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                <h2 className="title" style={{margin:0}}>Straight to <span>the kitchen.</span></h2>
                <button onClick={() => { setKitchenUnlocked(false); setKitchenPin(""); }} style={{ background: '#333', color: 'white', border: 'none', padding: '6px 12px', borderRadius: 20, fontSize: 12 }}>🔒 Lock</button>
              </div>
              <p style={{ fontSize: 13, color: '#aaa' }}>Pending Orders - Table Nusar - Khar Data</p>
              {liveOrders.filter(o => o.payment_status !== 'paid' && o.status !== 'done').length === 0 ? (
                <div className="card-center"><p>✅ Saglya Orders Done / Paid ahet!</p><p style={{ fontSize: 13, color: '#aaa' }}>Navin order alyavar ithe disel</p></div>
              ) : (
                liveOrders.filter(o => o.payment_status !== 'paid' && o.status !== 'done').sort((a, b) => (a.table_no || "").localeCompare(b.table_no || "")).map(o => (
                  <div key={o.id} style={{ background: '#1c1c1c', padding: 14, borderRadius: 16, marginBottom: 12, borderLeft: '4px solid #FFB800' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <b style={{ fontSize: 20, color: '#FFB800' }}>Table {o.table_no}</b>
                        <p style={{ margin: 2, fontSize: 13, color: '#aaa' }}>Order #{o.id} - {o.created_at ? new Date(o.created_at).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' }) : ""}</p>
                        <span style={{ fontSize: 12, padding: '3px 10px', borderRadius: 20, background: '#e74c3c' }}>⏳ PENDING - {o.status?.toUpperCase() || 'NEW'}</span>
                      </div>
                      <b style={{ fontSize: 18 }}>₹{o.total}</b>
                    </div>
                    <div style={{ background: '#FFF8E7', color: 'black', padding: 12, borderRadius: 12, marginTop: 10 }}>
                      <b style={{ fontSize: 13 }}>🍽️ Order Items:</b>
                      {Array.isArray(o.items) ? o.items.map((item, idx) => (
                        <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: 15, borderBottom: '1px dashed #ccc' }}>
                          <span>{item.emoji || "🍽️"} <b>{item.name}</b></span><span>₹{item.price}</span>
                        </div>
                      )) : <p>{JSON.stringify(o.items)}</p>}
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontWeight: 'bold' }}><span>Total</span><span>₹{o.total}</span></div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                      <button className="gold-btn" style={{ flex: 1, padding: 12 }} onClick={() => markPaid(o.id, o.table_no)}>✅ Paid + Done</button>
                      <button style={{ flex: 1, background: '#2ecc71', color: 'white', border: 'none', padding: 12, borderRadius: 20, fontWeight: 'bold' }} onClick={async () => { await supabase.from('orders').update({ status: 'done' }).eq('id', o.id); }}>🍳 Done</button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {view === "owner" && (
        <div>
          {!ownerUnlocked ? (
            <div className="card-center">
              <h2>🔒 Owner Only</h2><p>Owner PIN taka</p>
              <input type="password" placeholder="PIN - 1234" value={ownerPin} onChange={(e) => setOwnerPin(e.target.value)} style={{ padding: 12, borderRadius: 12, border: 'none', textAlign: 'center', fontSize: 18, width: '80%' }} />
              <br /><br />
              <button className="gold-btn" onClick={() => { if (ownerPin === OWNER_PIN) setOwnerUnlocked(true); else alert("Wrong PIN!"); }}>Unlock 🔓</button>
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button onClick={() => setShowHistory(!showHistory)} style={{ background: '#FFB800', color: 'black', border: 'none', padding: '8px 12px', borderRadius: 10, fontSize: 22, lineHeight: 1, fontWeight: 'bold' }}>☰</button>
                <b>OWNER {showHistory ? "• History Open" : "• History Band - ☰ Daba"}</b>
                <button onClick={() => setOwnerUnlocked(false)} style={{ background: '#333', color: 'white', border: 'none', padding: '6px 12px', borderRadius: 20, fontSize: 12 }}>🔒 Lock</button>
              </div>
              {showHistory && (
                <div style={{ marginTop: 10, background: '#1c1c1c', padding: 12, borderRadius: 14 }}>
                  <b>📅 History - Date Nivad</b>
                  <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                    <input id="dateInput" type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} style={{ padding: 10, borderRadius: 10, border: 'none', fontSize: 15, flex: 1, background: '#2a2a2a', color: 'white', colorScheme: 'dark' }} />
                    <button onClick={() => { const el = document.getElementById('dateInput'); if (el) el.showPicker(); }} style={{ background: '#FFB800', border: 'none', padding: '10px 14px', borderRadius: 10, fontWeight: 'bold' }}>📅</button>
                  </div>
                  {(() => {
                    const dayOrders = liveOrders.filter(o => o.created_at && getISTDate(o.created_at) === selectedDate);
                    const dayPaid = dayOrders.filter(o => o.payment_status === 'paid');
                    const dayPending = dayOrders.filter(o => o.payment_status !== 'paid');
                    const dayTotalPaid = dayPaid.reduce((s, o) => s + (o.total || 0), 0);
                    const dayTotalPending = dayPending.reduce((s, o) => s + (o.total || 0), 0);
                    return (
                      <div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginTop: 10, textAlign: 'center' }}>
                          <div style={{ background: '#2a2a2a', padding: 12, borderRadius: 12 }}><b style={{ fontSize: 22, color: '#FFB800' }}>{dayOrders.length}</b><p style={{ margin: 0, fontSize: 11, color: '#aaa' }}>Orders</p></div>
                          <div style={{ background: '#2a2a2a', padding: 12, borderRadius: 12 }}><b style={{ fontSize: 22, color: '#2ecc71' }}>₹{dayTotalPaid}</b><p style={{ margin: 0, fontSize: 11, color: '#aaa' }}>Paid</p></div>
                          <div style={{ background: '#2a2a2a', padding: 12, borderRadius: 12 }}><b style={{ fontSize: 22, color: '#e74c3c' }}>₹{dayTotalPending}</b><p style={{ margin: 0, fontSize: 11, color: '#aaa' }}>Pending</p></div>
                        </div>
                        <p style={{ fontSize: 12, color: '#aaa', marginTop: 8 }}>Date: {selectedDate} - Total Orders: {dayOrders.length}</p>
                        {dayOrders.length > 0 ? dayOrders.map(o => (
                          <div key={o.id} style={{ background: '#2a2a2a', padding: 10, borderRadius: 12, marginTop: 8, display: 'flex', justifyContent: 'space-between' }}>
                            <span><b>Table {o.table_no}</b> <span style={{ fontSize: 12, color: '#aaa' }}>#{o.id} • {new Date(o.created_at).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit' })}</span><br /><span style={{ fontSize: 12, color: '#aaa' }}>{Array.isArray(o.items) ? o.items.map(i => i.name).join(", ") : ""}</span></span>
                            <span style={{ textAlign: 'right' }}><b>₹{o.total}</b><br /><span style={{ fontSize: 11, color: o.payment_status === 'paid' ? '#2ecc71' : '#e74c3c' }}>{o.payment_status === 'paid' ? '✅ Paid' : '⏳ Pending'}</span></span>
                          </div>
                        )) : <p style={{ fontSize: 13, color: '#888', textAlign: 'center', marginTop: 10 }}>Ya tarkhela order nahi.</p>}
                      </div>
                    );
                  })()}
                </div>
              )}
              <h3 style={{ marginTop: 14, marginBottom: 8 }}>🟢 Live Tables</h3>
              {tables.map(t => {
                const tName = t.name || `T${t.id}`;
                const lastOrder = liveOrders.filter(o => o.table_no === tName)[0];
                const isPaid = lastOrder?.payment_status === 'paid';
                const hasOrder = !!lastOrder;
                return (
                  <div key={t.id} style={{ background: '#1c1c1c', padding: 12, borderRadius: 12, marginBottom: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderLeft: hasOrder ? (isPaid ? '4px solid #2ecc71' : '4px solid #e74c3c') : '4px solid #333' }}>
                    <div>
                      <b>{tName}</b> <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 10, background: !hasOrder ? '#333' : isPaid ? '#2ecc71' : '#e74c3c' }}>{!hasOrder ? "EMPTY" : isPaid ? "PAID" : "PENDING"}</span>
                      <p style={{ margin: '2px 0 0', fontSize: 12, color: '#aaa' }}>{!hasOrder ? "No order" : `${Array.isArray(lastOrder.items) ? lastOrder.items.map(i => i.name).join(", ") : ""} - ₹${lastOrder.total}`}</p>
                    </div>
                    {hasOrder && !isPaid && <button className="gold-btn" style={{ padding: '6px 10px', fontSize: 12 }} onClick={() => markPaid(lastOrder.id, tName)}>Paid ✅</button>}
                  </div>
                );
              })}
              <h3 style={{ marginTop: 18 }}>📱 Table QR</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {tables.map(t => {
                  const tName = t.name || `T${t.id}`;
                  return (
                    <div key={t.id} style={{ background: '#1c1c1c', padding: 10, borderRadius: 12, textAlign: 'center' }}>
                      <b style={{ fontSize: 13 }}>{tName}</b>
                      <div style={{ background: 'white', padding: 6, borderRadius: 8, marginTop: 6 }}><QRCodeSVG value={`${SITE}/?table=${tName}`} size={90} /></div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}