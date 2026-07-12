const express = require('express');
const app = express();
app.use(express.json());

const users = {};
const COOLDOWN_HOURS = 48;

app.get('/', (req, res) => {
  res.send('Gambling Blocker Server is running');
});

app.post('/api/block/status', (req, res) => {
  const { deviceId } = req.body;
  if (!deviceId) return res.status(400).json({ error: 'deviceId required' });

  const user = users[deviceId];
  if (!user || !user.unlockAt) {
    return res.json({ locked: true, canDisable: false, unlockAt: null });
  }

  const now = Date.now();
  if (now >= user.unlockAt) {
    return res.json({ locked: true, canDisable: true, unlockAt: user.unlockAt });
  }

  return res.json({ locked: true, canDisable: false, unlockAt: user.unlockAt });
});

app.post('/api/block/request-disable', (req, res) => {
  const { deviceId } = req.body;
  if (!deviceId) return res.status(400).json({ error: 'deviceId required' });

  if (!users[deviceId]) users[deviceId] = {};

  if (!users[deviceId].unlockAt) {
    users[deviceId].unlockAt = Date.now() + COOLDOWN_HOURS * 60 * 60 * 1000;
  }

  res.json({ unlockAt: users[deviceId].unlockAt });
});

app.post('/api/block/confirm-disable', (req, res) => {
  const { deviceId } = req.body;
  if (!deviceId) return res.status(400).json({ error: 'deviceId required' });

  const user = users[deviceId];
  if (user && user.unlockAt && Date.now() >= user.unlockAt) {
    delete users[deviceId];
    return res.json({ success: true });
  }

  res.status(403).json({ success: false, error: 'Cooldown not finished' });
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log('Server running on port ' + PORT));
