const express = require("express");
const { imageProcessing } = require("./image-processing");
const multer = require("multer");

const cors = require("cors");
const app = express();
app.use(cors());

const port = process.env.PORT || 3002;

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
    const allowedMimeTypes = ["image/jpeg", "image/png", "image/heic", "image/heif"];
    if (allowedMimeTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error("Invalid file type. Only JPEG, PNG, and HEIC files are allowed."), false);
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 1024 * 1024 * 50 // 50MB file size limit
    }
});

app.post("/image-processing", upload.single("image"), imageProcessing);

// Centralized error handler
app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        // A Multer error occurred when uploading.
        return res.status(400).send(`File upload error: ${err.message}`);
    } else if (err) {
        // An unknown error occurred.
        return res.status(400).send(err.message);
    }
    // Pass to next middleware if no error
    next();
});


app.listen(port, () => {
    console.log(`Server is running on port ${port}`);
})
