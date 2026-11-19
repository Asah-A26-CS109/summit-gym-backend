import express from "express";

const app = express();

app.get("/", (req, res) => {
    res.status(200).json({msg : "hello"});
})

app.listen(3000, () => {
    console.log("Server berjalan di port 3000");
})