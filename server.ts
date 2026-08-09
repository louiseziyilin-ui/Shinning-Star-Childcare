import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { INITIAL_EMPLOYEES } from './src/data/seedData';

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(process.cwd(), 'childcare_data.json');
const CONFIG_FILE = path.join(process.cwd(), 'childcare_config.json');

app.use(express.json({ limit: '10mb' }));

// Set no-cache headers for all API requests to ensure real-time consistency across tabs and devices
app.use('/api', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

// Helper to get config
function getStoredConfig() {
  const defaultClientId = process.env.VITE_GOOGLE_CLIENT_ID || '379414758568-dkmdkmqrr8n0i0pd940d6js66s6rehbc.apps.googleusercontent.com';
  if (fs.existsSync(CONFIG_FILE)) {
    try {
      const content = fs.readFileSync(CONFIG_FILE, 'utf-8');
      const parsed = JSON.parse(content);
      return {
        googleClientId: parsed.googleClientId || defaultClientId
      };
    } catch (err) {
      console.error('Error reading childcare_config.json:', err);
    }
  }
  return { googleClientId: defaultClientId };
}

// Helper to save config
function saveStoredConfig(config: any) {
  try {
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing childcare_config.json:', err);
  }
}

// Helper to get employees
function getStoredEmployees() {
  if (fs.existsSync(DATA_FILE)) {
    try {
      const content = fs.readFileSync(DATA_FILE, 'utf-8');
      return JSON.parse(content);
    } catch (err) {
      console.error('Error reading childcare_data.json:', err);
    }
  }
  return INITIAL_EMPLOYEES;
}

// Helper to save employees
function saveStoredEmployees(data: any) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing childcare_data.json:', err);
  }
}

// API Routes
app.get('/api/config', (req, res) => {
  res.json(getStoredConfig());
});

app.post('/api/config', (req, res) => {
  const { googleClientId } = req.body;
  if (typeof googleClientId !== 'string') {
    return res.status(400).json({ error: 'googleClientId must be a string.' });
  }
  saveStoredConfig({ googleClientId });
  res.json({ success: true, googleClientId });
});

app.get('/api/employees', (req, res) => {
  res.json(getStoredEmployees());
});

app.post('/api/employees', (req, res) => {
  const data = req.body;
  if (!Array.isArray(data)) {
    return res.status(400).json({ error: 'Data must be an array of employees.' });
  }
  saveStoredEmployees(data);
  res.json({ success: true, employees: data, count: data.length });
});

app.post('/api/employees/add', (req, res) => {
  const { employee } = req.body;
  if (!employee || !employee.id) {
    return res.status(400).json({ error: 'Employee object with valid id is required.' });
  }

  const currentList = getStoredEmployees();
  const existingIdx = currentList.findIndex((e: any) => e.id === employee.id);
  if (existingIdx >= 0) {
    currentList[existingIdx] = { ...currentList[existingIdx], ...employee };
  } else {
    currentList.push(employee);
  }

  saveStoredEmployees(currentList);
  res.json({ success: true, employees: currentList });
});

app.post('/api/employees/delete', (req, res) => {
  const { id } = req.body;
  if (!id) {
    return res.status(400).json({ error: 'Employee id is required for deletion.' });
  }

  const currentList = getStoredEmployees();
  const updatedList = currentList.filter((e: any) => e.id !== id);
  saveStoredEmployees(updatedList);
  res.json({ success: true, employees: updatedList });
});

app.post('/api/employees/update', (req, res) => {
  const { id, updates } = req.body;
  if (!id) {
    return res.status(400).json({ error: 'Employee id is required.' });
  }

  const currentList = getStoredEmployees();
  const updatedList = currentList.map((e: any) => {
    if (e.id === id) {
      return { ...e, ...updates };
    }
    return e;
  });
  saveStoredEmployees(updatedList);
  res.json({ success: true, employees: updatedList });
});

app.post('/api/employees/reset', (req, res) => {
  saveStoredEmployees(INITIAL_EMPLOYEES);
  res.json({ success: true, data: INITIAL_EMPLOYEES });
});

async function start() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] Running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
});
