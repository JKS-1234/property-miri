const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const ROOT_DIR = __dirname;

const BLOCKED_PATHS = new Set([
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/build.py',
  '/CNAME',
  '/README.md',
]);

app.use((req, res, next) => {
  if (BLOCKED_PATHS.has(req.path)) {
    return res.status(404).send('Not Found');
  }
  next();
});

app.use(
  express.static(ROOT_DIR, {
    extensions: ['html'],
    index: 'index.html',
    dotfiles: 'ignore',
  })
);

app.use((req, res) => {
  if (req.accepts('html') && !path.extname(req.path)) {
    return res.status(404).sendFile(path.join(ROOT_DIR, 'index.html'));
  }
  res.status(404).send('Not Found');
});

app.listen(PORT, HOST, () => {
  console.log(`Server running at http://${HOST}:${PORT}`);
});
