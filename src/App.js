import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';
import { QRCodeSVG } from 'qrcode.react';
import './App.css';

const SITE = "https://cafe-delta-tan.vercel.app";

const MENU = [
  // DRINKS
  { id: 1, name: "Cold Coffee", price: 120, desc: "Chilled, creamy", emoji: "🧋" },
  { id: 2, name: "Cappuccino", price: 99, desc: "Hot, frothy", emoji: "☕" },
  { id: 3, name: "Oreo Shake", price: 149, desc: "Thick shake", emoji: "🥤" },
  { id: 4, name: "Mango Shake", price: 129, desc: "Fresh mango", emoji: "🥭" },
  { id: 5, name: "Masala Chai", price: 30, desc: "Kulhad chai", emoji: "🍵" },
  { id: 6, name: "Cold Drink", price: 40, desc: "Chilled", emoji: "🥤" },

  // BURGER / PIZZA
  { id: 7, name: "Veg Burger", price: 110, desc: "Crispy patty", emoji: "🍔" },
  { id: 8, name: "Cheese Burger", price: 139, desc: "Double cheese", emoji: "🍔" },
  { id: 9, name: "Veg Pizza", price: 199, desc: "Cheese burst", emoji: "🍕" },
  { id: 10, name: "Paneer Pizza", price: 249, desc: "Paneer loaded", emoji: "🍕" },
  { id: 11, name: "Corn Pizza", price: 179, desc: "Sweet corn", emoji: "🍕" },

  // SNACKS
  { id: 12, name: "Fries", price: 99, desc: "Spicy crispy", emoji: "🍟" },
  { id: 13, name: "Peri Peri Fries", price: 129, desc: "Spicy masala", emoji: "🍟" },
  { id: 14, name: "Veg Sandwich", price: 69, desc: "Grilled", emoji: "🥪" },
  { id: 15, name: "Paneer Sandwich", price: 99, desc: "Grilled paneer", emoji: "🥪" },
  { id: 16, name: "Momos (6)", price: 89, desc: "Steamed / Fried", emoji: "🥟" },
  { id: 17, name: "Veg Nuggets", price: 119, desc: "Crispy", emoji: "🍗" },

  // MAGGI / PASTA
  { id: 18, name: "Veg Maggi", price: 79, desc: "Masala maggi", emoji: "🍜" },
  { id: 19, name: "Cheese Maggi", price: 99, desc: "Cheesy", emoji: "🍜" },
  { id: 20, name: "White Sauce Pasta", price: 149, desc: "Creamy", emoji: "🍝" },
  { id: 21, name: "Red Sauce Pasta", price: 139, desc: "Tangy", emoji: "🍝" },

  // SWEET
  { id: 22, name: "Brownie", price: 89, desc: "Choco brownie", emoji: "🍫" },
  { id: 23, name: "Ice Cream", price: 59, desc: "Vanilla / Choco", emoji: "🍦" },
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

  const total = cart.reduce((s, i) => s + i.price, 0);
  const tax = Math.round(total * 0.05);
  const grand = total + tax;

  useEffect(() => {
    const load = async () => {
      const { data: tData } = await supabase.from('tables').select('*');
      if (tData && tData.length > 0) setTables(tData);
      else setTables(Array.from({length:10}, (_,i)=>({id:i+1, name:`T${String(i+1).padStart(2,'0')}`})));
      const { data: oData } = await supabase.from('orders').select('*').order('created_at', {ascending:false});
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
    const { error } = await supabase.from('orders').insert([{ table_no: table, items: cart, total: grand, status: 'new' }]);
    if (error) alert("Supabase Error: " + error.message);
    else { setOrder({ id: 128, items: cart, total: grand }); setView("track"); }
  };

  return (
    <div className="smart">
      <div className="topbar"><span>☕ CAFE</span><span className="table-badge">Table {table}</span></div>
      <div className="nav">
        {["menu","track","bill","kitchen","owner"].map(v => (
          <button key={v} className={`${view===v?"active":""} ripple-btn`} onClick={(e)=>{createRipple(e); setView(v);}}>{v.toUpperCase()}</button>
        ))}
      </div>

      {view==="menu" && (
        <>
          <h2 className="title">Scan. Menu opens.<br/><span>No waiting.</span></h2>
          <div className="list">
            {MENU.map(item => (
              <div className="item" key={item.id}>
                <div className="emoji">{item.emoji}</div>
                <div className="info"><b>{item.name}</b><p>{item.desc}</p></div>
                <b>₹{item.price}</b>
                <button className="ripple-btn" onClick={(e)=>{createRipple(e); setCart([...cart, item]); setFly(item.id); setTimeout(()=>setFly(null), 600);}}>{fly===item.id ? "✓" : "+"}</button>
              </div>
            ))}
          </div>
          <div className="service">
            <h3>One tap for anything.</h3>
            <div className="item"><span>🔔 Call a Waiter</span><button className="ripple-btn" onClick={(e)=>{createRipple(e); setWaiterSent(true);}}>{waiterSent?"Sent ✓":"Tap"}</button></div>
            {waiterSent && <p className="green">Waiter notified - Table {table}</p>}
            <div className="item"><span>📶 WiFi: cafe123</span><button className="ripple-btn" onClick={(e)=>{createRipple(e); navigator.clipboard.writeText("cafe123");}}>Copy</button></div>
          </div>
          {cart.length>0 && (
            <div className="cartbar"><span>{cart.length} items - ₹{total}</span><button onClick={sendOrder}>Send Order →</button></div>
          )}
        </>
      )}

      {view==="track" && (
        <div className="card-center">
          {!order ? <p>Aadhi Order kara!</p> : <>
            <div className="tick">✓</div><h3>Order Confirmed</h3><p>#128 • Table {table}</p><p>Estimated: <b style={{color:"#FFB800"}}>15-20 min</b></p>
            <div className="steps"><span className="done">● Received</span><span>● Preparing</span><span>● Ready</span><span>● Served</span></div>
            <button className="gold-btn ripple-btn" onClick={(e)=>{createRipple(e); setView("bill");}}>View Bill</button>
          </>}
        </div>
      )}

      {view==="bill" && (
        <div className="bill">
          <h3>YOUR BILL</h3><p>Table {table} - Order #128</p><hr/>
          {cart.map((i,idx)=>(<div className="bill-row" key={idx}><span>{i.name}</span><span>₹{i.price}</span></div>))}
          <div className="bill-row"><span>Subtotal</span><span>₹{total}</span></div>
          <div className="bill-row"><span>Tax (5%)</span><span>₹{tax}</span></div>
          <div className="bill-row total"><b>TOTAL</b><b>₹{grand}</b></div>
          <div className="pay-row"><button className="gold-btn ripple-btn" onClick={createRipple}>Online</button><button className="ripple-btn" onClick={createRipple}>Cash</button><button className="ripple-btn" onClick={createRipple}>Counter</button></div>
          <h3 style={{marginTop:20}}>How was your meal?</h3>
          <div className="stars">{[1,2,3,4,5].map(s=>(<span key={s} onClick={()=>setRating(s)} style={{fontSize:30, cursor:'pointer', color: s<=rating?"#FFB800":"#ccc"}}>★</span>))}</div>
          {rating===5 && <button className="gold-btn" style={{marginTop:10}}>Review us on Google →</button>}
        </div>
      )}

      {view==="kitchen" && (
        <div>
          <h2 className="title">Straight to <span>the kitchen.</span></h2>
          <div className="kitchen">
            {liveOrders.length===0 ? <div className="k-col"><b>NEW</b><div className="ticket">#128 T05<br/>2x Burger<br/>1x Shake</div></div> : liveOrders.slice(0,3).map((o,i)=>(
              <div className="k-col" key={o.id||i}><b>{o.status?.toUpperCase()}</b><div className="ticket">#{o.id} {o.table_no}<br/>₹{o.total}</div></div>
            ))}
          </div>
        </div>
      )}

      {view==="owner" && (
        <div>
          <h2 className="title">You run it from <span>one screen.</span></h2>
          <div className="owner-grid"><div><b>{liveOrders.length}</b><p>Orders today</p></div><div><b>{tables.length}</b><p>Tables</p></div><div><b>12</b><p>Staff</p></div><div><b>64</b><p>Menu items</p></div></div>
          <div className="service"><h3>WhatsApp Alerts - 8010388235</h3><p>🟢 Supabase Connected ✅</p><p>🟢 Vercel Live: {SITE}</p></div>
          <h3 style={{marginTop:20}}>📱 Table QR - Print karayla</h3>
          <div style={{display:'flex', flexWrap:'wrap', gap:12}}>
            {tables.map(t => {
              const tName = t.name || `T${t.id}`;
              return (
                <div key={t.id} style={{background:'#1c1c1c', padding:14, borderRadius:16, textAlign:'center'}}>
                  <b>{tName}</b>
                  <div style={{background:'white', padding:8, borderRadius:8, marginTop:8}}>
                    <QRCodeSVG value={`${SITE}/?table=${tName}`} size={110} />
                  </div>
                  <p style={{fontSize:12, marginTop:6}}>{tName}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}