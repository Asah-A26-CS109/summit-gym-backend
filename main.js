import express from "express";
import swaggerUi from 'swagger-ui-express';
import swaggerJsdoc from 'swagger-jsdoc';

const app = express();

const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Summit Gym API',
      version: '1.0.0',
    },
  },
  // Sesuaikan path ini dengan lokasi file route Anda
  apis: ['./main.js'], 
};

const swaggerDocs = swaggerJsdoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));

/**
 * @swagger
 * /:
 *   get:
 *     summary: Cek status server
 *     responses:
 *       200:
 *         description: Berhasil
 */
app.get("/", (req, res) => {
    res.status(200).json({msg : "hello"});
})

app.listen(3000, () => {
    console.log("Server berjalan di port 3000");
    console.log("Swagger UI tersedia di http://localhost:3000/api-docs");
})