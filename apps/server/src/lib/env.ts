import dotenv from "dotenv";
import path from "node:path";

const cwd = process.cwd();
const isServerWorkspace =
  path.basename(cwd).toLowerCase() === "server" &&
  path.basename(path.dirname(cwd)).toLowerCase() === "apps";

export const projectRoot = isServerWorkspace
  ? path.resolve(cwd, "..", "..")
  : cwd;

dotenv.config({ path: path.join(projectRoot, ".env") });
