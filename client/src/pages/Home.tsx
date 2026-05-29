import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { 
  Check, Printer, RefreshCw, Plus, Trash2, Calendar, Building, Hash, 
  Flame, Droplets, Zap, ShieldAlert, Paintbrush, ShieldCheck, HelpCircle, 
  Sparkles, Save, FileText, Menu, X, CheckSquare, PlusCircle
} from "lucide-react";

interface ChecklistItem {
  id: string;
  text: string;
  strongPrefix?: string;
  isCustom?: boolean;
  category?: "fire" | "plumbing" | "electric" | "paint" | "structural" | "general";
}

interface InspectionRecord {
  id: string;
  building: string;
  unit: string;
  customItems: ChecklistItem[];
  checkedTimestamps: Record<string, string>;
  lastUpdated: string;
}

export default function Home() {
  // ── State for multiple records sidebar ──
  const [records, setInspectionRecords] = useState<InspectionRecord[]>(() => {
    try {
      const saved = localStorage.getItem("hqs_all_records");
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error("Failed to load records list:", e);
      return [];
    }
  });

  const [activeRecordId, setActiveRecordId] = useState<string>(() => {
    return localStorage.getItem("hqs_active_record_id") || "default";
  });

  const [sidebarOpen, setSidebarOpen] = useState(false);

  // ── State of Active Inspection ──
  const [building, setBuilding] = useState("");
  const [unit, setUnit] = useState("");
  const [customItems, setCustomItems] = useState<ChecklistItem[]>([]);
  const [checkedTimestamps, setCheckedTimestamps] = useState<Record<string, string>>({});
  const [newCustomText, setNewCustomText] = useState("");

  // ── Synthesize Satisfying 3D Click Audio ──
  const playClickSound = (isChecked: boolean) => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // Node 1: High frequency snap click
      const osc1 = audioCtx.createOscillator();
      const gain1 = audioCtx.createGain();
      
      // Node 2: Low frequency physical thud
      const osc2 = audioCtx.createOscillator();
      const gain2 = audioCtx.createGain();
      
      osc1.connect(gain1);
      gain1.connect(audioCtx.destination);
      
      osc2.connect(gain2);
      gain2.connect(audioCtx.destination);
      
      const now = audioCtx.currentTime;
      
      if (isChecked) {
        // Checking on: Bright snappy "pop"
        osc1.type = "sine";
        osc1.frequency.setValueAtTime(1200, now);
        osc1.frequency.exponentialRampToValueAtTime(150, now + 0.08);
        gain1.gain.setValueAtTime(0.12, now);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        
        osc2.type = "triangle";
        osc2.frequency.setValueAtTime(180, now);
        osc2.frequency.exponentialRampToValueAtTime(60, now + 0.12);
        gain2.gain.setValueAtTime(0.15, now);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        
        osc1.start(now);
        osc1.stop(now + 0.08);
        osc2.start(now);
        osc2.stop(now + 0.12);
      } else {
        // Checking off: Soft mechanical release click
        osc1.type = "triangle";
        osc1.frequency.setValueAtTime(800, now);
        osc1.frequency.exponentialRampToValueAtTime(100, now + 0.06);
        gain1.gain.setValueAtTime(0.06, now);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        
        osc1.start(now);
        osc1.stop(now + 0.06);
      }
    } catch (e) {
      console.warn("AudioContext failed to initialize (waiting for user interaction):", e);
    }
  };

  // ── Load Active Record ──
  useEffect(() => {
    if (activeRecordId === "default") {
      // Load legacy single-record state
      setBuilding(localStorage.getItem("hqs_building") || "");
      setUnit(localStorage.getItem("hqs_unit") || "");
      try {
        const savedCustom = localStorage.getItem("hqs_custom_items");
        setCustomItems(savedCustom ? JSON.parse(savedCustom) : []);
        const savedChecked = localStorage.getItem("hqs_checked_timestamps");
        setCheckedTimestamps(savedChecked ? JSON.parse(savedChecked) : {});
      } catch (e) {
        console.error("Error loading default record:", e);
      }
    } else {
      const active = records.find(r => r.id === activeRecordId);
      if (active) {
        setBuilding(active.building);
        setUnit(active.unit);
        setCustomItems(active.customItems);
        setCheckedTimestamps(active.checkedTimestamps);
      }
    }
  }, [activeRecordId, records]);

  // ── Auto-Save Active Record to LocalStorage ──
  useEffect(() => {
    if (activeRecordId === "default") {
      localStorage.setItem("hqs_building", building);
      localStorage.setItem("hqs_unit", unit);
      localStorage.setItem("hqs_custom_items", JSON.stringify(customItems));
      localStorage.setItem("hqs_checked_timestamps", JSON.stringify(checkedTimestamps));
    } else {
      setInspectionRecords(prev => {
        const updated = prev.map(r => {
          if (r.id === activeRecordId) {
            return {
              ...r,
              building,
              unit,
              customItems,
              checkedTimestamps,
              lastUpdated: new Date().toLocaleString()
            };
          }
          return r;
        });
        localStorage.setItem("hqs_all_records", JSON.stringify(updated));
        return updated;
      });
    }
  }, [building, unit, customItems, checkedTimestamps, activeRecordId]);

  // Save the list of all records whenever it changes
  useEffect(() => {
    localStorage.setItem("hqs_all_records", JSON.stringify(records));
  }, [records]);

  // Save active record ID
  useEffect(() => {
    localStorage.setItem("hqs_active_record_id", activeRecordId);
  }, [activeRecordId]);

  // ── Actions ──
  
  const toggleItem = (id: string) => {
    let willBeChecked = false;
    setCheckedTimestamps((prev) => {
      const updated = { ...prev };
      if (updated[id]) {
        delete updated[id];
        willBeChecked = false;
      } else {
        const now = new Date();
        updated[id] = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + " " + now.toLocaleDateString();
        willBeChecked = true;
      }
      playClickSound(willBeChecked);
      return updated;
    });
  };

  const addCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomText.trim()) return;
    const newItem: ChecklistItem = {
      id: `custom_${Date.now()}`,
      text: newCustomText.trim(),
      isCustom: true,
      category: "general"
    };
    setCustomItems((prev) => [...prev, newItem]);
    setNewCustomText("");
  };

  const removeCustomItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCustomItems((prev) => prev.filter((item) => item.id !== id));
    setCheckedTimestamps((prev) => {
      const updated = { ...prev };
      delete updated[id];
      return updated;
    });
  };

  // Multiple Records Actions
  const createNewRecord = () => {
    const newId = `record_${Date.now()}`;
    const newRecord: InspectionRecord = {
      id: newId,
      building: "New Building",
      unit: "Unit " + (records.length + 1),
      customItems: [],
      checkedTimestamps: {},
      lastUpdated: new Date().toLocaleString()
    };
    setInspectionRecords(prev => [newRecord, ...prev]);
    setActiveRecordId(newId);
    setSidebarOpen(false);
  };

  const deleteRecord = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm("Are you sure you want to delete this entire inspection record?")) {
      setInspectionRecords(prev => prev.filter(r => r.id !== id));
      if (activeRecordId === id) {
        setActiveRecordId("default");
      }
    }
  };

  const resetAll = () => {
    if (window.confirm("Are you sure you want to reset this checklist progress, custom items, and unit details?")) {
      setBuilding("");
      setUnit("");
      setCustomItems([]);
      setCheckedTimestamps({});
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // ── Category Icon Mapper ──
  const getCategoryIcon = (category?: string) => {
    switch (category) {
      case "fire":
        return <Flame className="h-4 w-4 text-red-400" />;
      case "plumbing":
        return <Droplets className="h-4 w-4 text-blue-400" />;
      case "electric":
        return <Zap className="h-4 w-4 text-amber-400" />;
      case "paint":
        return <Paintbrush className="h-4 w-4 text-purple-400" />;
      case "structural":
        return <ShieldCheck className="h-4 w-4 text-emerald-400" />;
      default:
        return <HelpCircle className="h-4 w-4 text-slate-400" />;
    }
  };

  // ── Core Data with categories ──
  const emergencyItems: ChecklistItem[] = [
    {
      id: "e1",
      strongPrefix: "Smoke Detectors:",
      text: "Inoperable (including missing or bad batteries), missing or removed smoke detectors.",
      category: "fire"
    },
    {
      id: "e2",
      strongPrefix: "Utilities:",
      text: "Gas, Electric and/or Water not in Service.",
      category: "electric"
    },
    {
      id: "e3",
      strongPrefix: "Major Plumbing Leaks or Flooding.",
      text: "",
      category: "plumbing"
    },
    {
      id: "e4",
      strongPrefix: "Egress & Emergency Exit:",
      text: "Ensure all hallways, doors, and pathways are completely free of blockages to guarantee safe, unobstructed exit from the unit in an emergency.",
      category: "structural"
    },
  ];

  const nonEmergencyItems: ChecklistItem[] = [
    {
      id: "ne1",
      text: "Deteriorating paint surfaces (peeling, chipping, cracked, water damaged, etc.) or stained, cracked or buckling ceilings (interior or exterior).",
      category: "paint"
    },
    { id: "ne2", text: "Loose handrails (interior or exterior).", category: "structural" },
    {
      id: "ne3",
      text: "Absence of a handrail where there are four or more consecutive steps (interior or exterior).",
      category: "structural"
    },
    {
      id: "ne4",
      text: "Absent or non-secured railings around a porch or balcony, which is 30 inches or more above the ground.",
      category: "structural"
    },
    {
      id: "ne5",
      text: "Messy yards, grass not cut, trash, or other debris left on site or in the interior of the unit.",
      category: "general"
    },
    { id: "ne6", text: "Infestation of roaches, rodents, bed bugs, or other insects.", category: "general" },
    {
      id: "ne7",
      text: "Tuckpointing needed in foundation walls or other opening requiring caulking or sealing.",
      category: "structural"
    },
    {
      id: "ne8",
      text: "Deficient door weather-stripping allowing unacceptable air infiltration in unit.",
      category: "structural"
    },
    { id: "ne9", text: "Broken or cracked windows or torn screens (lower level only).", category: "structural" },
    { id: "ne10", text: "Inoperable window (will not open or fully close).", category: "structural" },
    { id: "ne11", text: "Windows without locks.", category: "structural" },
    {
      id: "ne12",
      text: "Loose light fixtures, missing globes, missing or blown light bulbs and non-operative switches.",
      category: "electric"
    },
    { id: "ne13", text: "Tripping hazards, such as torn carpet, vinyl, etc.", category: "structural" },
    {
      id: "ne14",
      strongPrefix: "Kitchen:",
      text: "Dirty stove burners or burners do not light on command.",
      category: "general"
    },
    {
      id: "ne15",
      text: "Gaps or unsealed openings beneath kitchen sinks or bathroom vanity sinks.",
      category: "plumbing"
    },
    {
      id: "ne16",
      text: "Plumbing problems including leaks, broken or dripping faucets and running toilets.",
      category: "plumbing"
    },
    { id: "ne17", text: "Loose toilets.", category: "plumbing" },
    { id: "ne18", text: "No operable window or air ventilation fan in the bathroom.", category: "general" },
    {
      id: "ne19",
      text: "Loose electrical outlets, broken or missing outlet covers or electric wire connections not enclosed in junction boxes.",
      category: "electric"
    },
    { id: "ne20", text: "Gaps in electrical fittings & circuit breaker boxes.", category: "electric" },
    {
      id: "ne21",
      text: "Furnace or water heater flues not properly aligned and sealed at chimney.",
      category: "structural"
    },
    {
      id: "ne22",
      text: "Slope of flue on water heater and furnace to ensure proper drafting and ventilation.",
      category: "structural"
    },
    { id: "ne23", text: "Dirty furnace filter.", category: "general" },
    {
      id: "ne24",
      text: "Water heater discharge line leaking, missing, or not terminating approximately 6 inches from the floor.",
      category: "plumbing"
    },
  ];

  // ── Progress Calculations ──
  const totalItemsCount = emergencyItems.length + nonEmergencyItems.length + customItems.length;
  const completedItemsCount = Object.keys(checkedTimestamps).length;
  const progressPercent = totalItemsCount > 0 ? Math.round((completedItemsCount / totalItemsCount) * 100) : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a1628] via-[#0d1f3c] to-[#0f2550] text-[#cdd8f0] flex print:bg-white print:text-black print:block">
      
      {/* ── Sidebar for Inspection Records ── */}
      <aside 
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-[#081222] border-r border-white/10 p-5 flex flex-col gap-4 transform transition-transform duration-300 print:hidden ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0 md:static md:h-screen md:flex-shrink-0`}
      >
        <div className="flex justify-between items-center pb-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-400" />
            <span className="font-bold text-sm tracking-wider uppercase text-white">Inspections List</span>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => setSidebarOpen(false)} 
            className="md:hidden text-slate-400 hover:text-white"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Create New Inspection Button */}
        <Button 
          onClick={createNewRecord}
          className="w-full bg-blue-600 hover:bg-blue-500 text-white flex items-center justify-center gap-2 text-xs font-semibold py-2.5 rounded-lg shadow-lg shadow-blue-900/30"
        >
          <PlusCircle className="h-4 w-4" />
          New Inspection
        </Button>

        {/* List of Inspections */}
        <div className="flex-grow overflow-y-auto flex flex-col gap-2 pr-1">
          {/* Default/Legacy Record */}
          <div 
            onClick={() => { setActiveRecordId("default"); setSidebarOpen(false); }}
            className={`p-3 rounded-lg border cursor-pointer transition-all ${
              activeRecordId === "default" 
                ? "bg-blue-600/15 border-blue-400/40 text-white" 
                : "bg-slate-950/20 border-white/5 text-slate-400 hover:bg-white/5"
            }`}
          >
            <div className="font-semibold text-xs truncate">
              {building || "Active Inspection"}
            </div>
            <div className="text-[10px] text-slate-500 mt-1">
              Unit: {unit || "Not Specified"}
            </div>
          </div>

          {/* User Records */}
          {records.map((r) => (
            <div 
              key={r.id}
              onClick={() => { setActiveRecordId(r.id); setSidebarOpen(false); }}
              className={`p-3 rounded-lg border cursor-pointer relative group transition-all ${
                activeRecordId === r.id 
                  ? "bg-blue-600/15 border-blue-400/40 text-white" 
                  : "bg-slate-950/20 border-white/5 text-slate-400 hover:bg-white/5"
              }`}
            >
              <div className="font-semibold text-xs truncate pr-6">
                {r.building || "Unnamed Building"}
              </div>
              <div className="text-[10px] text-slate-500 mt-1 flex justify-between">
                <span>Unit: {r.unit || "N/A"}</span>
                <span>{Object.keys(r.checkedTimestamps).length} checked</span>
              </div>
              <button 
                onClick={(e) => deleteRecord(r.id, e)}
                className="absolute right-2 top-2 opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300 p-1 rounded transition-opacity"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="text-[10px] text-slate-500 text-center border-t border-white/10 pt-4">
          &copy; ApartmentCorp Inspector Suite
        </div>
      </aside>

      {/* ── Main Content Area ── */}
      <div className="flex-grow min-h-screen overflow-y-auto px-4 py-8 sm:py-12 print:p-0">
        
        {/* Mobile Header bar */}
        <div className="max-w-[820px] mx-auto flex items-center justify-between mb-6 md:hidden print:hidden">
          <Button 
            onClick={() => setSidebarOpen(true)}
            className="bg-slate-900/50 border border-white/10 text-slate-300 hover:text-white px-3 py-1.5 flex items-center gap-1.5 text-xs"
          >
            <Menu className="h-4 w-4" />
            Inspections
          </Button>
          <div className="text-xs text-blue-300/80 font-bold">
            Unit: {unit || "N/A"}
          </div>
        </div>

        {/* ── Header ── */}
        <header className="text-center mb-8 print:mb-6">
          <a
            href="https://www.apartmentcorp.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block transition-all duration-300 hover:scale-105 hover:drop-shadow-[0_0_18px_rgba(100,160,255,0.55)] print:pointer-events-none"
          >
            <img
              src="/manus-storage/AptCorpShimmer_refined_e40dbe01.gif"
              alt="ApartmentCorp"
              className="h-20 sm:h-24 w-auto filter drop-shadow-[0_2px_10px_rgba(255,255,255,0.15)] drop-shadow-[0_8px_24px_rgba(0,0,0,0.7)] print:h-[65pt] print:grayscale print:contrast-125"
            />
          </a>
          <h1 className="mt-4 text-xl sm:text-2xl font-bold tracking-wider uppercase text-[#e8f0ff] drop-shadow-[0_2px_12px_rgba(50,120,255,0.4)] print:text-black print:shadow-none print:text-[14pt] print:mt-4">
            HQS Fail Inspections Checklist
          </h1>
          <div className="w-16 h-[3px] bg-gradient-to-r from-blue-600 via-blue-400 to-blue-600 rounded-full mx-auto mt-3 print:bg-blue-700 print:w-[50pt] print:h-[2px]" />
        </header>

        {/* ── Action Buttons (Top Bar) ── */}
        <div className="max-w-[820px] mx-auto mb-5 flex justify-between items-center gap-3 print:hidden">
          <div className="text-[10px] sm:text-xs text-blue-300/50 font-medium">
            Progress is automatically saved as you click
          </div>
          <div className="flex gap-2">
            {(completedItemsCount > 0 || building || unit || customItems.length > 0) && (
              <Button
                variant="outline"
                onClick={resetAll}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] border-red-500/30 hover:border-red-500/60 text-red-300 hover:text-white bg-red-950/10 hover:bg-red-900/20 transition-all"
              >
                <RefreshCw className="h-3 w-3" />
                Reset Record
              </Button>
            )}
            <Button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-400/45 bg-blue-600/18 text-blue-300 hover:bg-blue-600/32 hover:border-blue-400 hover:shadow-[0_0_14px_rgba(96,165,250,0.25)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-150 font-semibold text-[11px]"
            >
              <Printer className="h-3 w-3" />
              Export PDF
            </Button>
          </div>
        </div>

        {/* ── Card Wrapper ── */}
        <main className="max-w-[820px] mx-auto bg-white/4 border border-white/9 rounded-2xl p-5 sm:p-8 backdrop-blur-xl shadow-[0_20px_60px_rgba(0,0,0,0.5)] inset-shadow-[0_1px_0_rgba(255,255,255,0.08)] print:bg-white print:border print:border-gray-300 print:rounded-lg print:shadow-none print:p-6">
          
          {/* Print Metadata Display (Only shown on PDF print) */}
          <div className="hidden print:block mb-6 pb-4 border-b border-gray-300">
            <table className="w-full text-[10pt]">
              <tbody>
                <tr>
                  <td className="font-bold py-1 w-1/3">Building / Address:</td>
                  <td className="py-1 border-b border-gray-200">{building || "_________________________________"}</td>
                </tr>
                <tr>
                  <td className="font-bold py-1">Unit Number:</td>
                  <td className="py-1 border-b border-gray-200">{unit || "___________"}</td>
                </tr>
                <tr>
                  <td className="font-bold py-1">Inspection Progress:</td>
                  <td className="py-1 border-b border-gray-200">{completedItemsCount} / {totalItemsCount} Completed ({progressPercent}%)</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* ── Metadata / Location Inputs ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6 pb-5 border-b border-white/8 print:hidden">
            <div className="relative">
              <label className="block text-[9px] font-bold uppercase tracking-wider text-blue-300/70 mb-1">
                Building Name / Address
              </label>
              <div className="relative">
                <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-blue-400/60" />
                <input
                  type="text"
                  value={building}
                  onChange={(e) => setBuilding(e.target.value)}
                  placeholder="e.g. Wilshire Apartments"
                  className="w-full pl-9 pr-4 py-1.5 bg-slate-950/40 border border-white/8 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-400/60 transition-all"
                />
              </div>
            </div>
            <div className="relative">
              <label className="block text-[9px] font-bold uppercase tracking-wider text-blue-300/70 mb-1">
                Unit Number
              </label>
              <div className="relative">
                <Hash className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-blue-400/60" />
                <input
                  type="text"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="e.g. 402B"
                  className="w-full pl-9 pr-4 py-1.5 bg-slate-950/40 border border-white/8 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-400/60 transition-all"
                />
              </div>
            </div>
          </div>

          {/* ── Sleek Progress Bar ── */}
          <div className="mb-6 bg-slate-950/30 border border-white/5 rounded-xl p-4 print:border-gray-200 print:mb-6 print:p-3">
            <div className="flex justify-between items-center mb-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-300/80 print:text-gray-800">
                Inspection Progress
              </span>
              <span className="text-xs font-extrabold text-blue-400 print:text-black">
                {completedItemsCount} / {totalItemsCount} Completed ({progressPercent}%)
              </span>
            </div>
            <div className="w-full h-2 bg-slate-900/60 rounded-full overflow-hidden border border-white/5 print:border-gray-300 print:bg-gray-100">
              <div
                className="h-full bg-gradient-to-r from-blue-600 via-blue-400 to-emerald-400 rounded-full transition-all duration-500 ease-out print:bg-gray-700"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* ── Add Custom Item Form ── */}
          <form onSubmit={addCustomItem} className="mb-6 flex gap-2 print:hidden">
            <input
              type="text"
              value={newCustomText}
              onChange={(e) => setNewCustomText(e.target.value)}
              placeholder="Add custom checklist item manually..."
              className="flex-grow px-4 py-1.5 bg-slate-950/30 border border-white/8 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-400/60 transition-all"
            />
            <Button
              type="submit"
              className="flex items-center gap-1.5 px-4 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold transition-all"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Item
            </Button>
          </form>

          {/* ── Emergency Section ── */}
          <section className="mb-8">
            <div className="inline-flex items-center gap-2 text-[0.72rem] font-bold tracking-widest uppercase px-3 py-1 rounded-full mb-3 bg-gradient-to-r from-red-600/25 to-red-600/12 border border-red-500/40 text-red-300 print:bg-red-50 print:border-red-400 print:text-red-700 print:rounded-md print:px-3 print:py-1 print:text-[7.5pt]">
              <span className="w-1.5 h-1.5 rounded-full bg-red-500 shadow-[0_0_6px_#ef4444] print:shadow-none" />
              24-Hour Emergency Repair Items
            </div>

            <ul className="flex flex-col gap-2 list-none">
              {emergencyItems.map((item) => {
                const timestamp = checkedTimestamps[item.id];
                const isChecked = !!timestamp;
                return (
                  <li
                    key={item.id}
                    onClick={() => toggleItem(item.id)}
                    className={`flex items-start gap-3.5 p-3 px-4 rounded-xl bg-white/3 border border-white/6 cursor-pointer select-none transition-all duration-150 hover:bg-blue-400/8 hover:border-blue-400/20 hover:translate-x-1 print:hover:bg-white print:hover:border-gray-300 print:hover:translate-x-0 print:cursor-default print:bg-white print:border-gray-200 print:rounded-md print:p-3 print:gap-4 print:break-inside-avoid ${
                      isChecked ? "bg-blue-600/12 border-blue-400/30" : ""
                    }`}
                  >
                    {/* 3D Checkbox */}
                    <div
                      className={`flex-shrink-0 w-6 h-6 rounded-md relative mt-0.5 transition-all duration-200 print:w-[13pt] print:h-[13pt] print:rounded-sm print:bg-white print:border-[1.5px] print:border-gray-600 print:shadow-none ${
                        isChecked
                          ? "bg-gradient-to-br from-blue-500 to-blue-700 border-blue-400 shadow-[0_0_12px_rgba(96,165,250,0.3)]"
                          : "bg-gradient-to-br from-[#1e3a6e] to-[#0f2040] border-blue-400/40 shadow-[3px_3px_6px_rgba(0,0,0,0.5),-1px_-1px_3px_rgba(255,255,255,0.06)]"
                      }`}
                    >
                      <Check
                        className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-3.5 w-3.5 text-blue-100 transition-all duration-200 print:hidden ${
                          isChecked ? "scale-100 opacity-100" : "scale-0 opacity-0"
                        }`}
                      />
                    </div>
                    {/* Item Content Block */}
                    <div className="flex-grow flex flex-col gap-1">
                      <div className="flex items-start gap-2">
                        <span className="mt-0.5 print:hidden">
                          {getCategoryIcon(item.category)}
                        </span>
                        <span
                          className={`text-[0.88rem] leading-relaxed text-[#c7d8f5] transition-all duration-200 print:text-black print:text-[9.5pt] print:leading-normal ${
                            isChecked ? "line-through text-blue-300/50" : ""
                          }`}
                        >
                          {item.strongPrefix && (
                            <strong className="text-[#e2ecff] font-semibold mr-1.5 print:text-black">
                              {item.strongPrefix}
                            </strong>
                          )}
                          {item.text}
                        </span>
                      </div>
                      {/* Timestamp display */}
                      {isChecked && (
                        <div className="flex items-center gap-1 text-[9px] text-emerald-400/80 font-medium ml-6 print:text-gray-600 print:text-[7.5pt] print:ml-0">
                          <Calendar className="h-2.5 w-2.5" />
                          <span>Completed: {timestamp}</span>
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* ── Non-Emergency Section ── */}
          <section className={customItems.length > 0 ? "mb-8" : ""}>
            <div className="inline-flex items-center gap-2 text-[0.72rem] font-bold tracking-widest uppercase px-3 py-1 rounded-full mb-3 bg-gradient-to-r from-blue-600/25 to-blue-600/12 border border-blue-400/35 text-blue-300 print:bg-blue-50 print:border-blue-300 print:text-blue-700 print:rounded-md print:px-3 print:py-1 print:text-[7.5pt]">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400 shadow-[0_0_6px_#60a5fa] print:shadow-none" />
              Non-Emergency Items
            </div>

            <ul className="flex flex-col gap-2 list-none">
              {nonEmergencyItems.map((item) => {
                const timestamp = checkedTimestamps[item.id];
                const isChecked = !!timestamp;
                return (
                  <li
                    key={item.id}
                    onClick={() => toggleItem(item.id)}
                    className={`flex items-start gap-3.5 p-3 px-4 rounded-xl bg-white/3 border border-white/6 cursor-pointer select-none transition-all duration-150 hover:bg-blue-400/8 hover:border-blue-400/20 hover:translate-x-1 print:hover:bg-white print:hover:border-gray-300 print:hover:translate-x-0 print:cursor-default print:bg-white print:border-gray-200 print:rounded-md print:p-3 print:gap-4 print:break-inside-avoid ${
                      isChecked ? "bg-blue-600/12 border-blue-400/30" : ""
                    }`}
                  >
                    {/* 3D Checkbox */}
                    <div
                      className={`flex-shrink-0 w-6 h-6 rounded-md relative mt-0.5 transition-all duration-200 print:w-[13pt] print:h-[13pt] print:rounded-sm print:bg-white print:border-[1.5px] print:border-gray-600 print:shadow-none ${
                        isChecked
                          ? "bg-gradient-to-br from-blue-500 to-blue-700 border-blue-400 shadow-[0_0_12px_rgba(96,165,250,0.3)]"
                          : "bg-gradient-to-br from-[#1e3a6e] to-[#0f2040] border-blue-400/40 shadow-[3px_3px_6px_rgba(0,0,0,0.5),-1px_-1px_3px_rgba(255,255,255,0.06)]"
                      }`}
                    >
                      <Check
                        className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-3.5 w-3.5 text-blue-100 transition-all duration-200 print:hidden ${
                          isChecked ? "scale-100 opacity-100" : "scale-0 opacity-0"
                        }`}
                      />
                    </div>
                    {/* Item Content Block */}
                    <div className="flex-grow flex flex-col gap-1">
                      <div className="flex items-start gap-2">
                        <span className="mt-0.5 print:hidden">
                          {getCategoryIcon(item.category)}
                        </span>
                        <span
                          className={`text-[0.88rem] leading-relaxed text-[#c7d8f5] transition-all duration-200 print:text-black print:text-[9.5pt] print:leading-normal ${
                            isChecked ? "line-through text-blue-300/50" : ""
                          }`}
                        >
                          {item.strongPrefix && (
                            <strong className="text-[#e2ecff] font-semibold mr-1.5 print:text-black">
                              {item.strongPrefix}
                            </strong>
                          )}
                          {item.text}
                        </span>
                      </div>
                      {/* Timestamp display */}
                      {isChecked && (
                        <div className="flex items-center gap-1 text-[9px] text-emerald-400/80 font-medium ml-6 print:text-gray-600 print:text-[7.5pt] print:ml-0">
                          <Calendar className="h-2.5 w-2.5" />
                          <span>Completed: {timestamp}</span>
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* ── Custom Added Items Section ── */}
          {customItems.length > 0 && (
            <section>
              <div className="inline-flex items-center gap-2 text-[0.72rem] font-bold tracking-widest uppercase px-3 py-1 rounded-full mb-3 bg-gradient-to-r from-emerald-600/25 to-emerald-600/12 border border-emerald-400/35 text-emerald-300 print:bg-emerald-50 print:border-emerald-300 print:text-emerald-700 print:rounded-md print:px-3 print:py-1 print:text-[7.5pt]">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399] print:shadow-none" />
                Custom Checklist Items
              </div>

              <ul className="flex flex-col gap-2 list-none">
                {customItems.map((item) => {
                  const timestamp = checkedTimestamps[item.id];
                  const isChecked = !!timestamp;
                  return (
                    <li
                      key={item.id}
                      onClick={() => toggleItem(item.id)}
                      className={`group flex items-start gap-3.5 p-3 px-4 rounded-xl bg-white/3 border border-white/6 cursor-pointer select-none transition-all duration-150 hover:bg-blue-400/8 hover:border-blue-400/20 hover:translate-x-1 print:hover:bg-white print:hover:border-gray-300 print:hover:translate-x-0 print:cursor-default print:bg-white print:border-gray-200 print:rounded-md print:p-3 print:gap-4 print:break-inside-avoid ${
                        isChecked ? "bg-blue-600/12 border-blue-400/30" : ""
                      }`}
                    >
                      {/* 3D Checkbox */}
                      <div
                        className={`flex-shrink-0 w-6 h-6 rounded-md relative mt-0.5 transition-all duration-200 print:w-[13pt] print:h-[13pt] print:rounded-sm print:bg-white print:border-[1.5px] print:border-gray-600 print:shadow-none ${
                          isChecked
                            ? "bg-gradient-to-br from-blue-500 to-blue-700 border-blue-400 shadow-[0_0_12px_rgba(96,165,250,0.3)]"
                            : "bg-gradient-to-br from-[#1e3a6e] to-[#0f2040] border-blue-400/40 shadow-[3px_3px_6px_rgba(0,0,0,0.5),-1px_-1px_3px_rgba(255,255,255,0.06)]"
                        }`}
                      >
                        <Check
                          className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-3.5 w-3.5 text-blue-100 transition-all duration-200 print:hidden ${
                            isChecked ? "scale-100 opacity-100" : "scale-0 opacity-0"
                          }`}
                        />
                      </div>
                      {/* Item Content Block */}
                      <div className="flex-grow flex flex-col gap-1">
                        <div className="flex items-start gap-2">
                          <span className="mt-0.5 print:hidden">
                            {getCategoryIcon(item.category)}
                          </span>
                          <span
                            className={`text-[0.88rem] leading-relaxed text-[#c7d8f5] transition-all duration-200 print:text-black print:text-[9.5pt] print:leading-normal ${
                              isChecked ? "line-through text-blue-300/50" : ""
                            }`}
                          >
                            {item.text}
                          </span>
                        </div>
                        {/* Timestamp display */}
                        {isChecked && (
                          <div className="flex items-center gap-1 text-[9px] text-emerald-400/80 font-medium ml-6 print:text-gray-600 print:text-[7.5pt] print:ml-0">
                            <Calendar className="h-2.5 w-2.5" />
                            <span>Completed: {timestamp}</span>
                          </div>
                        )}
                      </div>
                      {/* Delete button for custom items */}
                      <button
                        onClick={(e) => removeCustomItem(item.id, e)}
                        className="opacity-0 group-hover:opacity-100 text-red-400/70 hover:text-red-400 p-1.5 rounded-md hover:bg-red-500/10 transition-all print:hidden"
                        title="Delete custom item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

        </main>

        {/* ── Footer ── */}
        <footer className="text-center mt-10 text-xs text-blue-300/40 tracking-wider print:text-gray-500 print:mt-6 print:border-t print:border-gray-200 print:pt-4">
          &copy; ApartmentCorp &mdash; HQS Inspection Reference
        </footer>
      </div>
    </div>
  );
}
