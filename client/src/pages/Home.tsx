import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Check, Printer, RefreshCw, Plus, Trash2, Calendar, Building, Hash } from "lucide-react";

interface ChecklistItem {
  id: string;
  text: string;
  strongPrefix?: string;
  isCustom?: boolean;
}

export default function Home() {
  // ── State with localStorage persistence ──
  
  // Metadata fields
  const [building, setBuilding] = useState(() => {
    return localStorage.getItem("hqs_building") || "";
  });
  
  const [unit, setUnit] = useState(() => {
    return localStorage.getItem("hqs_unit") || "";
  });

  // Custom added items
  const [customItems, setCustomItems] = useState<ChecklistItem[]>(() => {
    try {
      const saved = localStorage.getItem("hqs_custom_items");
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error("Failed to load custom items:", e);
      return [];
    }
  });

  // Checked state mapping item ID to its completion timestamp (string) or null
  const [checkedTimestamps, setCheckedTimestamps] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem("hqs_checked_timestamps");
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      console.error("Failed to load checked timestamps:", e);
      return {};
    }
  });

  // Input for adding a new custom item
  const [newCustomText, setNewCustomText] = useState("");

  // ── Auto-save to LocalStorage on state changes ──
  useEffect(() => {
    localStorage.setItem("hqs_building", building);
  }, [building]);

  useEffect(() => {
    localStorage.setItem("hqs_unit", unit);
  }, [unit]);

  useEffect(() => {
    localStorage.setItem("hqs_custom_items", JSON.stringify(customItems));
  }, [customItems]);

  useEffect(() => {
    localStorage.setItem("hqs_checked_timestamps", JSON.stringify(checkedTimestamps));
  }, [checkedTimestamps]);

  // ── Actions ──
  
  const toggleItem = (id: string) => {
    setCheckedTimestamps((prev) => {
      const updated = { ...prev };
      if (updated[id]) {
        delete updated[id];
      } else {
        const now = new Date();
        updated[id] = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + " " + now.toLocaleDateString();
      }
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
    };
    setCustomItems((prev) => [...prev, newItem]);
    setNewCustomText("");
  };

  const removeCustomItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent toggling the item when clicking delete
    setCustomItems((prev) => prev.filter((item) => item.id !== id));
    setCheckedTimestamps((prev) => {
      const updated = { ...prev };
      delete updated[id];
      return updated;
    });
  };

  const resetAll = () => {
    if (window.confirm("Are you sure you want to reset all checklist progress, custom items, and unit details?")) {
      setBuilding("");
      setUnit("");
      setCustomItems([]);
      setCheckedTimestamps({});
      localStorage.removeItem("hqs_building");
      localStorage.removeItem("hqs_unit");
      localStorage.removeItem("hqs_custom_items");
      localStorage.removeItem("hqs_checked_timestamps");
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // ── Core Data ──
  const emergencyItems: ChecklistItem[] = [
    {
      id: "e1",
      strongPrefix: "Smoke Detectors:",
      text: "Inoperable (including missing or bad batteries), missing or removed smoke detectors.",
    },
    {
      id: "e2",
      strongPrefix: "Utilities:",
      text: "Gas, Electric and/or Water not in Service.",
    },
    {
      id: "e3",
      strongPrefix: "Major Plumbing Leaks or Flooding.",
      text: "",
    },
    {
      id: "e4",
      strongPrefix: "Egress & Emergency Exit:",
      text: "Ensure all hallways, doors, and pathways are completely free of blockages to guarantee safe, unobstructed exit from the unit in an emergency.",
    },
  ];

  const nonEmergencyItems: ChecklistItem[] = [
    {
      id: "ne1",
      text: "Deteriorating paint surfaces (peeling, chipping, cracked, water damaged, etc.) or stained, cracked or buckling ceilings (interior or exterior).",
    },
    { id: "ne2", text: "Loose handrails (interior or exterior)." },
    {
      id: "ne3",
      text: "Absence of a handrail where there are four or more consecutive steps (interior or exterior).",
    },
    {
      id: "ne4",
      text: "Absent or non-secured railings around a porch or balcony, which is 30 inches or more above the ground.",
    },
    {
      id: "ne5",
      text: "Messy yards, grass not cut, trash, or other debris left on site or in the interior of the unit.",
    },
    { id: "ne6", text: "Infestation of roaches, rodents, bed bugs, or other insects." },
    {
      id: "ne7",
      text: "Tuckpointing needed in foundation walls or other opening requiring caulking or sealing.",
    },
    {
      id: "ne8",
      text: "Deficient door weather-stripping allowing unacceptable air infiltration in unit.",
    },
    { id: "ne9", text: "Broken or cracked windows or torn screens (lower level only)." },
    { id: "ne10", text: "Inoperable window (will not open or fully close)." },
    { id: "ne11", text: "Windows without locks." },
    {
      id: "ne12",
      text: "Loose light fixtures, missing globes, missing or blown light bulbs and non-operative switches.",
    },
    { id: "ne13", text: "Tripping hazards, such as torn carpet, vinyl, etc." },
    {
      id: "ne14",
      strongPrefix: "Kitchen:",
      text: "Dirty stove burners or burners do not light on command.",
    },
    {
      id: "ne15",
      text: "Gaps or unsealed openings beneath kitchen sinks or bathroom vanity sinks.",
    },
    {
      id: "ne16",
      text: "Plumbing problems including leaks, broken or dripping faucets and running toilets.",
    },
    { id: "ne17", text: "Loose toilets." },
    { id: "ne18", text: "No operable window or air ventilation fan in the bathroom." },
    {
      id: "ne19",
      text: "Loose electrical outlets, broken or missing outlet covers or electric wire connections not enclosed in junction boxes.",
    },
    { id: "ne20", text: "Gaps in electrical fittings & circuit breaker boxes." },
    {
      id: "ne21",
      text: "Furnace or water heater flues not properly aligned and sealed at chimney.",
    },
    {
      id: "ne22",
      text: "Slope of flue on water heater and furnace to ensure proper drafting and ventilation.",
    },
    { id: "ne23", text: "Dirty furnace filter." },
    {
      id: "ne24",
      text: "Water heater discharge line leaking, missing, or not terminating approximately 6 inches from the floor.",
    },
  ];

  // ── Progress Calculations ──
  const totalItemsCount = emergencyItems.length + nonEmergencyItems.length + customItems.length;
  const completedItemsCount = Object.keys(checkedTimestamps).length;
  const progressPercent = totalItemsCount > 0 ? Math.round((completedItemsCount / totalItemsCount) * 100) : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a1628] via-[#0d1f3c] to-[#0f2550] text-[#cdd8f0] px-4 py-10 sm:py-16 print:bg-white print:text-black print:p-0">
      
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
            className="h-24 sm:h-28 w-auto filter drop-shadow-[0_2px_10px_rgba(255,255,255,0.15)] drop-shadow-[0_8px_24px_rgba(0,0,0,0.7)] print:h-[65pt] print:grayscale print:contrast-125"
          />
        </a>
        <h1 className="mt-5 text-xl sm:text-2xl md:text-3xl font-bold tracking-wider uppercase text-[#e8f0ff] drop-shadow-[0_2px_12px_rgba(50,120,255,0.4)] print:text-black print:shadow-none print:text-[14pt] print:mt-4">
          HQS Fail Inspections Checklist
        </h1>
        <div className="w-16 h-[3px] bg-gradient-to-r from-blue-600 via-blue-400 to-blue-600 rounded-full mx-auto mt-3 print:bg-blue-700 print:w-[50pt] print:h-[2px]" />
      </header>

      {/* ── Action Buttons (Top Bar) ── */}
      <div className="max-w-[820px] mx-auto mb-5 flex justify-between items-center gap-3 print:hidden">
        <div className="text-xs text-blue-300/60 font-medium">
          Progress automatically saved to browser
        </div>
        <div className="flex gap-2.5">
          {(completedItemsCount > 0 || building || unit || customItems.length > 0) && (
            <Button
              variant="outline"
              onClick={resetAll}
              className="flex items-center gap-2 px-3 py-1.5 text-xs border-red-500/30 hover:border-red-500/60 text-red-300 hover:text-white bg-red-950/20 hover:bg-red-900/30 transition-all"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reset All
            </Button>
          )}
          <Button
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-blue-400/45 bg-blue-600/18 text-blue-300 hover:bg-blue-600/32 hover:border-blue-400 hover:shadow-[0_0_14px_rgba(96,165,250,0.25)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-150 font-semibold text-xs"
          >
            <Printer className="h-3.5 w-3.5" />
            Export as PDF
          </Button>
        </div>
      </div>

      {/* ── Card Wrapper ── */}
      <main className="max-w-[820px] mx-auto bg-white/4 border border-white/9 rounded-2xl p-5 sm:p-10 backdrop-blur-xl shadow-[0_20px_60px_rgba(0,0,0,0.5)] inset-shadow-[0_1px_0_rgba(255,255,255,0.08)] print:bg-white print:border print:border-gray-300 print:rounded-lg print:shadow-none print:p-6">
        
        {/* ── Metadata / Location Inputs ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8 pb-6 border-b border-white/8 print:border-gray-300 print:mb-6 print:pb-4">
          <div className="relative">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-blue-300/70 mb-1.5 print:text-gray-700">
              Building Name / Address
            </label>
            <div className="relative">
              <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-400/60 print:hidden" />
              <input
                type="text"
                value={building}
                onChange={(e) => setBuilding(e.target.value)}
                placeholder="e.g. Wilshire Apartments"
                className="w-full pl-9 pr-4 py-2 bg-slate-950/40 border border-white/8 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-400/60 transition-all print:border-none print:p-0 print:text-[11pt] print:text-black print:font-semibold"
              />
            </div>
          </div>
          <div className="relative">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-blue-300/70 mb-1.5 print:text-gray-700">
              Unit Number
            </label>
            <div className="relative">
              <Hash className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-blue-400/60 print:hidden" />
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="e.g. 402B"
                className="w-full pl-9 pr-4 py-2 bg-slate-950/40 border border-white/8 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-400/60 transition-all print:border-none print:p-0 print:text-[11pt] print:text-black print:font-semibold"
              />
            </div>
          </div>
        </div>

        {/* ── Sleek Progress Bar ── */}
        <div className="mb-8 bg-slate-950/30 border border-white/5 rounded-xl p-4 print:border-gray-200 print:mb-6 print:p-3">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-300/80 print:text-gray-800">
              Inspection Progress
            </span>
            <span className="text-sm font-extrabold text-blue-400 print:text-black">
              {completedItemsCount} / {totalItemsCount} Completed ({progressPercent}%)
            </span>
          </div>
          <div className="w-full h-3 bg-slate-900/60 rounded-full overflow-hidden border border-white/5 print:border-gray-300 print:bg-gray-100">
            <div
              className="h-full bg-gradient-to-r from-blue-600 via-blue-400 to-emerald-400 rounded-full transition-all duration-500 ease-out print:bg-gray-700"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* ── Add Custom Item Form ── */}
        <form onSubmit={addCustomItem} className="mb-8 flex gap-2 print:hidden">
          <input
            type="text"
            value={newCustomText}
            onChange={(e) => setNewCustomText(e.target.value)}
            placeholder="Add custom checklist item manually..."
            className="flex-grow px-4 py-2 bg-slate-950/30 border border-white/8 rounded-lg text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-400/60 transition-all"
          />
          <Button
            type="submit"
            className="flex items-center gap-1.5 px-4 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm font-semibold transition-all"
          >
            <Plus className="h-4 w-4" />
            Add Item
          </Button>
        </form>

        {/* ── Emergency Section ── */}
        <section className="mb-10">
          <div className="inline-flex items-center gap-2.5 text-[0.75rem] font-bold tracking-widest uppercase px-3.5 py-1.5 rounded-full mb-4 bg-gradient-to-r from-red-600/25 to-red-600/12 border border-red-500/40 text-red-300 print:bg-red-50 print:border-red-400 print:text-red-700 print:rounded-md print:px-3 print:py-1 print:text-[7.5pt]">
            <span className="w-2 h-2 rounded-full bg-red-500 shadow-[0_0_6px_#ef4444] print:shadow-none" />
            24-Hour Emergency Repair Items
          </div>

          <ul className="flex flex-col gap-2.5 list-none">
            {emergencyItems.map((item) => {
              const timestamp = checkedTimestamps[item.id];
              const isChecked = !!timestamp;
              return (
                <li
                  key={item.id}
                  onClick={() => toggleItem(item.id)}
                  className={`flex items-start gap-3.5 p-3.5 px-4 rounded-xl bg-white/3 border border-white/6 cursor-pointer select-none transition-all duration-150 hover:bg-blue-400/8 hover:border-blue-400/20 hover:translate-x-1 print:hover:bg-white print:hover:border-gray-300 print:hover:translate-x-0 print:cursor-default print:bg-white print:border-gray-200 print:rounded-md print:p-3 print:gap-4 print:break-inside-avoid ${
                    isChecked ? "bg-blue-600/12 border-blue-400/30" : ""
                  }`}
                >
                  {/* 3D Checkbox */}
                  <div
                    className={`flex-shrink-0 w-6.5 h-6.5 rounded-md relative mt-0.5 transition-all duration-200 print:w-[14pt] print:h-[14pt] print:rounded-sm print:bg-white print:border-[1.5px] print:border-gray-600 print:shadow-none ${
                      isChecked
                        ? "bg-gradient-to-br from-blue-500 to-blue-700 border-blue-400 shadow-[0_0_12px_rgba(96,165,250,0.3)]"
                        : "bg-gradient-to-br from-[#1e3a6e] to-[#0f2040] border-blue-400/40 shadow-[3px_3px_6px_rgba(0,0,0,0.5),-1px_-1px_3px_rgba(255,255,255,0.06)]"
                    }`}
                  >
                    <Check
                      className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-4 w-4 text-blue-100 transition-all duration-200 print:hidden ${
                        isChecked ? "scale-100 opacity-100" : "scale-0 opacity-0"
                      }`}
                    />
                  </div>
                  {/* Item Content Block */}
                  <div className="flex-grow flex flex-col gap-1">
                    <span
                      className={`text-[0.92rem] leading-relaxed text-[#c7d8f5] transition-all duration-200 print:text-black print:text-[9.5pt] print:leading-normal ${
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
                    {/* Timestamp display */}
                    {isChecked && (
                      <div className="flex items-center gap-1 text-[10px] text-emerald-400/80 font-medium print:text-gray-600 print:text-[7.5pt]">
                        <Calendar className="h-3 w-3" />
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
        <section className={customItems.length > 0 ? "mb-10" : ""}>
          <div className="inline-flex items-center gap-2.5 text-[0.75rem] font-bold tracking-widest uppercase px-3.5 py-1.5 rounded-full mb-4 bg-gradient-to-r from-blue-600/25 to-blue-600/12 border border-blue-400/35 text-blue-300 print:bg-blue-50 print:border-blue-300 print:text-blue-700 print:rounded-md print:px-3 print:py-1 print:text-[7.5pt]">
            <span className="w-2 h-2 rounded-full bg-blue-400 shadow-[0_0_6px_#60a5fa] print:shadow-none" />
            Non-Emergency Items
          </div>

          <ul className="flex flex-col gap-2.5 list-none">
            {nonEmergencyItems.map((item) => {
              const timestamp = checkedTimestamps[item.id];
              const isChecked = !!timestamp;
              return (
                <li
                  key={item.id}
                  onClick={() => toggleItem(item.id)}
                  className={`flex items-start gap-3.5 p-3.5 px-4 rounded-xl bg-white/3 border border-white/6 cursor-pointer select-none transition-all duration-150 hover:bg-blue-400/8 hover:border-blue-400/20 hover:translate-x-1 print:hover:bg-white print:hover:border-gray-300 print:hover:translate-x-0 print:cursor-default print:bg-white print:border-gray-200 print:rounded-md print:p-3 print:gap-4 print:break-inside-avoid ${
                    isChecked ? "bg-blue-600/12 border-blue-400/30" : ""
                  }`}
                >
                  {/* 3D Checkbox */}
                  <div
                    className={`flex-shrink-0 w-6.5 h-6.5 rounded-md relative mt-0.5 transition-all duration-200 print:w-[14pt] print:h-[14pt] print:rounded-sm print:bg-white print:border-[1.5px] print:border-gray-600 print:shadow-none ${
                      isChecked
                        ? "bg-gradient-to-br from-blue-500 to-blue-700 border-blue-400 shadow-[0_0_12px_rgba(96,165,250,0.3)]"
                        : "bg-gradient-to-br from-[#1e3a6e] to-[#0f2040] border-blue-400/40 shadow-[3px_3px_6px_rgba(0,0,0,0.5),-1px_-1px_3px_rgba(255,255,255,0.06)]"
                    }`}
                  >
                    <Check
                      className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-4 w-4 text-blue-100 transition-all duration-200 print:hidden ${
                        isChecked ? "scale-100 opacity-100" : "scale-0 opacity-0"
                      }`}
                    />
                  </div>
                  {/* Item Content Block */}
                  <div className="flex-grow flex flex-col gap-1">
                    <span
                      className={`text-[0.92rem] leading-relaxed text-[#c7d8f5] transition-all duration-200 print:text-black print:text-[9.5pt] print:leading-normal ${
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
                    {/* Timestamp display */}
                    {isChecked && (
                      <div className="flex items-center gap-1 text-[10px] text-emerald-400/80 font-medium print:text-gray-600 print:text-[7.5pt]">
                        <Calendar className="h-3 w-3" />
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
            <div className="inline-flex items-center gap-2.5 text-[0.75rem] font-bold tracking-widest uppercase px-3.5 py-1.5 rounded-full mb-4 bg-gradient-to-r from-emerald-600/25 to-emerald-600/12 border border-emerald-400/35 text-emerald-300 print:bg-emerald-50 print:border-emerald-300 print:text-emerald-700 print:rounded-md print:px-3 print:py-1 print:text-[7.5pt]">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399] print:shadow-none" />
              Custom Checklist Items
            </div>

            <ul className="flex flex-col gap-2.5 list-none">
              {customItems.map((item) => {
                const timestamp = checkedTimestamps[item.id];
                const isChecked = !!timestamp;
                return (
                  <li
                    key={item.id}
                    onClick={() => toggleItem(item.id)}
                    className={`group flex items-start gap-3.5 p-3.5 px-4 rounded-xl bg-white/3 border border-white/6 cursor-pointer select-none transition-all duration-150 hover:bg-blue-400/8 hover:border-blue-400/20 hover:translate-x-1 print:hover:bg-white print:hover:border-gray-300 print:hover:translate-x-0 print:cursor-default print:bg-white print:border-gray-200 print:rounded-md print:p-3 print:gap-4 print:break-inside-avoid ${
                      isChecked ? "bg-blue-600/12 border-blue-400/30" : ""
                    }`}
                  >
                    {/* 3D Checkbox */}
                    <div
                      className={`flex-shrink-0 w-6.5 h-6.5 rounded-md relative mt-0.5 transition-all duration-200 print:w-[14pt] print:h-[14pt] print:rounded-sm print:bg-white print:border-[1.5px] print:border-gray-600 print:shadow-none ${
                        isChecked
                          ? "bg-gradient-to-br from-blue-500 to-blue-700 border-blue-400 shadow-[0_0_12px_rgba(96,165,250,0.3)]"
                          : "bg-gradient-to-br from-[#1e3a6e] to-[#0f2040] border-blue-400/40 shadow-[3px_3px_6px_rgba(0,0,0,0.5),-1px_-1px_3px_rgba(255,255,255,0.06)]"
                      }`}
                    >
                      <Check
                        className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-4 w-4 text-blue-100 transition-all duration-200 print:hidden ${
                          isChecked ? "scale-100 opacity-100" : "scale-0 opacity-0"
                        }`}
                      />
                    </div>
                    {/* Item Content Block */}
                    <div className="flex-grow flex flex-col gap-1">
                      <span
                        className={`text-[0.92rem] leading-relaxed text-[#c7d8f5] transition-all duration-200 print:text-black print:text-[9.5pt] print:leading-normal ${
                          isChecked ? "line-through text-blue-300/50" : ""
                        }`}
                      >
                        {item.text}
                      </span>
                      {/* Timestamp display */}
                      {isChecked && (
                        <div className="flex items-center gap-1 text-[10px] text-emerald-400/80 font-medium print:text-gray-600 print:text-[7.5pt]">
                          <Calendar className="h-3 w-3" />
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
                      <Trash2 className="h-4 w-4" />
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
  );
}
