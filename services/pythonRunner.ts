let pyodidePromise: Promise<any> | null = null;

async function getPyodideInstance() {
  if (!pyodidePromise) {
    // @ts-ignore loaded from script tag in index.html
    pyodidePromise = (window as any).loadPyodide({
      indexURL: "https://cdn.jsdelivr.net/pyodide/v0.26.0/full/"
    });
  }
  return pyodidePromise;
}

export interface PythonRunResult {
  stdout: string;
  stderr: string;
}

export async function runPython(code: string): Promise<PythonRunResult> {
  const pyodide = await getPyodideInstance();

  const wrapper = `
import sys, io, traceback
_stdout = io.StringIO()
_stderr = io.StringIO()
_old_out, _old_err = sys.stdout, sys.stderr
sys.stdout, sys.stderr = _stdout, _stderr

try:
${code
  .split("\n")
  .map((line) => "    " + line)
  .join("\n")}
finally:
    sys.stdout, sys.stderr = _old_out, _old_err

_stdout_value = _stdout.getvalue()
_stderr_value = _stderr.getvalue()
`;

  await pyodide.runPythonAsync(wrapper);
  const stdout = pyodide.globals.get("_stdout_value") as string;
  const stderr = pyodide.globals.get("_stderr_value") as string;

  return {
    stdout: stdout || "",
    stderr: stderr || ""
  };
}
