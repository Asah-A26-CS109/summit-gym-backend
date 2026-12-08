const generateTransactionCode = (latestTransactionCode) => {
    const lastTrxNumber = latestTransactionCode
        ? Number(latestTransactionCode.split("-")[1])
        : 0;
    return `TRX-${String(lastTrxNumber + 1).padStart(4, "0")}`;
}

export default generateTransactionCode;