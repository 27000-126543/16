import { Router } from 'express';
import authRouter from './auth';
import coursesRouter from './courses';
import statusRouter from './status';
import gradesRouter from './grades';
import scholarshipsRouter from './scholarships';
import dormitoryRouter from './dormitory';
import attendanceRouter from './attendance';
import dashboardRouter from './dashboard';
import usersRouter from './users';

const router = Router();

router.use('/auth', authRouter);
router.use('/courses', coursesRouter);
router.use('/status', statusRouter);
router.use('/grades', gradesRouter);
router.use('/scholarships', scholarshipsRouter);
router.use('/dormitory', dormitoryRouter);
router.use('/attendance', attendanceRouter);
router.use('/dashboard', dashboardRouter);
router.use('/users', usersRouter);

export default router;
