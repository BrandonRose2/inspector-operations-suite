import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Check, Printer, ExternalLink, RefreshCw } from "lucide-react";

interface ChecklistItem {
  id: string;
  text: string;
  strongPrefix?: string;
}

export default function Home() {
  // State for interactive checkboxes with localStorage persistence
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem("hqs_checked_items");
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      console.error("Failed to load checked items from localStorage:", e);
      return {};
    }
  });

  const toggleItem = (id: string) => {
    setCheckedItems((prev) => {
      const updated = {
        ...prev,
        [id]: !prev[id],
      };
      try {
        localStorage.setItem("hqs_checked_items", JSON.stringify(updated));
      } catch (e) {
        console.error("Failed to save checked items to localStorage:", e);
      }
      return updated;
    });
  };

  const resetAll = () => {
    setCheckedItems({});
    try {
      localStorage.removeItem("hqs_checked_items");
    } catch (e) {
      console.error("Failed to clear localStorage:", e);
    }
  };

  const handlePrint = () => {
    window.print();
  };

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

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a1628] via-[#0d1f3c] to-[#0f2550] text-[#cdd8f0] px-4 py-10 sm:py-16 print:bg-white print:text-black print:p-0">
      {/* ── Header ── */}
      <header className="text-center mb-10 print:mb-6">
        <a
          href="https://www.apartmentcorp.com"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block transition-all duration-300 hover:scale-105 hover:drop-shadow-[0_0_18px_rgba(100,160,255,0.55)] print:pointer-events-none"
        >
          <img
            src="/manus-storage/AptCorpShimmer_refined_e40dbe01.gif"
            alt="ApartmentCorp"
            className="h-28 w-auto filter drop-shadow-[0_2px_10px_rgba(255,255,255,0.15)] drop-shadow-[0_8px_24px_rgba(0,0,0,0.7)] print:h-[70pt] print:grayscale print:contrast-125"
          />
        </a>
        <h1 className="mt-6 text-2xl sm:text-3xl font-bold tracking-wider uppercase text-[#e8f0ff] drop-shadow-[0_2px_12px_rgba(50,120,255,0.4)] print:text-black print:shadow-none print:text-[15pt] print:mt-4">
          Items Most Likely to Fail HQS Inspections
        </h1>
        <div className="w-20 h-[3px] bg-gradient-to-r from-blue-600 via-blue-400 to-blue-600 rounded-full mx-auto mt-4 print:bg-blue-700 print:w-[60pt] print:h-[2px]" />
      </header>

      {/* ── Action Buttons ── */}
      <div className="max-w-[820px] mx-auto mb-5 flex justify-end gap-3 print:hidden">
        {Object.keys(checkedItems).length > 0 && (
          <Button
            variant="outline"
            onClick={resetAll}
            className="flex items-center gap-2 px-4 py-2 border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white bg-slate-900/40 hover:bg-slate-800/40 transition-all"
          >
            <RefreshCw className="h-4 w-4" />
            Reset Progress
          </Button>
        )}
        <Button
          onClick={handlePrint}
          className="flex items-center gap-2 px-5 py-2.5 rounded-lg border border-blue-400/45 bg-blue-600/18 text-blue-300 hover:bg-blue-600/32 hover:border-blue-400 hover:shadow-[0_0_14px_rgba(96,165,250,0.25)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-150 font-semibold text-sm"
        >
          <Printer className="h-4 w-4" />
          Export as PDF
        </Button>
      </div>

      {/* ── Card Wrapper ── */}
      <main className="max-w-[820px] mx-auto bg-white/4 border border-white/9 rounded-2xl p-6 sm:p-10 backdrop-blur-xl shadow-[0_20px_60px_rgba(0,0,0,0.5)] inset-shadow-[0_1px_0_rgba(255,255,255,0.08)] print:bg-white print:border print:border-gray-300 print:rounded-lg print:shadow-none print:p-6">
        
        {/* ── Emergency Section ── */}
        <section className="mb-10">
          <div className="inline-flex items-center gap-2.5 text-[0.78rem] font-bold tracking-widest uppercase px-4 py-1.5 rounded-full mb-5 bg-gradient-to-r from-red-600/25 to-red-600/12 border border-red-500/40 text-red-300 print:bg-red-50 print:border-red-400 print:text-red-700 print:rounded-md print:px-3 print:py-1 print:text-[7.5pt]">
            <span className="w-2 h-2 rounded-full bg-red-500 shadow-[0_0_6px_#ef4444] print:shadow-none" />
            24-Hour Emergency Repair Items
          </div>

          <ul className="flex flex-col gap-2.5 list-none">
            {emergencyItems.map((item) => {
              const isChecked = !!checkedItems[item.id];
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
                  {/* Item Text */}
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
                </li>
              );
            })}
          </ul>
        </section>

        {/* ── Non-Emergency Section ── */}
        <section>
          <div className="inline-flex items-center gap-2.5 text-[0.78rem] font-bold tracking-widest uppercase px-4 py-1.5 rounded-full mb-5 bg-gradient-to-r from-blue-600/25 to-blue-600/12 border border-blue-400/35 text-blue-300 print:bg-blue-50 print:border-blue-300 print:text-blue-700 print:rounded-md print:px-3 print:py-1 print:text-[7.5pt]">
            <span className="w-2 h-2 rounded-full bg-blue-400 shadow-[0_0_6px_#60a5fa] print:shadow-none" />
            Non-Emergency Items
          </div>

          <ul className="flex flex-col gap-2.5 list-none">
            {nonEmergencyItems.map((item) => {
              const isChecked = !!checkedItems[item.id];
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
                  {/* Item Text */}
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
                </li>
              );
            })}
          </ul>
        </section>

      </main>

      {/* ── Footer ── */}
      <footer className="text-center mt-10 text-xs text-blue-300/40 tracking-wider print:text-gray-500 print:mt-6 print:border-t print:border-gray-200 print:pt-4">
        &copy; ApartmentCorp &mdash; HQS Inspection Reference
      </footer>
    </div>
  );
}
