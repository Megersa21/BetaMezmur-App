import { Router } from 'express';
import { registerAnonymousUserController } from '../controllers/anonymous-user.controller.js';

const router = Router();

router.post('/register', registerAnonymousUserController);

export default router;
