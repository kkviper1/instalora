import { join, isAbsolute } from "path";
import { existsSync } from "fs";

export function getPythonCommand(): string {
  // 1. Check environment variable first
  let envPath = process.env.PYTHON_PATH;

  if (envPath) {
    // If it's a relative path (starts with ./), make it absolute based on project root
    if (!isAbsolute(envPath)) {
      envPath = join(process.cwd(), envPath);
    }
    
    if (existsSync(envPath)) {
      return envPath;
    } else {
      console.warn(`Warning: PYTHON_PATH is set to ${envPath} but file does not exist. Falling back to global python.`);
    }
  }

  // 2. Check for standard 'venv' folder in project root (Auto-detection)
  const localVenvWindows = join(process.cwd(), "venv", "Scripts", "python.exe");
  const localVenvUnix = join(process.cwd(), "venv", "bin", "python");

  if (process.platform === "win32" && existsSync(localVenvWindows)) {
    return localVenvWindows;
  }
  
  if (process.platform !== "win32" && existsSync(localVenvUnix)) {
    return localVenvUnix;
  }

  // 3. Fallback to system global path
  return process.platform === "win32" ? "python" : "python3";
}