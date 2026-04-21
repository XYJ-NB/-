import React, { useState, useMemo } from 'react';
import { 
  DndContext, 
  DragOverlay, 
  useDraggable, 
  useDroppable, 
  DragEndEvent, 
  DragStartEvent 
} from '@dnd-kit/core';
import { 
  Plus, 
  Users, 
  Trash2, 
  Settings, 
  UserPlus, 
  ChevronRight,
  Palette,
  Download,
  Upload
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

// --- Types ---
interface Guest {
  id: string;
  name: string;
  tableId: string | null;
  seatIndex: number | null;
}

interface Table {
  id: string;
  name: string;
}

// --- Components ---

function DraggableGuest({ guest, className }: { guest: Guest; className?: string; key?: string }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: guest.id,
    data: { guest }
  });

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
    zIndex: 999
  } : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={cn(
        "guest-pill px-3 py-1 text-[12px] transition-all duration-200 select-none",
        isDragging ? "opacity-0 scale-105" : "opacity-100",
        className
      )}
    >
      <span className="font-semibold whitespace-nowrap tracking-wide">{guest.name}</span>
    </div>
  );
}

function SeatSlot({ tableId, index, guest, totalSeats }: { 
  tableId: string; 
  index: number; 
  guest: Guest | null;
  totalSeats: number;
  key?: string;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `seat-${tableId}-${index}`,
    data: { type: 'seat', tableId, seatIndex: index }
  });

  // Calculate position in circle
  const radius = 95; // Slightly outside the table circle
  const angle = (2 * Math.PI * index) / totalSeats - Math.PI / 2; // Start from top
  const x = Math.cos(angle) * radius;
  const y = Math.sin(angle) * radius;

  return (
    <div
      ref={setNodeRef}
      className="absolute transition-all duration-300 z-20"
      style={{
        transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`,
        left: '50%',
        top: '50%',
      }}
    >
      {guest ? (
        <DraggableGuest 
          guest={guest} 
          className={cn(
            "shadow-md border-rose-300 ring-2 ring-white",
            isOver && "ring-rose-400 scale-110"
          )} 
        />
      ) : (
        <div className={cn(
          "w-8 h-8 rounded-full border-2 border-dashed transition-all duration-200 flex items-center justify-center",
          isOver ? "bg-rose-100 border-rose-400 scale-125 shadow-lg" : "bg-white/40 border-rose-200 text-rose-200"
        )}>
          <span className="text-[10px] font-bold opacity-30">{index + 1}</span>
        </div>
      )}
    </div>
  );
}

function DroppableTable({ table, guests, capacity, onRemoveTable }: { 
  table: Table; 
  guests: Guest[]; 
  capacity: number;
  onRemoveTable: (id: string) => void;
  key?: string;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: table.id,
    data: { type: 'table', id: table.id }
  });

  const filledSeats = guests.filter(g => g.seatIndex !== null);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="flex flex-col items-center pt-8 pb-4" // Extra padding for circular seats
    >
      <div 
        ref={setNodeRef}
        className={cn(
          "w-48 h-48 rounded-full flex flex-col items-center justify-center relative transition-all duration-300",
          "bg-white/40 border-2 border-dashed",
          isOver ? "border-rose-400 bg-rose-50/20 scale-105" : "border-[#FFC2D1]"
        )}
      >
        <div className="text-center group">
          <span className="text-rose-300 font-bold text-2xl uppercase tracking-tighter opacity-20 select-none transition-opacity group-hover:opacity-40">
            {table.name}
          </span>
          <div className="text-[10px] text-rose-300 font-semibold mt-1 opacity-40">
            {filledSeats.length} / {capacity} 位
          </div>
        </div>

        {/* Seat Slots */}
        {Array.from({ length: capacity }).map((_, i) => {
          const guestAtSeat = guests.find(g => g.seatIndex === i) || null;
          return (
            <SeatSlot 
              key={`${table.id}-seat-${i}`} 
              tableId={table.id} 
              index={i} 
              guest={guestAtSeat} 
              totalSeats={capacity} 
            />
          );
        })}

        <button 
          onClick={() => onRemoveTable(table.id)}
          className="absolute -top-6 -right-6 bg-white/70 text-gray-300 hover:text-red-400 hover:bg-white p-2 rounded-full shadow-sm transition-all z-30 group"
          title="删除此桌"
        >
          <Trash2 size={16} className="group-hover:scale-110 transition-transform" />
        </button>
      </div>
      <span className="font-bold text-gray-500 text-sm mt-10">{table.name}</span>
    </motion.div>
  );
}

function GuestPool({ guests }: { guests: Guest[] }) {
  const { setNodeRef, isOver } = useDroppable({
    id: 'pool',
    data: { type: 'pool' }
  });

  const { setNodeRef: setDeleteRef, isOver: isDeleteOver } = useDroppable({
    id: 'delete-zone',
    data: { type: 'delete' }
  });

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-sm font-bold text-rose-500 uppercase tracking-wider">待分配宾客</h2>
        <span className="text-[10px] bg-rose-100 text-rose-500 px-2 py-0.5 rounded">
          {guests.length}人待定
        </span>
      </div>
      
      <div
        ref={setNodeRef}
        className={cn(
          "flex-1 overflow-auto rounded-2xl p-4 border transition-all duration-300",
          isOver ? "bg-rose-50/50 border-rose-200" : "bg-white/30 border-white/40 shadow-inner"
        )}
      >
        <div className="flex flex-wrap content-start">
          {guests.map((guest) => (
            <DraggableGuest key={guest.id} guest={guest} />
          ))}
          {guests.length === 0 && (
            <div className="w-full py-10 flex flex-col items-center justify-center text-gray-300 gap-2">
               <Users size={24} strokeWidth={1} />
               <p className="text-[11px] italic">名单已清空</p>
            </div>
          )}
        </div>
      </div>
      
      {/* Delete Area */}
      <div
        ref={setDeleteRef}
        className={cn(
          "mt-4 p-4 rounded-xl border-2 border-dashed flex items-center justify-center gap-3 transition-all duration-300",
          isDeleteOver 
            ? "bg-red-50 border-red-400 text-red-500 scale-[1.02] shadow-md ring-2 ring-red-100" 
            : "bg-white/10 border-rose-100 text-rose-200 opacity-60 hover:opacity-100"
        )}
      >
        <Trash2 size={18} className={isDeleteOver ? "animate-pulse" : ""} />
        <span className="text-[11px] font-bold uppercase tracking-widest">
          {isDeleteOver ? "松开释放宾客" : "拖拽至此删除"}
        </span>
      </div>
      
      <div className="mt-4 p-3 bg-rose-50/30 rounded-xl border border-rose-100/50">
        <p className="text-[10px] text-rose-300 leading-relaxed text-center">
          操作提示：将名字拖入上方区域即可从名单中永久删除。
        </p>
      </div>
    </div>
  );
}

// --- Main App ---

export default function App() {
  const [capacity, setCapacity] = useState(10);
  const [guestInput, setGuestInput] = useState('张伟 王芳 李娜 赵敏 周平 孙杰 林青 郭旭 郑红 冯涛 陈明 许诺');
  const [tables, setTables] = useState<Table[]>([
    { id: '1', name: '01号桌' },
    { id: '2', name: '02号桌' },
    { id: '3', name: '03号桌' },
    { id: '4', name: '04号桌' }
  ]);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [activeGuestId, setActiveGuestId] = useState<string | null>(null);

  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const activeGuest = useMemo(() => 
    activeGuestId ? guests.find(g => g.id === activeGuestId) : null,
  [activeGuestId, guests]);

  const unassignedGuests = useMemo(() => 
    guests.filter(g => g.tableId === null), 
  [guests]);
  
  const getTableGuests = (tableId: string) => 
    guests.filter(g => g.tableId === tableId);

  const assignedCount = useMemo(() => guests.length - unassignedGuests.length, [guests.length, unassignedGuests.length]);

  const handleAddGuests = () => {
    if (!guestInput.trim()) return;
    const names = guestInput.split(/\s+/).filter(name => name.trim().length > 0);
    const newGuests = names.map(name => ({
      id: Math.random().toString(36).substr(2, 9),
      name,
      tableId: null,
      seatIndex: null
    }));
    setGuests(prev => [...prev, ...newGuests]);
    setGuestInput('');
  };

  const handleAddTable = () => {
    const nextNum = tables.length + 1;
    const newTable = {
      id: Math.random().toString(36).substr(2, 9),
      name: `${nextNum.toString().padStart(2, '0')}号桌`
    };
    setTables(prev => [...prev, newTable]);
  };

  const handleRemoveTable = (tableId: string) => {
    setTables(prev => {
      const filtered = prev.filter(t => t.id !== tableId);
      // Re-sequence names
      return filtered.map((t, index) => ({
        ...t,
        name: `${(index + 1).toString().padStart(2, '0')}号桌`
      }));
    });
    setGuests(prev => prev.map(g => g.tableId === tableId ? { ...g, tableId: null, seatIndex: null } : g));
  };

  // Export Logic
  const handleExportData = () => {
    const data = {
      version: '1.0',
      capacity,
      tables,
      guests
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `婚礼排座备份_${new Date().toLocaleDateString()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Import Logic
  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.capacity !== undefined && data.tables && data.guests) {
          setCapacity(data.capacity);
          setTables(data.tables);
          setGuests(data.guests);
        } else {
          alert('无效的备份文件');
        }
      } catch (err) {
        alert('文件解析失败');
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // Reset input
  };

  // DnD Handlers
  const handleDragStart = (event: DragStartEvent) => {
    setActiveGuestId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveGuestId(null);

    if (!over) return;

    const guestId = active.id as string;
    const targetId = over.id as string;
    const targetData = over.data.current as { type: string; id?: string; tableId?: string; seatIndex?: number };

    setGuests(prev => {
      const currentGuest = prev.find(g => g.id === guestId);
      if (!currentGuest) return prev;

      // Drop back to pool
      if (targetId === 'pool') {
        return prev.map(g => g.id === guestId ? { ...g, tableId: null, seatIndex: null } : g);
      }

      // Drop on delete zone
      if (targetId === 'delete-zone') {
        return prev.filter(g => g.id !== guestId);
      }

      // Drop on a specific seat
      if (targetData?.type === 'seat') {
        const { tableId, seatIndex } = targetData;
        
        // Check if someone else is on that seat
        const occupied = prev.find(g => g.tableId === tableId && g.seatIndex === seatIndex && g.id !== guestId);
        
        if (occupied) {
          // Swap or just move the occupied one back to its previous state? 
          // For simplicity, let's just swap seats if currentGuest was at a table, or push occupied back to pool
          return prev.map(g => {
            if (g.id === guestId) return { ...g, tableId, seatIndex: seatIndex! };
            if (g.id === occupied.id) {
               // If the dragging guest had a previous seat at the SAME table, move occupied to that seat
               if (currentGuest.tableId === tableId && currentGuest.seatIndex !== null) {
                  return { ...g, seatIndex: currentGuest.seatIndex };
               }
               // Otherwise move to pool
               return { ...g, tableId: null, seatIndex: null };
            }
            return g;
          });
        }

        return prev.map(g => g.id === guestId ? { ...g, tableId: tableId!, seatIndex: seatIndex! } : g);
      }

      // Drop on a full table (general area) - find first empty seat
      if (targetData?.type === 'table') {
        const tableId = targetData.id!;
        const tableSeats = Array.from({ length: capacity }).map((_, i) => i);
        const occupiedSeats = prev.filter(pg => pg.tableId === tableId).map(pg => pg.seatIndex);
        const firstEmptySeat = tableSeats.find(s => !occupiedSeats.includes(s));
        
        if (firstEmptySeat !== undefined) {
          return prev.map(g => g.id === guestId ? { ...g, tableId: tableId, seatIndex: firstEmptySeat } : g);
        }
      }

      return prev;
    });
  };

  return (
    <div className="h-screen w-screen flex flex-col p-6 space-y-6 overflow-hidden">
      {/* Header */}
      <header className="flex flex-col sm:flex-row justify-between items-center px-4 shrink-0 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-rose-600 tracking-tight">禧悦 · 婚礼排座系统</h1>
          <p className="text-rose-400 text-sm italic">Wedding Seating Planner & Layout</p>
        </div>
        <div className="flex space-x-3 items-center text-sm font-medium">
          <div className="flex items-center space-x-2 bg-white/50 px-4 py-2 rounded-full border border-rose-100 mr-2">
            <span className="text-rose-400 font-bold">已分配 {assignedCount}</span>
            <span className="text-gray-300">/</span>
            <span className="text-gray-600 font-bold">{guests.length} 人</span>
          </div>
          
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            className="hidden" 
            accept=".json"
          />
          
          <button 
            onClick={handleImportClick}
            className="flex items-center gap-2 bg-white/60 hover:bg-white text-rose-500 border border-rose-200 px-4 py-2 rounded-full active:scale-95 transition-all shadow-sm"
          >
            <Upload size={16} /> 导入数据
          </button>
          
          <button 
            onClick={handleExportData}
            className="flex items-center gap-2 bg-white/60 hover:bg-white text-rose-500 border border-rose-200 px-4 py-2 rounded-full active:scale-95 transition-all shadow-sm"
          >
            <Download size={16} /> 导出备份
          </button>
        </div>
      </header>

      <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <main className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-6 min-h-0">
          
          {/* Left Panel: Settings & Input */}
          <div className="md:col-span-3 glass-panel p-6 flex flex-col space-y-8 min-h-0">
            <section>
              <label className="block text-xs font-bold text-rose-500 uppercase tracking-wider mb-3">基础参数设定</label>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <span className="text-[11px] text-gray-500">每桌人数</span>
                  <input 
                    type="number" 
                    value={capacity} 
                    onChange={(e) => setCapacity(parseInt(e.target.value) || 0)}
                    className="w-full bg-white/70 border border-rose-100 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-rose-300"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-[11px] text-gray-500">当前桌数</span>
                  <input 
                    type="number" 
                    value={tables.length} 
                    readOnly
                    className="w-full bg-gray-100/50 border border-rose-100 rounded-lg px-3 py-2 text-sm focus:outline-none"
                  />
                </div>
              </div>
              <button 
                onClick={handleAddTable}
                className="w-full mt-4 btn-secondary py-2.5 text-sm font-bold flex items-center justify-center gap-2"
              >
                <Plus size={16} /> 添加新桌位
              </button>
            </section>

            <section className="flex-1 flex flex-col min-h-0">
              <label className="block text-xs font-bold text-rose-500 uppercase tracking-wider mb-2">宾客名单导入 (空格分隔)</label>
              <textarea 
                value={guestInput}
                onChange={(e) => setGuestInput(e.target.value)}
                className="flex-1 w-full bg-white/70 border border-rose-100 rounded-xl p-4 text-sm focus:outline-none focus:ring-2 focus:ring-rose-300 resize-none placeholder:text-gray-300"
                placeholder="输入名单，例如：张伟 王芳 李娜..."
              />
              <button 
                onClick={handleAddGuests}
                disabled={!guestInput.trim()}
                className="w-full mt-4 btn-primary py-3 text-sm font-bold active:scale-95 transition-transform"
              >
                生成宾客标签
              </button>
            </section>
          </div>

          {/* Center Panel: Floor Map */}
          <div className="md:col-span-6 glass-panel p-8 min-h-0 overflow-auto">
             <div className="flex items-center justify-between mb-8 px-4 border-b border-rose-100 pb-4">
                <h2 className="text-rose-500 font-bold uppercase tracking-widest text-sm flex items-center gap-2">
                  <Palette size={16} /> 宴会厅地图布局
                </h2>
                <div className="text-[11px] text-rose-300 italic font-medium">提示：将标签拖拽至虚线圆圈内</div>
             </div>
             
             <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-16 gap-x-8">
                <AnimatePresence mode="popLayout">
                  {tables.map(table => (
                    <DroppableTable 
                      key={table.id} 
                      table={table} 
                      capacity={capacity}
                      guests={getTableGuests(table.id)}
                      onRemoveTable={handleRemoveTable}
                    />
                  ))}
                </AnimatePresence>
             </div>

             {tables.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-rose-200 gap-4 py-20">
                  <div className="w-20 h-20 rounded-full border-2 border-dashed border-rose-100 flex items-center justify-center">
                    <Plus size={32} />
                  </div>
                  <p className="font-bold tracking-widest">请在左侧添加桌位开始排座</p>
                </div>
             )}
          </div>

          {/* Right Panel: Guest Pool */}
          <div className="md:col-span-3 glass-panel p-6 flex flex-col min-h-0">
            <GuestPool guests={unassignedGuests} />
          </div>

        </main>

        {/* Drag Overlay */}
        <DragOverlay zIndex={100}>
          {activeGuest ? (
            <div className="guest-pill px-4 py-2 shadow-2xl opacity-90 scale-110 border-rose-300 ring-2 ring-rose-200 pointer-events-none">
              <span className="font-bold text-rose-600">{activeGuest.name}</span>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      <footer className="shrink-0 text-center text-rose-300 text-[10px] tracking-[0.2em] font-bold py-2 uppercase opacity-60">
        <p>REFINED WEDDING PLANNING EXPERIENCE · © AIS STUDIO BUILD</p>
      </footer>
    </div>
  );
}
