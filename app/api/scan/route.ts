import { NextRequest, NextResponse } from "next/server";
import { join } from "path";
import { spawn } from "child_process";
import { getPythonCommand } from "@/app/utils/python"; // Import the helper

export async function POST(req: NextRequest) {
  try {
    const { sessionId } = await req.json();
    if (!sessionId || typeof sessionId !== "string") return NextResponse.json({ error: "No Session ID" }, { status: 400 });
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(sessionId.trim())) return NextResponse.json({ error: "Invalid Session ID" }, { status: 400 });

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

    // Parse the JSON array from Python stdout (script prints only the array; allow trailing newline/warnings)
    const trimmed = outputData.trim();
    let participants: string[];
    try {
      const parsed = JSON.parse(trimmed);
      participants = Array.isArray(parsed) ? parsed : [];
    } catch {
      const lastLine = trimmed.split("\n").filter(Boolean).pop() ?? trimmed;
      try {
        const parsed = JSON.parse(lastLine);
        participants = Array.isArray(parsed) ? parsed : [];
      } catch {
        console.error("Scan stdout (parse failed):", trimmed);
        throw new Error("Scan did not return valid JSON.");
      }
    }
    return NextResponse.json({ participants });

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}