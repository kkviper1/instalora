import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir, rm, readFile } from "fs/promises";
import { join } from "path";
import { spawn } from "child_process";
import { v4 as uuidv4 } from "uuid";
import { existsSync } from "fs";
import { getPythonCommand } from "@/app/utils/python";

export async function POST(req: NextRequest) {
  const formData = await req.formData();
  const files = formData.getAll("files") as File[];

  if (!files || files.length === 0) {
    return NextResponse.json({ error: "No files uploaded" }, { status: 400 });
  }

  // Create a unique temporary session ID
  const sessionId = uuidv4();
  const tempDir = join(process.cwd(), "temp_uploads", sessionId);
  const outputFilePath = join(tempDir, "dataset.json");

  try {
    // 1. Save files to disk
    await mkdir(tempDir, { recursive: true });
    
    for (const file of files) {
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      // Sanitize filename to prevent security issues
      const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
      await writeFile(join(tempDir, safeName), buffer);
    }

    // 2. Define Python script path
    const pythonScriptPath = join(process.cwd(), "pythonscripts", "convert_and_clean.py");

    // 3. Run Python script using spawn
    // Note: This endpoint does not pass my_name/assistant_name; prefer /api/upload -> /api/scan -> /api/generate flow.
    const pythonCmd = getPythonCommand();
    const pythonProcess = spawn(pythonCmd, [
      pythonScriptPath,
      "--mode", "process",
      "--input_dir", tempDir,
      "--output_file", outputFilePath,
    ]);

    const exitCode = await new Promise((resolve) => {
      pythonProcess.on("close", (code) => resolve(code));
      // You can also capture stdout/stderr here for debugging
      pythonProcess.stderr.on("data", (data) => console.error(`Python Error: ${data}`));
    });

    if (exitCode !== 0) {
      throw new Error("Python script failed processing.");
    }

    // 4. Read the processed file
    if (!existsSync(outputFilePath)) {
      throw new Error("Output file was not generated.");
    }
    const fileBuffer = await readFile(outputFilePath);

    // 5. Return the file
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/jsonl",
        "Content-Disposition": 'attachment; filename="unsloth_dataset.jsonl"',
      },
    });

  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  } finally {
    // 6. Cleanup: Delete temp directory
    // In production, you might want to use a cron job for this to ensure no lingering files
    try {
      await rm(tempDir, { recursive: true, force: true });
    } catch (e) {
      console.error("Failed to cleanup temp dir", e);
    }
  }
}