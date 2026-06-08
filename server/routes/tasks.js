import express from 'express';
import { body, param, validationResult } from 'express-validator';
import Task from '../models/task.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
router.use(authenticateToken);

const taskValidators = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').optional().isString(),
  body('status').optional().isIn(['pending', 'done']).withMessage('Status must be pending or done'),
];

router.get('/', async (req, res, next) => {
  try {
    const filter = req.user.role === 'ADMIN' ? {} : { owner: req.user._id };
    const tasks = await Task.find(filter).populate('owner', 'name email role');
    return res.status(200).json({ tasks });
  } catch (error) {
    next(error);
  }
});

router.post('/', taskValidators, async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: errors.array()[0].msg });
  }

  try {
    const { title, description, status } = req.body;
    const task = await Task.create({ title, description, status, owner: req.user._id });
    return res.status(201).json({ task });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', param('id').isMongoId().withMessage('Invalid task id'), async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: errors.array()[0].msg });
  }
  try {
    const task = await Task.findById(req.params.id).populate('owner', 'name email role');
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    if (req.user.role !== 'ADMIN' && task.owner._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    return res.status(200).json({ task });
  } catch (error) {
    next(error);
  }
});

router.put('/:id', [param('id').isMongoId().withMessage('Invalid task id'), ...taskValidators], async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: errors.array()[0].msg });
  }

  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    if (req.user.role !== 'ADMIN' && task.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    task.title = req.body.title;
    task.description = req.body.description || task.description;
    if (req.body.status) {
      task.status = req.body.status;
    }
    await task.save();
    return res.status(200).json({ task });
  } catch (error) {
    next(error);
  }
});

router.delete('/:id', param('id').isMongoId().withMessage('Invalid task id'), async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ error: errors.array()[0].msg });
  }

  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    if (req.user.role !== 'ADMIN' && task.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Not authorized' });
    }
    await task.deleteOne();
    return res.status(200).json({ message: 'Task deleted successfully' });
  } catch (error) {
    next(error);
  }
});

export default router;
