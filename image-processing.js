const sharp = require("sharp");

const imageProcessing = async (request, response, next) => {
    try {
        if (!request.file) {
            const error = new Error('No file uploaded.');
            error.status = 400;
            return next(error);
        }

        const fileSizeInMB = request.file.size / (1024 * 1024);

        let processingPipeline = sharp(request.file.buffer);

        // Conditional compression based on file size
        if (fileSizeInMB > 2) {
            // Compress larger files to webp with high quality
            processingPipeline = processingPipeline.webp({ quality: 80 });
        } else {
            // For smaller files, just convert to webp without much compression
            processingPipeline = processingPipeline.webp({ quality: 95 });
        }

        const outputBuffer = await processingPipeline.toBuffer();

        response.set('Content-Type', 'image/webp');
        response.set('Content-Length', outputBuffer.length);
        response.send(outputBuffer);

    } catch (error) {
        // Pass error to the centralized error handler
        error.message = `Error processing image: ${error.message}`;
        next(error);
    }
};

module.exports = { imageProcessing };
