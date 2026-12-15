# Catatan Perbaikan

### Fix #2 — Admin mencatat pengiriman dan refund dari transaksi

| Item | Detail |
|---|---|
| Tanggal | 2026-12-14 |
| File | `app/dashboard/transaction/page.tsx`, `fulfillment-controls.tsx`, `payment-confirmation.mjs` |
| Masalah | Dashboard transaksi hanya bisa mengonfirmasi pembayaran. |
| Akar | Detail belum menerima tenggat, data resi, atau kontrol status setelah checkout. |
| Fix | Tampilkan tenggat, kontrol pembatalan, form resi, konfirmasi penerimaan, dan pencatatan refund setelah dana dikembalikan. |
| Verifikasi | Empat unit test admin lulus. Chrome pada fixture menyelesaikan konfirmasi, pengisian resi, penerimaan barang, dan pencatatan refund. |
| Pelajaran | Ambil status terbaru dari respons API agar tindakan yang sudah dilakukan hilang dari detail transaksi. |
| Log Keyword | `tracking_number`, `fulfillment-controls`, `Catat refund manual` |
| Deploy | Dashboard lokal pada port 3001. |

### Fix #1 — Admin mengonfirmasi pembayaran satu kali untuk seluruh checkout

| Item | Detail |
|---|---|
| Tanggal | 2026-12-10 |
| File | `app/dashboard/transaction/page.tsx` |
| Masalah | Daftar transaksi memakai ID satu order dan admin mendapat beberapa tombol konfirmasi untuk satu checkout. |
| Akar | Satu baris dari API sebelumnya mewakili pembayaran satu produk. |
| Fix | Tampilkan semua produk dalam satu baris dan dialog transaksi. Gunakan sisa pembayaran pada tombol konfirmasi dan perbarui status transaksi setelah berhasil. |
| Verifikasi | Chrome menampilkan 3 produk dan Rp400.000 pada satu baris, satu tombol konfirmasi, dan satu pesan sukses. Bukti customer kemudian menampilkan kode yang sama dengan status lunas. |
| Pelajaran | Gunakan ID transaksi sebagai target konfirmasi dan ambil rincian item dari API. |
| Log Keyword | `transaction_code`, `amount_waiting`, `confirm-payment` |
| Deploy | Diverifikasi di dashboard lokal port 3001 dengan database uji. |

