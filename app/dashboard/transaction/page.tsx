"use client"

import { useState, useEffect } from "react"
import { manualPaymentConfirmation } from "./payment-confirmation.mjs"
import { FulfillmentControls, type FulfillmentAction } from "./fulfillment-controls"
import {
  Search,
  Eye,
  ChevronLeft,
  ChevronRight,
  X,
  Loader2,
  Barcode,
  Package,
  CircleDollarSign,
  Tag,
  MapPin,
  FileText,
  Calendar,
  Clock,
  Receipt,
  User,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"

const API_BASE_URL = `${(process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "")}/admins`

interface TransactionProduct {
  order_id?: number | string
  id: number | string
  name: string
  image1?: string | null
  sku_product?: string | null
  brand?: string | null
  category?: string | null
  qty: number | string
  price: number | string
  price_before?: number | string
  discount_percent?: number | string
  subtotal: number | string
}

interface Transaction {
  id: number
  transaction_code: string
  order_id: number | string | null
  amount_waiting?: number | string
  total_payment: number | string | null
  status: string
  payment_status: string
  checkout_managed?: boolean | number | string
  can_cancel?: boolean | number | string
  payment_due_at?: string | null
  shipping_courier?: string | null
  tracking_number?: string | null
  tracking_courier?: string | null
  shipped_at?: string | null
  delivered_at?: string | null
  refunded_at?: string | null
  note: string | null
  address_id: number | string | null
  customer_name?: string | null
  address_info?: string | null
  product?: TransactionProduct[] | null
  created_at?: string
  updated_at?: string
}

interface TransactionResponse {
  success: boolean
  message: string
  data: {
    data: Transaction[] | { data: Transaction[] }
    meta?: {
      current_page: number
      from: number
      last_page: number
      per_page: number
      to: number
      total: number
    }
    current_page?: number
    last_page?: number
    total?: number
  }
  status: number
}

const paymentStatusBadge: Record<string, string> = {
  "waiting-payment": "bg-yellow-100 text-yellow-700 border-yellow-200",
  paid: "bg-green-100 text-green-700 border-green-200",
  "paid-manual": "bg-emerald-100 text-emerald-700 border-emerald-200",
  mixed: "bg-amber-100 text-amber-800 border-amber-200",
  failed: "bg-red-100 text-red-700 border-red-200",
  refunded: "bg-purple-100 text-purple-700 border-purple-200",
  cancel: "bg-gray-100 text-gray-600 border-gray-200",
}

const formatRupiah = (value: number | string | null) =>
  value != null && value !== "" ? `Rp${Number(value).toLocaleString("id-ID")}` : "-"

const formatDate = (value?: string) =>
  value ? new Date(value).toLocaleDateString() : "N/A"

export default function TransactionPage() {
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalTransactions, setTotalTransactions] = useState(0)
  const [searchTerm, setSearchTerm] = useState("")
  const [isSearching, setIsSearching] = useState(false)
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")

  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null)
  const [detailDialogOpen, setDetailDialogOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [confirmMsg, setConfirmMsg] = useState<{ text: string; error: boolean } | null>(null)
  const confirmation = manualPaymentConfirmation(selectedTransaction)

  const fetchTransactions = async (page = 1, transactionCode = "", from = dateFrom, to = dateTo) => {
    setLoading(true)
    setError(null)

    try {
      const token = localStorage.getItem("token")
      if (!token) {
        setError("Authentication required. Please login.")
        setLoading(false)
        setIsSearching(false)
        return
      }

      let url = `${API_BASE_URL}/transaction?page=${page}`
      if (transactionCode) url += `&transaction_code=${encodeURIComponent(transactionCode)}`
      if (from) url += `&created_from=${encodeURIComponent(from)}`
      if (to) url += `&created_to=${encodeURIComponent(to)}`

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      })

      const data: TransactionResponse = await response.json()

      if (data.success) {
        // Backend returns nested (data.data.data = array, meta on data.meta)
        // or flat (data.data = array, meta on data). Handle both.
        const payload = data.data
        const collection = payload?.data
        const list = Array.isArray(payload) ? payload : Array.isArray(collection) ? collection : collection?.data

        if (list) {
          setTransactions(list)
          const meta = payload?.meta ?? payload
          setCurrentPage(meta?.current_page ?? 1)
          setTotalPages(meta?.last_page ?? 1)
          setTotalTransactions(meta?.total ?? 0)
        } else {
          setTransactions([])
        }
      } else {
        setError(data.message || "Failed to fetch transactions")
        setTransactions([])
      }
    } catch (err) {
      setError("Failed to fetch transactions. Please try again.")
      setTransactions([])
    } finally {
      setLoading(false)
      setIsSearching(false)
    }
  }

  useEffect(() => {
    fetchTransactions(currentPage, searchTerm, dateFrom, dateTo)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentPage, searchTerm, dateFrom, dateTo])

  const handleSearch = () => {
    setIsSearching(true)
    if (currentPage !== 1) setCurrentPage(1)
  }

  const clearSearch = () => {
    setSearchTerm("")
    setDateFrom("")
    setDateTo("")
    setCurrentPage(1)
  }

  const handlePageChange = (page: number) => {
    if (page < 1 || page > totalPages) return
    setCurrentPage(page)
  }

  const viewTransactionDetails = async (transaction: Transaction) => {
    setSelectedTransaction(null)
    setDetailError(null)
    setConfirmMsg(null)
    setDetailDialogOpen(true)
    setDetailLoading(true)

    try {
      const token = localStorage.getItem("token")
      if (!token) {
        setDetailError("Authentication required. Please login.")
        setDetailLoading(false)
        return
      }

      const url = `${API_BASE_URL}/transaction/${transaction.id}`

      const response = await fetch(url, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      })

      if (!response.ok) {
        const errorData = await response.json()
        setDetailError(errorData.message || `Failed to load transaction details (${response.status})`)
        setDetailLoading(false)
        return
      }

      const data = await response.json()

      const pickDetail = (): Transaction | null => {
        if (data.success && data.data && data.data.general) return data.data.general
        if (data.success && data.data) return data.data
        return null
      }
      const detail = pickDetail()
      if (detail) {
        const merged: Transaction = { ...transaction, ...detail }
        setSelectedTransaction(merged)
      } else {
        setDetailError(data.message || "Failed to load transaction details")
      }
    } catch (err) {
      setDetailError("Failed to fetch transaction details. Please try again.")
    } finally {
      setDetailLoading(false)
    }
  }

  const submitOrderAction = async (action: "confirm-payment" | FulfillmentAction, payload = {}) => {
    if (!selectedTransaction || confirming || detailLoading || detailError) return
    if (action === "confirm-payment" && !confirmation) return
    const id = selectedTransaction.id
    const token = localStorage.getItem("token")
    if (!token) {
      setConfirmMsg({ text: "Authentication required. Please login.", error: true })
      return
    }
    setConfirming(true)
    setConfirmMsg(null)
    try {
      const endpoint = action === "confirm-payment" ? action : `fulfillment/${action}`
      const response = await fetch(
        `${API_BASE_URL}/transaction/${id}/${endpoint}`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      )
      const data = await response.json()
      if (response.ok && data.success) {
        const changes: Partial<Transaction> = data.data
        delete changes.product
        setSelectedTransaction((current) => current?.id === id ? { ...current, ...changes } : current)
        setTransactions((prev) => prev.map((row) => row.id === id ? { ...row, ...changes } : row))
        setConfirmMsg({ text: data.message || "Pesanan diperbarui.", error: false })
      } else {
        setConfirmMsg({ text: data.message || "Pesanan belum dapat diperbarui.", error: true })
      }
    } catch (err) {
      setConfirmMsg({ text: "Pesanan belum dapat diperbarui. Silakan coba lagi.", error: true })
    } finally {
      setConfirming(false)
    }
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Transaction Management</h1>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{loading ? "..." : totalTransactions}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Waiting Payment</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? "..." : transactions.filter((t) => t.payment_status === "waiting-payment").length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Paid</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? "..." : transactions.filter((t) => t.payment_status === "paid" || t.payment_status === "paid-manual").length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Failed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {loading ? "..." : transactions.filter((t) => t.payment_status === "failed").length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Table */}
      <div className="space-y-4">
        <div className="bg-white p-4 rounded-lg shadow-sm border">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by transaction code..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm("")}
                  className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 min-w-[280px]">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <Input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-[150px]"
                />
                <span className="text-muted-foreground text-sm">–</span>
                <Input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-[150px]"
                />
              </div>
              <div className="flex items-center gap-2">
                {(searchTerm || dateFrom || dateTo) ? (
                  <Button variant="outline" onClick={clearSearch}>
                    <X className="mr-2 h-4 w-4" />
                    Clear
                  </Button>
                ) : null}
              </div>
            </div>
          </div>
        </div>

        {error ? (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-md">{error}</div>
        ) : (
          <>
            <div className="bg-white rounded-lg shadow-sm border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[80px]">ID</TableHead>
                    <TableHead className="min-w-[220px]">Transaction Code</TableHead>
                    <TableHead className="min-w-[160px]">Customer</TableHead>
                    <TableHead>Purchased products</TableHead>
                    <TableHead className="w-[140px]">Total Payment</TableHead>
                    <TableHead className="w-[100px]">Status</TableHead>
                    <TableHead className="w-[140px]">Payment Status</TableHead>
                    <TableHead className="w-[140px]">Created At</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                        <p className="text-sm text-muted-foreground mt-2">Loading transactions...</p>
                      </TableCell>
                    </TableRow>
                  ) : transactions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} className="text-center py-8">
                        <Receipt className="h-10 w-10 text-muted-foreground mx-auto mb-2" />
                        <p className="text-muted-foreground">
                          No transactions found
                          {(searchTerm || dateFrom || dateTo) ? " matching your filter" : ""}
                        </p>
                      </TableCell>
                    </TableRow>
                  ) : (
                    transactions.map((transaction) => (
                      <TableRow key={transaction.id}>
                        <TableCell className="font-medium">{transaction.id}</TableCell>
                        <TableCell className="font-mono text-sm">
                          <Badge variant="secondary">{transaction.transaction_code}</Badge>
                        </TableCell>
                        <TableCell className="text-sm">{transaction.customer_name || "-"}</TableCell>
                        <TableCell>
                          <ul>{transaction.product?.map(item => <li key={item.id}>{item.name} × {item.qty}</li>)}</ul>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm">{formatRupiah(transaction.total_payment)}</span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">
                            {transaction.status || "N/A"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={
                              paymentStatusBadge[transaction.payment_status] ||
                              "bg-gray-100 text-gray-600 border-gray-200"
                            }
                          >
                            {transaction.payment_status || "N/A"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {formatDate(transaction.created_at)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => viewTransactionDetails(transaction)}
                              className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                            >
                              <Eye className="h-4 w-4" />
                              <span className="sr-only">View details</span>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            {!loading && transactions.length > 0 && (
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  Showing{" "}
                  <strong>
                    {transactions.length} of {totalTransactions}
                  </strong>{" "}
                  transactions
                </p>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span className="sr-only">Previous page</span>
                  </Button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                      <Button
                        key={page}
                        variant={currentPage === page ? "default" : "outline"}
                        size="sm"
                        onClick={() => handlePageChange(page)}
                        className="w-8 h-8 p-0"
                      >
                        {page}
                      </Button>
                    ))}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                  >
                    <ChevronRight className="h-4 w-4" />
                    <span className="sr-only">Next page</span>
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Transaction Detail Dialog */}
      <Dialog open={detailDialogOpen} onOpenChange={setDetailDialogOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Transaction Details</DialogTitle>
            <DialogDescription>Detailed information about the selected transaction.</DialogDescription>
          </DialogHeader>

          {detailLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin" />
              <p className="text-sm text-muted-foreground ml-2">Loading transaction details...</p>
            </div>
          ) : detailError ? (
            <div className="flex flex-col items-center justify-center py-8 gap-4">
              <div className="text-center">
                <p className="text-red-600 font-medium">{detailError}</p>
              </div>
              <Button onClick={() => viewTransactionDetails(selectedTransaction || transactions[0])}>
                <Loader2 className="h-4 w-4 mr-2" />
                Retry
              </Button>
            </div>
          ) : selectedTransaction ? (
            <div className="space-y-4">
              <Separator />

              <div className="space-y-4">
                {/* Row 1: Transaction Code and Order ID */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                    <div className="flex items-center justify-center w-8 h-8 bg-blue-100 rounded-full">
                      <Barcode className="h-4 w-4 text-blue-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-muted-foreground">Transaction Code</p>
                      <p className="font-medium font-mono">{selectedTransaction.transaction_code || "N/A"}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                    <div className="flex items-center justify-center w-8 h-8 bg-amber-100 rounded-full">
                      <Package className="h-4 w-4 text-amber-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-muted-foreground">Purchased items</p>
                      <p className="font-medium">{selectedTransaction.product?.length ?? 0}</p>
                    </div>
                  </div>
                </div>

                {/* Row 2: Total Payment and Status */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                    <div className="flex items-center justify-center w-8 h-8 bg-cyan-100 rounded-full">
                      <CircleDollarSign className="h-4 w-4 text-cyan-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-muted-foreground">Total Payment</p>
                      <p className="font-medium">{formatRupiah(selectedTransaction.total_payment)}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                    <div className="flex items-center justify-center w-8 h-8 bg-emerald-100 rounded-full">
                      <Tag className="h-4 w-4 text-emerald-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-muted-foreground">Status</p>
                      <p className="font-medium capitalize">{selectedTransaction.status || "N/A"}</p>
                    </div>
                  </div>
                </div>

                {/* Row 3: Payment Status and Customer Name */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                    <div className="flex items-center justify-center w-8 h-8 bg-green-100 rounded-full">
                      <Receipt className="h-4 w-4 text-green-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-muted-foreground">Payment Status</p>
                      <p className="font-medium capitalize">{selectedTransaction.payment_status || "N/A"}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                    <div className="flex items-center justify-center w-8 h-8 bg-blue-100 rounded-full">
                      <User className="h-4 w-4 text-blue-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-muted-foreground">Customer</p>
                      <p className="font-medium">{selectedTransaction.customer_name || "N/A"}</p>
                    </div>
                  </div>
                </div>

                {/* Purchased Products */}
                <div className="p-3 bg-slate-50 rounded-lg space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-8 h-8 bg-teal-100 rounded-full">
                      <Package className="h-4 w-4 text-teal-600" />
                    </div>
                    <p className="text-sm font-medium text-muted-foreground">Purchased Products</p>
                  </div>
                  {selectedTransaction.product && selectedTransaction.product.length > 0 ? (
                    <div className="space-y-2">
                      {selectedTransaction.product.map((item, idx) => {
                        const discount = Number(item.discount_percent || 0)
                        return (
                          <div
                            key={`${item.id}-${idx}`}
                            className="flex gap-3 bg-white rounded-lg border p-3"
                          >
                            <div className="w-16 h-16 shrink-0 rounded-md overflow-hidden bg-slate-100 border">
                              {item.image1 ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={item.image1}
                                  alt={item.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                  <Package className="h-6 w-6 text-slate-300" />
                                </div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium truncate">{item.name}</p>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground mt-1">
                                {item.sku_product && <span>SKU: {item.sku_product}</span>}
                                {item.brand && <span>{item.brand}</span>}
                                {item.category && <span>{item.category}</span>}
                              </div>
                              <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
                                <div className="text-sm">
                                  <span className="text-muted-foreground">Qty </span>
                                  <span className="font-medium">{item.qty}</span>
                                  <span className="text-muted-foreground"> × </span>
                                  <span className="font-medium">{formatRupiah(item.price)}</span>
                                  {discount > 0 && (
                                    <span className="ml-2 text-xs text-muted-foreground line-through">
                                      {formatRupiah(item.price_before ?? null)}
                                    </span>
                                  )}
                                </div>
                                <div className="text-sm">
                                  <span className="text-muted-foreground">Subtotal </span>
                                  <span className="font-semibold">{formatRupiah(item.subtotal)}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground pl-11">No product information available</p>
                  )}
                </div>

                {/* Row 4: Shipping Address */}
                <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
                  <div className="flex items-center justify-center w-8 h-8 bg-purple-100 rounded-full mt-1">
                    <MapPin className="h-4 w-4 text-purple-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-muted-foreground">Shipping Address</p>
                    <p className="font-medium mt-1">
                      {selectedTransaction.address_info ||
                        (selectedTransaction.address_id ? `Address ID ${selectedTransaction.address_id}` : "N/A")}
                    </p>
                  </div>
                </div>

                {/* Note */}
                <div className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
                  <div className="flex items-center justify-center w-8 h-8 bg-indigo-100 rounded-full mt-1">
                    <FileText className="h-4 w-4 text-indigo-600" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-muted-foreground">Note</p>
                    <p className="font-medium mt-1">{selectedTransaction.note || "No note available"}</p>
                  </div>
                </div>

                {/* Row: Created At and Updated At */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                    <div className="flex items-center justify-center w-8 h-8 bg-orange-100 rounded-full">
                      <Calendar className="h-4 w-4 text-orange-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-muted-foreground">Created At</p>
                      <p className="font-medium">{formatDate(selectedTransaction.created_at)}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                    <div className="flex items-center justify-center w-8 h-8 bg-red-100 rounded-full">
                      <Clock className="h-4 w-4 text-red-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-muted-foreground">Updated At</p>
                      <p className="font-medium">{formatDate(selectedTransaction.updated_at)}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Failed to load transaction details</p>
            </div>
          )}

          {selectedTransaction && !detailLoading && !detailError && (
            <FulfillmentControls key={selectedTransaction.id} order={selectedTransaction} busy={confirming}
              onAction={(action, payload) => void submitOrderAction(action, payload)} />
          )}
          <DialogFooter className="flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            {confirmMsg && (
              <p
                role={confirmMsg.error ? "alert" : "status"}
                className={`text-sm ${confirmMsg.error ? "text-red-600" : "text-emerald-600"}`}
              >
                {confirmMsg.text}
              </p>
            )}
            <div className="flex gap-2 ml-auto">
              {confirmation && (
                <Button
                  onClick={() => void submitOrderAction("confirm-payment")}
                  disabled={confirming || detailLoading || !!detailError}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  {confirming ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Confirming...
                    </>
                  ) : (
                    `Confirm payment · ${formatRupiah(confirmation.amount)}`
                  )}
                </Button>
              )}
              <Button variant="outline" onClick={() => setDetailDialogOpen(false)}>
                Close
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
