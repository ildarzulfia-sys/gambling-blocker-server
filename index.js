const express = require('express');
const crypto = require('crypto');
const app = express();
app.use(express.json());

const users = {};

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

app.get('/', (req, res) => {
  res.send('Gambling Blocker Server is running');
});

app.post('/api/register', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email and password required' });
  if (users[email]) return res.status(400).json({ error: 'user already exists' });

  users[email] = {
    passwordHash: hashPassword(password),
    unlockAt: null,
  };
  res.json({ success: true });
});

app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  const user = users[email];
  if (!user || user.passwordHash !== hashPassword(password)) {
    return res.status(401).json({ error: 'invalid email or password' });
  }
  res.json({ success: true });
});

app.post('/api/block/status', (req, res) => {
  const { email, password } = req.body;
  const user = users[email];
  if (!user || user.passwordHash !== hashPassword(password)) {
    return res.status(401).json({ error: 'invalid email or password' });
  }

  if (!user.unlockAt) {
    return res.json({ active: false, canDisable: true, unlockAt: null });
  }

  const now = Date.now();
  res.json({
    active: true,
    canDisable: now >= user.unlockAt,
    unlockAt: user.unlockAt,
  });
});

app.post('/api/block/enable', (req, res) => {
  const { email, password, days } = req.body;
  const user = users[email];
  if (!user || user.passwordHash !== hashPassword(password)) {
    return res.status(401).json({ error: 'invalid email or password' });
  }
  if (!days || days <= 0) return res.status(400).json({ error: 'days required' });

  if (user.unlockAt && Date.now() < user.unlockAt) {
    return res.status(400).json({ error: 'block already active' });
  }

  user.unlockAt = Date.now() + days * 24 * 60 * 60 * 1000;
  res.json({ success: true, unlockAt: user.unlockAt });
});

app.post('/api/block/disable', (req, res) => {
  const { email, password } = req.body;
  const user = users[email];
  if (!user || user.passwordHash !== hashPassword(password)) {
    return res.status(401).json({ error: 'invalid email or password' });
  }

  if (user.unlockAt && Date.now() < user.unlockAt) {
    return res.status(403).json({ error: 'cooldown not finished', unlockAt: user.unlockAt });
  }

  user.unlockAt = null;
  res.json({ success: true });
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log('Server running on port ' + PORT));
