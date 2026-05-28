import { useState, useEffect, useCallback } from "react";

const DAYS_FR = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const MONTHS_FR = ["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"];

function getDaysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}
function getFirstDayOfMonth(year, month) {
  let d = new Date(year, month, 1).getDay();
  return d === 0 ? 6 : d - 1;
}
function toDateKey(y, m, d) {
  return `${y}-${String(m+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
}
function todayKey() {
  const n = new Date();
  return toDateKey(n.getFullYear(), n.getMonth(), n.getDate());
}

const COLORS = ["#f87171","#fb923c","#facc15","#4ade80","#60a5fa","#c084fc","#f472b6"];

export default function App() {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selected, setSelected] = useState(todayKey());
  const [events, setEvents] = useState(() => {
    try { return JSON.parse(localStorage.getItem("cal_events") || "{}"); } catch { return {}; }
  });
  const [todos, setTodos] = useState(() => {
    try { return JSON.parse(localStorage.getItem("cal_todos") || "[]"); } catch { return []; }
  });
  const [newEvent, setNewEvent] = useState({ title: "", time: "", color: COLORS[4], reminder: false });
  const [newTodo, setNewTodo] = useState("");
  const [view, setView] = useState("calendar");
  const [notifGranted, setNotifGranted] = useState("Notification" in window ? Notification.permission : "denied");
  const [toast, setToast] = useState(null);

  useEffect(() => {
    try { localStorage.setItem("cal_events", JSON.stringify(events)); } catch {}
  }, [events]);

  useEffect(() => {
    try { localStorage.setItem("cal_todos", JSON.stringify(todos)); } catch {}
  }, [todos]);

  useEffect(() => {
    const check = () => {
      const n = new Date();
      const key = toDateKey(n.getFullYear(), n.getMonth(), n.getDate());
      const dayEvents = events[key] || [];
      dayEvents.forEach(ev => {
        if (!ev.reminder || !ev.time) return;
        const [h, m] = ev.time.split(":").map(Number);
        if (n.getHours() === h && n.getMinutes() === m) {
          if (Notification.permission === "granted") {
            new Notification("📅 Rappel : " + ev.title, { body: `Aujourd'hui à ${ev.time}` });
          }
          showToast(`⏰ Rappel : ${ev.title}`);
        }
      });
    };
    const id = setInterval(check, 30000);
    return () => clearInterval(id);
  }, [events]);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }, []);

  const prevMonth = () => { if (month === 0) { setMonth(11); setYear(y => y-1); } else setMonth(m => m-1); };
  const nextMonth = () => { if (month === 11) { setMonth(0); setYear(y => y+1); } else setMonth(m => m+1); };

  const addEvent = () => {
    if (!newEvent.title.trim()) return;
    const ev = { ...newEvent, id: Date.now(), title: newEvent.title.trim() };
    setEvents(prev => ({ ...prev, [selected]: [...(prev[selected]||[]), ev] }));
    setNewEvent({ title: "", time: "", color: COLORS[4], reminder: false });
    showToast("✅ Événement ajouté !");
  };

  const deleteEvent = (dateKey, id) => {
    setEvents(prev => ({ ...prev, [dateKey]: (prev[dateKey]||[]).filter(e => e.id !== id) }));
  };

  const addTodo = () => {
    if (!newTodo.trim()) return;
    setTodos(prev => [...prev, { id: Date.now(), text: newTodo.trim(), done: false }]);
    setNewTodo("");
  };

  const toggleTodo = (id) => setTodos(prev => prev.map(t => t.id === id ? { ...t, done: !t.done } : t));
  const deleteTodo = (id) => setTodos(prev => prev.filter(t => t.id !== id));

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  const tk = todayKey();

  const agendaItems = [];
  for (let i = 0; i < 30; i++) {
    const d = new Date(); d.setDate(d.getDate() + i);
    const k = toDateKey(d.getFullYear(), d.getMonth(), d.getDate());
    if (events[k]?.length) agendaItems.push({ key: k, date: d, evs: events[k] });
  }

  const handleNotifRequest = async () => {
    if ("Notification" in window) {
      const r = await Notification.requestPermission();
      setNotifGranted(r);
      if (r === "granted") showToast("🔔 Notifications activées !");
    }
  };

  const selectedEvents = events[selected] || [];

  return (
    <div style={styles.root}>
      {/* Fond image */}
      <div style={styles.bg}/>

      {/* Toast */}
      {toast && <div style={styles.toast}>{toast}</div>}

      {/* Sidebar */}
      <aside style={styles.sidebar}>
        <div style={styles.logoArea}>
          <span style={styles.logo}>📅</span>
          <span style={styles.logoText}>Calendrier</span>
        </div>

        {notifGranted !== "granted" && (
          <button style={styles.notifBtn} onClick={handleNotifRequest}>
            🔔 Activer les notifications
          </button>
        )}

        <div style={styles.navBtns}>
          <button style={view==="calendar"?styles.navActive:styles.navBtn} onClick={()=>setView("calendar")}>📆 Calendrier</button>
          <button style={view==="agenda"?styles.navActive:styles.navBtn} onClick={()=>setView("agenda")}>📋 Agenda</button>
        </div>

        <div style={styles.todoSection}>
          <h3 style={styles.todoTitle}>✅ À faire</h3>
          <div style={styles.todoInput}>
            <input
              style={styles.input}
              placeholder="Nouvelle tâche..."
              value={newTodo}
              onChange={e => setNewTodo(e.target.value)}
              onKeyDown={e => e.key==="Enter" && addTodo()}
            />
            <button style={styles.addBtn} onClick={addTodo}>+</button>
          </div>
          <div style={styles.todoList}>
            {todos.length === 0 && <p style={styles.empty}>Aucune tâche 🎉</p>}
            {todos.map(t => (
              <div key={t.id} style={styles.todoItem}>
                <input type="checkbox" checked={t.done} onChange={()=>toggleTodo(t.id)} style={{cursor:"pointer"}}/>
                <span style={{...styles.todoText, textDecoration: t.done?"line-through":"none", opacity: t.done?0.5:1}}>{t.text}</span>
                <button style={styles.delBtn} onClick={()=>deleteTodo(t.id)}>×</button>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* Main */}
      <main style={styles.main}>
        {view === "calendar" ? (
          <>
            <div style={styles.calHeader}>
              <button style={styles.arrowBtn} onClick={prevMonth}>‹</button>
              <h2 style={styles.monthTitle}>{MONTHS_FR[month]} {year}</h2>
              <button style={styles.arrowBtn} onClick={nextMonth}>›</button>
              <button style={styles.todayBtn} onClick={()=>{
                const n=new Date(); setYear(n.getFullYear()); setMonth(n.getMonth()); setSelected(todayKey());
              }}>Aujourd'hui</button>
            </div>

            <div style={styles.grid}>
              {DAYS_FR.map(d => <div key={d} style={styles.dayLabel}>{d}</div>)}
              {Array.from({length: firstDay}).map((_,i) => <div key={"e"+i}/>)}
              {Array.from({length: daysInMonth}).map((_,i) => {
                const day = i+1;
                const k = toDateKey(year, month, day);
                const isToday = k === tk;
                const isSel = k === selected;
                const hasEv = !!(events[k]?.length);
                return (
                  <div key={day} style={{
                    ...styles.cell,
                    background: isSel ? "#60a5fa" : isToday ? "rgba(96,165,250,0.2)" : "rgba(255,255,255,0.05)",
                    color: isSel ? "#fff" : "#e2e8f0",
                    border: isToday && !isSel ? "1.5px solid #60a5fa" : "1.5px solid transparent",
                    fontWeight: isToday ? 700 : 400,
                  }} onClick={() => setSelected(k)}>
                    {day}
                    {hasEv && <span style={styles.dot}/>}
                  </div>
                );
              })}
            </div>

            <div style={styles.eventPanel}>
              <h3 style={styles.eventPanelTitle}>
                {selected === tk ? "Aujourd'hui" : selected} — {selectedEvents.length} événement{selectedEvents.length!==1?"s":""}
              </h3>
              <div style={styles.addEvent}>
                <input
                  style={{...styles.input, flex:2}}
                  placeholder="Titre de l'événement..."
                  value={newEvent.title}
                  onChange={e=>setNewEvent(p=>({...p,title:e.target.value}))}
                  onKeyDown={e=>e.key==="Enter"&&addEvent()}
                />
                <input
                  type="time"
                  style={{...styles.input, flex:1}}
                  value={newEvent.time}
                  onChange={e=>setNewEvent(p=>({...p,time:e.target.value}))}
                />
                <div style={styles.colorPicker}>
                  {COLORS.map(c=>(
                    <div key={c} style={{...styles.colorDot, background:c, outline: newEvent.color===c?"2px solid white":"none"}}
                      onClick={()=>setNewEvent(p=>({...p,color:c}))}/>
                  ))}
                </div>
                <label style={styles.reminderLabel}>
                  <input type="checkbox" checked={newEvent.reminder} onChange={e=>setNewEvent(p=>({...p,reminder:e.target.checked}))}/>
                  🔔
                </label>
                <button style={styles.addBtn} onClick={addEvent}>Ajouter</button>
              </div>
              <div style={styles.eventList}>
                {selectedEvents.length===0 && <p style={styles.empty}>Rien ce jour-là. Profites-en ! 😌</p>}
                {selectedEvents.map(ev=>(
                  <div key={ev.id} style={{...styles.eventItem, borderLeft:`4px solid ${ev.color}`}}>
                    <span style={styles.eventTime}>{ev.time||"—"}</span>
                    <span style={styles.eventTitle}>{ev.title}</span>
                    {ev.reminder && <span>🔔</span>}
                    <button style={styles.delBtn} onClick={()=>deleteEvent(selected,ev.id)}>×</button>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div style={styles.agendaView}>
            <h2 style={styles.monthTitle}>📋 Agenda — 30 prochains jours</h2>
            {agendaItems.length===0 && <p style={styles.empty}>Aucun événement à venir 🌿</p>}
            {agendaItems.map(({key,date,evs})=>(
              <div key={key} style={styles.agendaDay}>
                <div style={styles.agendaDate}>
                  {date.toLocaleDateString("fr-FR",{weekday:"long",day:"numeric",month:"long"})}
                </div>
                {evs.map(ev=>(
                  <div key={ev.id} style={{...styles.eventItem, borderLeft:`4px solid ${ev.color}`}}>
                    <span style={styles.eventTime}>{ev.time||"—"}</span>
                    <span style={styles.eventTitle}>{ev.title}</span>
                    {ev.reminder && <span>🔔</span>}
                    <button style={styles.delBtn} onClick={()=>deleteEvent(key,ev.id)}>×</button>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

const styles = {
  root: {
    display:"flex", minHeight:"100vh", color:"#e2e8f0",
    fontFamily:"'Segoe UI', system-ui, sans-serif", overflow:"hidden",
    position:"relative",
  },
  bg: {
    position:"fixed", inset:0, zIndex:0,
    backgroundImage:"url('/bg.jpg')",
    backgroundSize:"cover", backgroundPosition:"center",
    filter:"blur(6px) brightness(0.5)",
    transform:"scale(1.05)",
  },
  sidebar: {
    width:280, background:"rgba(15,23,42,0.75)", backdropFilter:"blur(12px)",
    padding:"24px 16px", display:"flex", flexDirection:"column", gap:16,
    borderRight:"1px solid rgba(255,255,255,0.08)", flexShrink:0,
    position:"relative", zIndex:1,
  },
  logoArea: { display:"flex", alignItems:"center", gap:10, marginBottom:8 },
  logo: { fontSize:28 },
  logoText: { fontSize:20, fontWeight:700, color:"#60a5fa" },
  notifBtn: {
    background:"rgba(96,165,250,0.15)", border:"1px solid #60a5fa", color:"#60a5fa",
    borderRadius:8, padding:"8px 12px", cursor:"pointer", fontSize:13, textAlign:"left",
  },
  navBtns: { display:"flex", flexDirection:"column", gap:6 },
  navBtn: {
    background:"transparent", border:"none", color:"#94a3b8", padding:"10px 12px",
    borderRadius:8, cursor:"pointer", textAlign:"left", fontSize:14,
  },
  navActive: {
    background:"rgba(96,165,250,0.15)", border:"none", color:"#60a5fa",
    padding:"10px 12px", borderRadius:8, cursor:"pointer", textAlign:"left",
    fontSize:14, fontWeight:600,
  },
  todoSection: { flex:1, display:"flex", flexDirection:"column", gap:10, marginTop:8 },
  todoTitle: { margin:0, fontSize:15, color:"#94a3b8", fontWeight:600 },
  todoInput: { display:"flex", gap:6 },
  input: {
    background:"rgba(15,23,42,0.6)", border:"1px solid rgba(255,255,255,0.1)", color:"#e2e8f0",
    borderRadius:8, padding:"8px 10px", fontSize:13, outline:"none", flex:1,
  },
  addBtn: {
    background:"#60a5fa", border:"none", color:"#0f172a", borderRadius:8,
    padding:"8px 14px", cursor:"pointer", fontWeight:700, fontSize:16,
  },
  todoList: { display:"flex", flexDirection:"column", gap:6, overflowY:"auto", maxHeight:300 },
  todoItem: { display:"flex", alignItems:"center", gap:8, background:"rgba(255,255,255,0.05)", borderRadius:8, padding:"8px 10px" },
  todoText: { flex:1, fontSize:13 },
  delBtn: { background:"none", border:"none", color:"#ef4444", cursor:"pointer", fontSize:18, lineHeight:1, padding:0 },
  empty: { color:"#475569", fontSize:13, margin:0 },
  main: {
    flex:1, padding:32, overflowY:"auto", display:"flex", flexDirection:"column",
    gap:24, position:"relative", zIndex:1,
  },
  calHeader: {
    display:"flex", alignItems:"center", gap:16,
    background:"rgba(15,23,42,0.6)", backdropFilter:"blur(8px)",
    padding:"12px 16px", borderRadius:14,
  },
  monthTitle: { flex:1, margin:0, fontSize:22, fontWeight:700, color:"#f1f5f9" },
  arrowBtn: {
    background:"rgba(255,255,255,0.1)", border:"1px solid rgba(255,255,255,0.15)",
    color:"#f1f5f9", borderRadius:8, padding:"8px 16px", cursor:"pointer", fontSize:20,
  },
  todayBtn: {
    background:"rgba(96,165,250,0.15)", border:"1px solid #60a5fa",
    color:"#60a5fa", borderRadius:8, padding:"8px 16px", cursor:"pointer", fontSize:13,
  },
  grid: { display:"grid", gridTemplateColumns:"repeat(7,1fr)", gap:6 },
  dayLabel: { textAlign:"center", fontSize:12, color:"#94a3b8", fontWeight:600, padding:"8px 0" },
  cell: {
    borderRadius:10, padding:"12px 4px", textAlign:"center", cursor:"pointer",
    fontSize:14, transition:"all 0.15s", position:"relative", minHeight:44,
    display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
  },
  dot: { width:5, height:5, borderRadius:"50%", background:"#60a5fa", marginTop:3 },
  eventPanel: {
    background:"rgba(15,23,42,0.7)", backdropFilter:"blur(8px)",
    borderRadius:16, padding:20, display:"flex", flexDirection:"column", gap:12,
  },
  eventPanelTitle: { margin:0, fontSize:15, color:"#94a3b8" },
  addEvent: { display:"flex", gap:8, flexWrap:"wrap", alignItems:"center" },
  colorPicker: { display:"flex", gap:5, alignItems:"center" },
  colorDot: { width:18, height:18, borderRadius:"50%", cursor:"pointer" },
  reminderLabel: { display:"flex", alignItems:"center", gap:4, cursor:"pointer", fontSize:18 },
  eventList: { display:"flex", flexDirection:"column", gap:8 },
  eventItem: {
    display:"flex", alignItems:"center", gap:12, background:"rgba(255,255,255,0.05)",
    borderRadius:10, padding:"10px 14px",
  },
  eventTime: { color:"#60a5fa", fontSize:13, fontWeight:600, minWidth:40 },
  eventTitle: { flex:1, fontSize:14 },
  agendaView: { display:"flex", flexDirection:"column", gap:20 },
  agendaDay: { display:"flex", flexDirection:"column", gap:8 },
  agendaDate: { color:"#60a5fa", fontWeight:700, fontSize:15, marginBottom:4 },
  toast: {
    position:"fixed", bottom:32, right:32, background:"rgba(15,23,42,0.9)",
    border:"1px solid #334155", color:"#e2e8f0", padding:"14px 20px",
    borderRadius:12, fontSize:14, zIndex:999, boxShadow:"0 8px 32px rgba(0,0,0,0.4)",
  },
};