const express = require('express');
const router = express.Router();
const accountModel = require('../models/account');

// GET /api/accounts/platforms/list — list supported platforms
router.get('/platforms/list', (req, res) => {
  res.json(accountModel.SUPPORTED_PLATFORMS);
});

// GET /api/accounts — list all connected accounts
router.get('/', (req, res) => {
  res.json(accountModel.listAccounts());
});

// POST /api/accounts — connect a new account
router.post('/', (req, res) => {
  try {
    const account = accountModel.connectAccount(req.body);
    res.status(201).json(account);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// GET /api/accounts/:id — get a single account
router.get('/:id', (req, res) => {
  const account = accountModel.getAccount(req.params.id);
  if (!account) return res.status(404).json({ error: 'Account not found' });
  res.json(account);
});

// DELETE /api/accounts/:id — disconnect an account
router.delete('/:id', (req, res) => {
  const removed = accountModel.disconnectAccount(req.params.id);
  if (!removed) return res.status(404).json({ error: 'Account not found' });
  res.json({ message: 'Account disconnected' });
});

module.exports = router;
