"use client";

import { useState, useRef, useEffect } from "react";
import { BrainCircuit, Play, Terminal, Loader2, Save } from "lucide-react";

export default function TrainLoRA() {
  const [isTraining, setIsTraining] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const logsEndRef = useRef<HTMLDivElement>(null);

  // Form State
  const [file, setFile] = useState<File | null>(null);
  const [config, setConfig] = useState({
    baseModel: "unsloth/llama-3-8b-bnb-4bit",
    r: 16,
    alpha: 16,
  });

  // Auto-scroll logs
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) setFile(e.target.files[0]);
  };

  const startTraining = async () => {
    if (!file) {
      alert("Please upload a dataset first");
      return;
    }
    
    setIsTraining(true);
    setLogs(["Initializing Training Session...", "Uploading dataset..."]);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("config", JSON.stringify(config));

    try {
      const response = await fetch("/api/train", {
        method: "POST",
        body: formData,
      });

      if (!response.body) throw new Error("No response body");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        buffer += chunk;
        
        // Split by lines to handle multiple logs in one chunk
        const lines = buffer.split("\n");
        // Keep the last incomplete line in the buffer
        buffer = lines.pop() || ""; 

        for (const line of lines) {
            if (!line.trim()) continue;

            if (line.startsWith("LOG:")) {
                // Parse our custom JSON logs
                try {
                    const jsonStr = line.replace("LOG:", "");
                    const data = JSON.parse(jsonStr);
                    
                    if (data.loss) {
                        setLogs(prev => [...prev, `Step ${data.step || '?'} | Loss: ${data.loss.toFixed(4)}`]);
                    } else if (data.status) {
                        setLogs(prev => [...prev, `[STATUS] ${data.status}`]);
                    } else if (data.error) {
                        setLogs(prev => [...prev, `[ERROR] ${data.error}`]);
                    }
                } catch (e) {
                    setLogs(prev => [...prev, line]);
                }
            } else if (line.startsWith("EXIT_CODE:")) {
                const code = line.replace("EXIT_CODE:", "").trim();
                if (code === "0") {
                  setLogs(prev => [...prev, "SUCCESS: Process finished."]);
                } else {
                  setLogs(prev => [...prev, `Process exited with code ${code}. Check errors above.`]);
                }
                setIsTraining(false);
            } else if (line.includes("Traceback")) {
                 // Highlight Python errors
                 setLogs(prev => [...prev, `CRITICAL ERROR: ${line}`]);
            } else {
                // Print raw stderr (like tqdm bars) but don't spam
                // You might want to filter this further
                if(!line.includes("%")) { // ignore progress bars
                     setLogs(prev => [...prev, line]);
                }
            }
        }
      }

    } catch (error: any) {
      setLogs(prev => [...prev, `FATAL ERROR: ${error.message}`]);
      setIsTraining(false);
    }
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-2xl">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-800">
          <div>
            <h2 className="text-xl font-semibold text-white">Train LoRA Adapter</h2>
            <p className="text-slate-400 text-sm">Fine-tune 4-bit quantized models using Unsloth</p>
          </div>
          <div className="p-2 bg-purple-500/10 rounded-lg">
             <BrainCircuit className="w-6 h-6 text-purple-400" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column: Configuration */}
          <div className="lg:col-span-1 space-y-6">
             <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300">Base Model</label>
                <select 
                    value={config.baseModel}
                    onChange={(e) => setConfig({...config, baseModel: e.target.value})}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-white focus:ring-2 focus:ring-purple-500 outline-none"
                >
                   <option value="unsloth/llama-3-8b-bnb-4bit">Llama-3 8B (4-bit)</option>
                   <option value="unsloth/mistral-7b-v0.3-bnb-4bit">Mistral 7B v0.3 (4-bit)</option>
                   <option value="unsloth/gemma-7b-bnb-4bit">Gemma 7B (4-bit)</option>
                </select>
             </div>

             <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300">Dataset File (.jsonl)</label>
                <input 
                    type="file" 
                    accept=".jsonl,.json"
                    onChange={handleFileChange}
                    className="w-full text-sm text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-purple-500/10 file:text-purple-400 hover:file:bg-purple-500/20"
                />
             </div>

             <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-300">Rank (r)</label>
                    <input 
                        type="number" 
                        value={config.r}
                        onChange={(e) => setConfig({...config, r: parseInt(e.target.value)})}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-white"
                    />
                </div>
                <div className="space-y-2">
                    <label className="text-sm font-medium text-slate-300">Alpha</label>
                    <input 
                        type="number" 
                        value={config.alpha}
                        onChange={(e) => setConfig({...config, alpha: parseInt(e.target.value)})}
                        className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-white"
                    />
                </div>
             </div>

             <button 
                onClick={startTraining}
                disabled={isTraining || !file}
                className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white py-3 rounded-xl font-semibold shadow-lg shadow-purple-900/20 disabled:opacity-50 transition-all flex items-center justify-center gap-2"
             >
                {isTraining ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-current" />}
                {isTraining ? "Training in progress..." : "Start Training"}
             </button>
          </div>

          {/* Right Column: Terminal Output */}
          <div className="lg:col-span-2">
             <div className="bg-slate-950 border border-slate-800 rounded-xl h-[500px] flex flex-col overflow-hidden shadow-inner">
                <div className="bg-slate-900 px-4 py-2 border-b border-slate-800 flex items-center gap-2 justify-between">
                   <div className="flex items-center gap-2">
                     <Terminal className="w-4 h-4 text-slate-500" />
                     <span className="text-xs text-slate-400 font-mono">Output Console</span>
                   </div>
                   {/* Optional: Add clear logs button here */}
                </div>
                <div className="flex-1 p-4 font-mono text-xs md:text-sm text-green-400 overflow-y-auto space-y-1">
                   {logs.length === 0 ? (
                      <span className="text-slate-700 select-none">Waiting for input... System ready.</span>
                   ) : (
                      logs.map((log, i) => (
                        <div key={i} className={`break-words ${log.includes("ERROR") ? "text-red-400" : log.includes("STATUS") ? "text-blue-400 font-bold" : "text-green-400"}`}>
                           <span className="opacity-50 mr-2">$</span>
                           {log}
                        </div>
                      ))
                   )}
                   <div ref={logsEndRef} />
                </div>
             </div>
          </div>

        </div>
      </div>
    </div>
  );
}