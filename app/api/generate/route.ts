import { NextRequest, NextResponse } from "next/server";
import { readFile, rm } from "fs/promises";
import { join } from "path";
import { spawn } from "child_process";
import { existsSync } from "fs";
import { getPythonCommand } from "@/app/utils/python"; // Import helper

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { sessionId, myName, assistantName, timeThreshold, minTurns } = body;

    if (!sessionId || typeof sessionId !== "string") return NextResponse.json({ error: "No Session ID" }, { status: 400 });
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(sessionId.trim())) return NextResponse.json({ error: "Invalid Session ID" }, { status: 400 });
    if (!myName?.trim()) return NextResponse.json({ error: "My Name (User Role) is required" }, { status: 400 });
    if (!assistantName?.trim()) return NextResponse.json({ error: "Assistant Name (Model Role) is required" }, { status: 400 });

    const tempDir = join(process.cwd(), "temp_uploads", sessionId);
    const outputFilePath = join(tempDir, "dataset.json");
    const pythonScriptPath = join(process.cwd(), "pythonscripts", "convert_and_clean.py"); // Ensure folder name matches yours

    // Spawn Python with dynamic arguments
     const pythonArgs = [
      pythonScriptPath,
      "--mode", "process", // <--- ADD THIS
      "--input_dir", tempDir,
      "--output_file", outputFilePath,
      "--my_name", myName,
      "--assistant_name", assistantName,
      "--time_threshold", String(timeThreshold),
      "--min_turns", String(minTurns)
    ];

    const pythonCmd = getPythonCommand(); // <--- USE IT HERE

    const pythonProcess = spawn(pythonCmd, pythonArgs);

    const exitCode = await new Promise((resolve) => {
      pythonProcess.stderr.on("data", (data) => console.error(`Python Stderr: ${data}`));
      pythonProcess.on("close", (code) => resolve(code));
    });

    if (exitCode !== 0) {
      throw new Error("Python script failed. Check server logs.");
    }

    if (!existsSync(outputFilePath)) {
      throw new Error("Output file was not generated.");
    }

    const fileBuffer = await readFile(outputFilePath);

    // Clean up immediately after reading
    await rm(tempDir, { recursive: true, force: true });

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": 'attachment; filename="instagram_finetune.json"',
      },
    });

  } catch (error: any) {
    console.error("Generate Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}