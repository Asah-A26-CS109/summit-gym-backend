const response = (res, statusCode, message, data) => {
    return res
        .status(statusCode)
        .json({
            success: statusCode < 400 ? "true" : "false",
            message,
            data,
        })
        .end();
};

export default response;