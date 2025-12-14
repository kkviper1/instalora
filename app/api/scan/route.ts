import { NextRequest, NextResponse } from "next/server";
import { join } from "path";
import { spawn } from "child_process";
import { getPythonCommand } from "@/app/utils/python"; // Import the helper

export async function POST(req: NextRequest) {
  try {
    const { sessionId } = await req.json();
    if (!sessionId) return NextResponse.json({ error: "No Session ID" }, { status: 400 });

    const tempDir = join(process.cwd(), "temp_uploads", sessionId);
    const pythonScriptPath = join(process.cwd(), "pythonscripts", "convert_and_clean.py");

    const pythonCmd = getPythonCommand();

    const pythonProcess = spawn(pythonCmd, [
      pythonScriptPath,
      "--mode", "scan",
      "--input_dir", tempDir
    ]);

    let outputData = "";
    let errorData = "";

    pythonProcess.stdout.on("data", (data) => {
      outputData += data.toString();
    });

    pythonProcess.stderr.on("data", (data) => {
      errorData += data.toString();
    });

    const exitCode = await new Promise((resolve) => {
      pythonProcess.on("close", (code) => resolve(code));
    });

    if (exitCode !== 0) {
      console.error("Scan Error:", errorData);
      throw new Error("Failed to scan files.");
    }

    // Parse the JSON array from Python stdout
    const participants = JSON.parse(outputData.trim());
    
    return NextResponse.json({ participants });

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}