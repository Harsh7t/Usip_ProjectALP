import { Router } from "express"
import { enterData, getData, updateData, deleteData, getById, getDepartmentList } from "../controllers/departments.controller.js"
import { authenticate, requireRoles } from '../middlewares/auth.middleware.js';
import { ROLES } from '../config/roles.js';

const router = Router()
const adminOnly = requireRoles(ROLES.IQAC_HEAD)

// Every department route needs a session; writes are IQAC Head only.
router.use(authenticate)

router.route("/set").post(adminOnly, enterData)

router.route("/get").get(getData)

router.route("/list").get(getDepartmentList)

router.route("/update/:id").put(adminOnly, updateData)

router.route("/delete/:id").delete(adminOnly, deleteData)

router.route("/get/:id").get(getById)

export default router
