"use client";

import { useState } from "react";
import { Upload, FileJson, Loader2, Settings, CheckCircle, AlertCircle, Download } from "lucide-react";

export default function DatasetBuilder() {
  const [step, setStep] = useState<"upload" | "config" | "processing" | "done">("upload");
  const [files, setFiles] = useState<File[]>([]);
  const [sessionId, setSessionId] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState("");
  const [detectedNames, setDetectedNames] = useState<string[]>([]);

  const [config, setConfig] = useState({
    myName: "",
    assistantName: "",
    timeThreshold: 6,
    minTurns: 2
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) setFiles(Array.from(e.target.files));
  };

  const uploadAndScan = async () => {
    if (files.length === 0) return;
    setStep("processing");
    setErrorMsg("");

    const formData = new FormData();
    files.forEach((f) => formData.append("files", f));

    try {
      // 1. Upload
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      if (!res.ok) throw new Error("Upload failed");
      const data = await res.json();
      setSessionId(data.sessionId);

      // 2. Scan
      const scanRes = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: data.sessionId }),
      });
      
      if (!scanRes.ok) throw new Error("Scanning failed");
      const scanData = await scanRes.json();
      
      const names = scanData.participants || [];
      setDetectedNames(names);
      
      if (names.length >= 2) {
        setConfig(prev => ({ ...prev, myName: names[0], assistantName: names[1] }));
      } else if (names.length === 1) {
         setConfig(prev => ({ ...prev, myName: names[0] }));
      }

      setStep("config");
    } catch (err: any) {
      setErrorMsg(err.message);
      setStep("upload");
    }
  };

  const generateDataset = async () => {
    setStep("processing");
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, ...config }),
      });

      if (!res.ok) throw new Error((await res.json()).error || "Generation failed");

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "instagram_finetune_dataset.json";
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      
      setStep("done");
    } catch (err: any) {
      setErrorMsg(err.message);
      setStep("config");
    }
  };

  const reset = () => {
    setStep("upload");
    setFiles([]);
    setSessionId("");
    setErrorMsg("");
    setDetectedNames([]);
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-2xl">
        
        {/* Progress Header */}
        <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-800">
          <div>
            <h2 className="text-xl font-semibold text-white">Dataset Preparation</h2>
            <p className="text-slate-400 text-sm">Convert raw JSON exports into Unsloth/ShareGPT format</p>
          </div>
          <div className="flex gap-2 text-xs font-mono uppercase tracking-wider">
            <span className={`px-2 py-1 rounded ${step === 'upload' ? 'bg-blue-500/20 text-blue-400' : 'text-slate-600'}`}>Upload</span>
            <span className="text-slate-700">/</span>
            <span className={`px-2 py-1 rounded ${step === 'config' ? 'bg-blue-500/20 text-blue-400' : 'text-slate-600'}`}>Config</span>
            <span className="text-slate-700">/</span>
            <span className={`px-2 py-1 rounded ${step === 'done' ? 'bg-green-500/20 text-green-400' : 'text-slate-600'}`}>Export</span>
          </div>
        </div>

        {errorMsg && (
          <div className="bg-red-900/20 border border-red-900/50 text-red-400 p-4 rounded-lg mb-6 flex items-center gap-3">
            <AlertCircle className="w-5 h-5" />
            <span className="text-sm">{errorMsg}</span>
          </div>
        )}

        {/* STEP 1: UPLOAD */}
        {step === "upload" && (
          <div className="space-y-6">
            <div className="border-2 border-dashed border-slate-700 hover:border-blue-500/50 hover:bg-slate-800/50 transition-all rounded-xl p-12 text-center group">
              <input type="file" multiple accept=".json" onChange={handleFileChange} className="hidden" id="file-upload" />
              <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center">
                <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <Upload className="w-8 h-8 text-blue-400" />
                </div>
                <span className="font-medium text-slate-200 text-lg">Drop your JSON files here</span>
                <span className="text-sm text-slate-500 mt-2">
                  {files.length ? <span className="text-blue-400 font-bold">{files.length} files selected</span> : "Supports Instagram/Messenger exports"}
                </span>
              </label>
            </div>
            <button 
              onClick={uploadAndScan} 
              disabled={files.length === 0}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white py-4 rounded-xl font-semibold shadow-lg shadow-blue-900/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              Analyze Files
            </button>
          </div>
        )}

        {/* STEP 2: CONFIG */}
        {step === "config" && (
          <div className="space-y-6">
            <div className="bg-blue-900/20 border border-blue-800/50 p-4 rounded-lg flex items-center gap-3 text-blue-300">
              <FileJson className="w-5 h-5" />
              <span className="text-sm">Files scanned successfully. Confirm the roles below.</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300">My Name (User Role)</label>
                <input 
                  list="names-list"
                  type="text" 
                  value={config.myName}
                  onChange={(e) => setConfig({...config, myName: e.target.value})}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                  placeholder="e.g. Karan Khanna"
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300">Assistant Name (Model Role)</label>
                <input 
                  list="names-list"
                  type="text" 
                  value={config.assistantName}
                  onChange={(e) => setConfig({...config, assistantName: e.target.value})}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                  placeholder="e.g. ABC"
                />
              </div>

              <datalist id="names-list">
                {detectedNames.map((name, i) => <option key={i} value={name} />)}
              </datalist>

              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300">Conversation Timeout (Hours)</label>
                <input 
                  type="number" 
                  value={config.timeThreshold}
                  onChange={(e) => setConfig({...config, timeThreshold: parseFloat(e.target.value)})}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300">Minimum Turns</label>
                <input 
                  type="number" 
                  value={config.minTurns}
                  onChange={(e) => setConfig({...config, minTurns: parseInt(e.target.value)})}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
              </div>
            </div>

            <button 
              onClick={generateDataset} 
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-4 rounded-xl font-semibold shadow-lg shadow-blue-900/20 hover:scale-[1.01] transition-all flex items-center justify-center gap-2"
            >
              <Settings className="w-5 h-5" /> Generate & Download JSONL
            </button>
          </div>
        )}

        {/* LOADING */}
        {step === "processing" && (
           <div className="py-20 text-center">
             <div className="relative inline-block">
               <div className="absolute inset-0 bg-blue-500 blur-xl opacity-20 animate-pulse"></div>
               <Loader2 className="w-16 h-16 animate-spin text-blue-500 relative z-10" />
             </div>
             <h3 className="text-xl font-medium text-white mt-6">Processing...</h3>
             <p className="text-slate-400 mt-2">Parsing JSON structures and formatting data</p>
           </div>
        )}

        {/* DONE */}
        {step === "done" && (
          <div className="py-12 text-center space-y-6">
            <div className="w-20 h-20 bg-green-500/10 text-green-500 rounded-full flex items-center justify-center mx-auto border border-green-500/20 shadow-[0_0_30px_-5px_rgba(34,197,94,0.3)]">
              <CheckCircle className="w-10 h-10" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">Dataset Ready!</h2>
              <p className="text-slate-400 mt-2">Your file has been downloaded automatically.</p>
            </div>
            <button 
              onClick={reset}
              className="px-8 py-3 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors border border-slate-700"
            >
              Process More Files
            </button>
          </div>
        )}
      </div>
    </div>
  );
}