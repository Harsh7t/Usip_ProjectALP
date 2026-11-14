import multer from "multer"
import crypto from "node:crypto"
import fs from "node:fs"
import path from "node:path"

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const dest = path.join(process.cwd(), 'storage', 'temp', 'uploads')
    try {
      if (!fs.existsSync(dest)) {
        fs.mkdirSync(dest, { recursive: true })
      }
    } catch (e) {
      console.error('Failed to create temp directory:', e)
      // fallback to current relative path if mkdir fails
    }
    cb(null, dest)
  },
  filename: function (req, file, cb) {
    cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`)
  }
})

export const upload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
    files: 10
  },
  fileFilter: function (req, file, cb) {
    const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|xls|xlsx|ppt|pptx/
    const extname = /^\.(jpeg|jpg|png|gif|pdf|doc|docx|xls|xlsx|ppt|pptx)$/.test(path.extname(file.originalname).toLowerCase())
    const mimetype = allowedTypes.test(file.mimetype)

    if (mimetype && extname) {
      return cb(null, true)
    } else {
      cb(new Error('Invalid file type. Only images, PDFs, and documents are allowed.'))
    }
  }
})