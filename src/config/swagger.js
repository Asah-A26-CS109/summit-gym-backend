import swaggerJsdoc from "swagger-jsdoc";

const options = {
    definition: {
        openapi: "3.0.0",
        info: {
            title: "Summit Gym API",
            version: "1.0.0",
            description: "Dokumentasi REST API Summit Gym Backend",
        },
        servers: [
            {
                url: `http://${process.env.HOST || "localhost"}:${process.env.PORT || 3000}/api/v1`,
                description: "Local server",
            },
        ],
        components: {
            securitySchemes: {
                bearerAuth: {
                    type: "http",
                    scheme: "bearer",
                    bearerFormat: "JWT",
                },
                cronSecretAuth: {
                    type: "apiKey",
                    in: "header",
                    name: "X-Cron-Secret",
                },
                dashboardKeyAuth: {
                    type: "apiKey",
                    in: "header",
                    name: "X-Dashboard-Key",
                },
            },
        },
    },
    // Otomatis baca komentar @swagger di semua file route
    apis: ["./src/services/**/routes/*.js"],
};

const swaggerSpec = swaggerJsdoc(options);

export default swaggerSpec;