"use client";

import { useState } from "react";
import DatasetBuilder from "./components/DatasetBuilder";
import TrainLoRA from "./components/TrainLoRA";
import { Database, BrainCircuit, ArrowRight, Zap, Terminal } from "lucide-react";

export default function Home() {
  const [hasStarted, setHasStarted] = useState(false);
  const [activeTab, setActiveTab] = useState<"dataset" | "train">("dataset");

  // --- LANDING PAGE VIEW ---
  if (!hasStarted) {
    return (
      <main className="min-h-screen flex flex-col relative overflow-hidden">
        {/* Background Gradients */}
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0">
          <div className="absolute -top-40 -left-40 w-96 h-96 bg-blue-600/20 rounded-full blur-[100px]"></div>
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-purple-600/10 rounded-full blur-[120px]"></div>
        </div>

        <div className="relative z-10 flex flex-col items-center justify-center flex-1 text-center px-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800/50 border border-slate-700 text-slate-300 text-sm mb-6 backdrop-blur-sm">
            <Zap className="w-4 h-4 text-yellow-400 fill-current" />
            
          </div>
          
          <h1 className="text-5xl md:text-7xl font-bold bg-clip-text text-transparent bg-gradient-to-b from-white to-slate-400 mb-6 tracking-tight">
            InstaLoRA
          </h1>
          
          <p className="text-xl text-slate-400 max-w-2xl mb-10 leading-relaxed">
            The easiest way to prepare datasets and fine-tune LLMs locally. 
            Turn your instagram chat logs into LoRA adapters in minutes.
          </p>
          
          <button 
            onClick={() => setHasStarted(true)}
            className="group relative inline-flex items-center gap-3 px-8 py-4 bg-white text-slate-950 rounded-full font-bold text-lg hover:bg-slate-200 transition-all hover:shadow-[0_0_40px_-10px_rgba(255,255,255,0.3)]"
          >
            Enter Studio
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>

          {/* Features Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-20 max-w-5xl mx-auto text-left">
            <div className="p-6 rounded-2xl bg-slate-900/50 border border-slate-800 backdrop-blur-sm">
               <Database className="w-8 h-8 text-blue-400 mb-4" />
               <h3 className="text-lg font-semibold text-white mb-2">Data Prep</h3>
               <p className="text-slate-400">Drag & drop raw JSONs. Clean, format, and convert them to JSONL automatically.</p>
            </div>
            <div className="p-6 rounded-2xl bg-slate-900/50 border border-slate-800 backdrop-blur-sm">
               <BrainCircuit className="w-8 h-8 text-purple-400 mb-4" />
               <h3 className="text-lg font-semibold text-white mb-2">LoRA Training</h3>
               <p className="text-slate-400">Fine-tune Llama-3 or Mistral models with 2x faster training speed.</p>
            </div>
            <div className="p-6 rounded-2xl bg-slate-900/50 border border-slate-800 backdrop-blur-sm">
               <Terminal className="w-8 h-8 text-green-400 mb-4" />
               <h3 className="text-lg font-semibold text-white mb-2">Local Privacy</h3>
               <p className="text-slate-400">All processing happens locally on your machine. Your data never leaves.</p>
            </div>
          </div>
        </div>
      </main>
    );
  }

  // --- MAIN APP VIEW ---
  return (
    <main className="min-h-screen bg-slate-950 text-white p-6 md:p-12">
      <div className="max-w-6xl mx-auto">
        
        {/* Header Navigation */}
        <header className="flex flex-col md:flex-row md:items-center justify-between mb-10 gap-4">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setHasStarted(false)}>
            <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-lg flex items-center justify-center shadow-lg shadow-purple-500/20">
               <Zap className="w-6 h-6 text-white fill-white" />
            </div>
            <span className="text-2xl font-bold tracking-tight">InstaLoRA</span>
          </div>

          {/* TABS */}
          <div className="flex p-1 bg-slate-900 border border-slate-800 rounded-xl">
             <button 
               onClick={() => setActiveTab("dataset")}
               className={`flex items-center gap-2 px-6 py-2 rounded-lg text-sm font-medium transition-all ${
                 activeTab === "dataset" 
                 ? "bg-slate-800 text-white shadow-sm" 
                 : "text-slate-400 hover:text-white"
               }`}
             >
               <Database className="w-4 h-4" /> Prepare Dataset
             </button>
             <button 
               onClick={() => setActiveTab("train")}
               className={`flex items-center gap-2 px-6 py-2 rounded-lg text-sm font-medium transition-all ${
                 activeTab === "train" 
                 ? "bg-slate-800 text-white shadow-sm" 
                 : "text-slate-400 hover:text-white"
               }`}
             >
               <BrainCircuit className="w-4 h-4" /> Train LoRA
             </button>
          </div>
        </header>

        {/* CONTENT AREA */}
        <div className="transition-all duration-500">
           {activeTab === "dataset" ? <DatasetBuilder /> : <TrainLoRA />}
        </div>

      </div>
    </main>
  );
}