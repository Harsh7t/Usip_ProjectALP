import { Router } from "express"
import { enforceOwnDepartment } from "../middlewares/record-scope.middleware.js"
import { enterData, getData, updateData, deleteData, getById } from "../controllers/research_innovation_awards.controller.js"
import { upload } from "../middlewares/multer.middleware.js"

const router = Router()

router.route("/set").post(upload.single("doc"), enforceOwnDepartment, enterData)

router.route("/get").get(getData)


router.route("/update/:id").put(upload.single("doc"), enforceOwnDepartment, updateData)

router.route("/delete/:id").delete(deleteData)

router.route("/get/:id").get(getById)

export default router