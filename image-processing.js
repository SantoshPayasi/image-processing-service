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
            // More aggressive compression for larger files
            processingPipeline = processingPipeline.webp({ quality: 20 });
        } else {
            // Higher quality for smaller files
            processingPipeline = processingPipeline.webp({ quality: 90 });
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
