const express = require('express');
const router = express.Router();
const {
  getServices,
  getMyServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
} = require('../controllers/serviceController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const upload = require('../middleware/uploadMiddleware');

router.get('/', getServices);
router.get('/my-services', protect, authorizeRoles('provider'), getMyServices);
router.get('/:id', getServiceById);

router.post('/', protect, authorizeRoles('provider'), upload.array('images', 5), createService);
router.put('/:id', protect, authorizeRoles('provider', 'admin'), updateService);
router.delete('/:id', protect, authorizeRoles('provider', 'admin'), deleteService);

module.exports = router;
