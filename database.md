## Table `kategori_transaksi`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id_kategori` | `int4` | Primary |
| `nama_kategori` | `varchar` |  |
| `jenis_transaksi` | `jenis_transaksi_enum` |  |

## Table `produk`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id_produk` | `int4` | Primary |
| `nama_produk` | `varchar` |  |
| `kategori_produk` | `kategori_produk_enum` |  |
| `harga_produk` | `numeric` |  |
| `stok` | `int4` |  |

## Table `pengunjung`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id_pengunjung` | `int4` | Primary |
| `nama_pengunjung` | `varchar` |  |
| `alamat_pengunjung` | `text` |  |
| `no_telp` | `varchar` |  |
| `jenis_kelamin` | `jenis_kelamin_enum` |  |

## Table `paket`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id_paket` | `int4` | Primary |
| `nama_paket` | `nama_paket` |  |
| `durasi` | `int4` |  |
| `satuan_durasi` | `satuan_durasi_enum` |  |
| `harga` | `numeric` |  |

## Table `membership`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id_membership` | `int4` | Primary |
| `id_pengunjung` | `int4` |  |
| `nomor_kartu` | `varchar` |  Unique |
| `tanggal_daftar` | `date` |  |
| `risiko_ai` | `varchar` |  Nullable |
| `risiko_updated_at` | `timestamptz` |  Nullable |

## Table `riwayat_membership`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id_riwayat` | `int4` | Primary |
| `id_membership` | `int4` |  |
| `id_paket` | `int4` |  |
| `tanggal_mulai` | `date` |  |
| `tanggal_akhir` | `date` |  |

## Table `kunjungan`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id_kunjungan` | `int4` | Primary |
| `id_pengunjung` | `int4` |  Nullable |
| `id_riwayat` | `int4` |  Nullable |
| `id_paket` | `int4` |  Nullable |
| `tanggal_kunjungan` | `date` |  |
| `status_pengunjung` | `status_pengunjung_enum` |  |
| `nomor_loker` | `varchar` |  Nullable |
| `waktu_check_in` | `time` |  |
| `waktu_check_out` | `time` |  |

## Table `transaksi`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id_transaksi` | `int4` | Primary |
| `id_kategori` | `int4` |  |
| `id_riwayat` | `int4` |  Nullable |
| `id_kunjungan` | `int4` |  Nullable |
| `kode_transaksi` | `varchar` |  Unique |
| `total_transaksi` | `numeric` |  |
| `metode_pembayaran` | `metode_pembayaran_enum` |  |
| `status_pembayaran` | `status_pembayaran_enum` |  |
| `tanggal_transaksi` | `timestamp` |  |
| `deskripsi` | `text` |  Nullable |

## Table `detail_transaksi`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id_detail_transaksi` | `int4` | Primary |
| `id_transaksi` | `int4` |  |
| `id_produk` | `int4` |  Nullable |
| `jumlah_item` | `int4` |  |
| `harga_satuan` | `numeric` |  |
| `subtotal` | `numeric` |  |

## Custom Types / Enums

### `jenis_transaksi_enum`

`Pengeluaran` | `Pemasukan`

### `kategori_produk_enum`

`Makanan` | `Minuman`

### `jenis_kelamin_enum`

`Wanita` | `Laki-Laki`

### `satuan_durasi_enum`

`Hari` | `Bulan`

### `status_pengunjung_enum`

`Membership` | `Non-Membership`

### `metode_pembayaran_enum`

`Cash` | `Transfer` | `QRIS`

### `status_pembayaran_enum`

`Belum_Bayar` | `Lunas`

### `nama_paket`

`Gym` | `Gym+Treadmill`

