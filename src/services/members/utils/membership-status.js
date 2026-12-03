const getMembershipStatus = (riwayat) => {
    if (!riwayat?.tanggal_akhir) return "Kadaluwarsa";
    
    const now = new Date();
    const today = now.toLocaleDateString("en-CA");

    // Batas "hampir habis" = 7 hari dari hari ini
    const sevenDaysLater = new Date(now);
    sevenDaysLater.setDate(now.getDate() + 7);
    const warningDate = sevenDaysLater.toLocaleDateString("en-CA");

    if (riwayat.tanggal_akhir < today) {
        return "Kadaluwarsa";
    }

    if (riwayat.tanggal_akhir <= warningDate) {
        return "Segera Berakhir";
    }

    return "Aktif";
};

export default getMembershipStatus