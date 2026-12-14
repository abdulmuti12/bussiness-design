# Catatan Perbaikan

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

