import { NextRequest, NextResponse } from "next/server";
import { join } from "path";
import { spawn } from "child_process";
import { writeFile, mkdir } from "fs/promises";
import { v4 as uuidv4 } from "uuid";
import { getPythonCommand } from "@/app/utils/python";

// Helper to save uploaded file
async function saveFile(file: File, dir: string) {
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);
  const path = join(dir, "train_dataset.jsonl");
  await writeFile(path, buffer);
  return path;
}

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const file = formData.get("file") as File;
  const configStr = formData.get("config") as string;
  
  if (!file || !configStr) {
    return NextResponse.json({ error: "Missing file or config" }, { status: 400 });
  }

  const config = JSON.parse(configStr);
  const sessionId = uuidv4();
  const sessionDir = join(process.cwd(), "temp_training", sessionId);
  await mkdir(sessionDir, { recursive: true });

  // 1. Save Dataset
  const datasetPath = await saveFile(file, sessionDir);

  // 2. Prepare Python Command
  const pythonScriptPath = join(process.cwd(), "pythonscripts", "train_lora.py");
  
  const pythonArgs = [
    pythonScriptPath,
    "--dataset_path", datasetPath,
    "--output_dir", sessionDir,
    "--model_name", config.baseModel,
    "--r", String(config.r),
    "--alpha", String(config.alpha),
    "--max_steps", "30" // Hardcoded for demo, make dynamic if needed
  ];

  // 3. Create a Stream
  const encoder = new TextEncoder();
  
  const stream = new ReadableStream({
    start(controller) {
      const pythonCmd = getPythonCommand(); // <--- USE IT HERE
      const pythonProcess = spawn(pythonCmd, pythonArgs);

      // Handle Standard Output (Logs)
      pythonProcess.stdout.on("data", (data) => {
        const text = data.toString();
        controller.enqueue(encoder.encode(text));
      });

      // Handle Standard Error (System warnings/errors)
      pythonProcess.stderr.on("data", (data) => {
        const text = data.toString();
        // Determine if it's a real error or just a tqdm progress bar
        controller.enqueue(encoder.encode(`STDERR:${text}`)); 
      });

      pythonProcess.on("close", (code) => {
        controller.enqueue(encoder.encode(`EXIT_CODE:${code}`));
        controller.close();
      });

      pythonProcess.on("error", (err) => {
        controller.enqueue(encoder.encode(`ERROR:${err.message}`));
        controller.close();
      });
    },
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
    },
  });
}