import { Router } from "express"
import { enforceOwnDepartment } from "../middlewares/record-scope.middleware.js"
import { enterData, getData, updateData, deleteData, getById, getByDepartment } from "../controllers/courses.controller.js"

const router = Router()

router.route("/set").post(enforceOwnDepartment, enterData)
router.route("/get").get(getData)
router.route("/update/:id").put(enforceOwnDepartment, updateData)
router.route("/delete/:id").delete(deleteData)
router.route("/get/:id").get(getById)
router.route("/department/:department_id").get(getByDepartment)

export default router