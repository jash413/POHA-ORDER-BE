import fs from 'fs';
import path from 'path';

/**
 * Ensures that the logs directory exists in the project root.
 * Creates the directory if it doesn't exist.
 * This prevents errors when the application tries to write logs.
 */
export const ensureLogDirectory = () => {
  const logDir = path.join(process.cwd(), 'logs');
  if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true });
  }
};
