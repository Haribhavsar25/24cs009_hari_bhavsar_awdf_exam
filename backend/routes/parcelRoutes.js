const express = require('express');
const {
  createParcel,
  getMyParcels,
  getAllParcels,
  cancelParcel,
  updateParcelStatus,
} = require('../controllers/parcelController');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');

const router = express.Router();

router.use(authGuard);

router.post('/', validateParcel, createParcel);
router.get('/my', getMyParcels);
router.get('/', authorize('agent'), getAllParcels);
router.patch('/:id/cancel', cancelParcel);
router.patch('/:id/status', authorize('agent'), updateParcelStatus);

module.exports = router;
