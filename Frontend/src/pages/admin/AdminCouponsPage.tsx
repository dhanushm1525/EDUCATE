import { useState } from "react";

import { Ticket, Plus, RefreshCw, ListFilter } from "lucide-react";

import { Button } from "../../components/common/ui/Button";
import CouponRedemptionModal from "../../components/admin/coupons/CouponRedemptionModal";
import { LoadingState } from "../../components/common/ui/LoadingState";
import { ErrorState } from "../../components/common/ui/ErrorState";

import CouponFilters from "../../components/admin/coupons/CouponFilters";
import CouponTable from "../../components/admin/coupons/CouponTable";
import CouponPagination from "../../components/admin/coupons/CouponPagination";
import CouponFormModal from "../../components/admin/coupons/form/CouponFormModal";
import CouponStatusModal from "../../components/admin/coupons/CouponStatusModal";

import { useAdminCoupons } from "../../hooks/useAdminCoupons";

import type { CouponRecord } from "../../types/coupon";

// ============================================
// MODAL STATE
// ============================================

type CouponModalState =
  | { type: "closed" }
  | { type: "create" }
  | { type: "edit"; coupon: CouponRecord }
  | { type: "status"; coupon: CouponRecord }
  | { type: "redemptions"; coupon: CouponRecord };

// ============================================
// ADMIN COUPONS PAGE
// ============================================

export default function AdminCouponsPage() {
  const {
    coupons,
    pagination,

    isLoading,
    errorMessage,

    search,
    setSearch,

    activeFilter,
    changeActiveFilter,

    discountFilter,
    changeDiscountFilter,

    resetFilters,

    isSaving,
    updatingStatusId,
    isProcessing,

    refresh,
    changePage,

    createCoupon,
    updateCoupon,
    updateCouponStatus,
  } = useAdminCoupons();

  const [modal, setModal] = useState<CouponModalState>({
    type: "closed",
  });

  // ============================================
  // DERIVED STATE
  // ============================================

  const hasFilters = search.trim().length > 0 || activeFilter !== "all" || discountFilter !== "all";

  const isFormOpen = modal.type === "create" || modal.type === "edit";

  const editingCoupon = modal.type === "edit" ? modal.coupon : undefined;

  // ============================================
  // MODAL HANDLERS
  // ============================================

  const closeModal = (): void => {
    setModal({
      type: "closed",
    });
  };

  const openCreateModal = (): void => {
    if (isProcessing) {
      return;
    }

    setModal({
      type: "create",
    });
  };

  const openEditModal = (coupon: CouponRecord): void => {
    if (isProcessing) {
      return;
    }

    setModal({
      type: "edit",
      coupon,
    });
  };

  const openStatusModal = (coupon: CouponRecord): void => {
    if (isProcessing) {
      return;
    }

    setModal({
      type: "status",
      coupon,
    });
  };

  const openRedemptionsModal = (coupon: CouponRecord): void => {
    if (isProcessing) {
      return;
    }

    setModal({
      type: "redemptions",
      coupon,
    });
  };

  // ============================================
  // STATUS CONFIRMATION
  // ============================================

  const handleConfirmStatus = async (): Promise<void> => {
    if (modal.type !== "status" || isProcessing) {
      return;
    }

    const coupon = modal.coupon;

    const updated = await updateCouponStatus(coupon.couponId, !coupon.isActive);

    if (updated) {
      closeModal();
    }
  };

  // ============================================
  // RENDER
  // ============================================

  return (
    <>
      <div className="space-y-6 text-white">
        {/* ============================================
            PAGE HEADER
        ============================================ */}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <Ticket size={28} className="text-indigo-400" />

              <h1 className="text-2xl font-semibold">Coupon Management</h1>
            </div>

            <p className="mt-2 text-sm text-slate-400">
              Create and manage promotional discounts across EDUCATE.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              loading={isLoading}
              disabled={isProcessing}
              onClick={refresh}
            >
              <RefreshCw size={16} />
              Refresh
            </Button>

            <Button
              type="button"
              variant="primary"
              disabled={isProcessing}
              onClick={openCreateModal}
            >
              <Plus size={18} />
              Create Coupon
            </Button>
          </div>
        </div>

        {/* ============================================
            STATISTICS
        ============================================ */}

        {!isLoading && !errorMessage && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">
                  {hasFilters ? "Matching coupons" : "Total coupons"}
                </p>

                <Ticket size={20} className="text-indigo-400" />
              </div>

              <p className="mt-2 text-3xl font-semibold">{pagination.total}</p>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">Coupons on this page</p>

                <ListFilter size={20} className="text-amber-400" />
              </div>

              <p className="mt-2 text-3xl font-semibold">{coupons.length}</p>
            </div>
          </div>
        )}

        {/* ============================================
            SEARCH AND FILTERS
        ============================================ */}

        <CouponFilters
          search={search}
          activeFilter={activeFilter}
          discountFilter={discountFilter}
          disabled={isProcessing}
          onSearchChange={setSearch}
          onActiveFilterChange={changeActiveFilter}
          onDiscountFilterChange={changeDiscountFilter}
          onReset={resetFilters}
        />

        {/* ============================================
            LOADING / ERROR / TABLE
        ============================================ */}

        {isLoading ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-8">
            <LoadingState message="Loading coupons..." />
          </div>
        ) : errorMessage ? (
          <ErrorState message={errorMessage} onRetry={isProcessing ? undefined : refresh} />
        ) : (
          <>
            <CouponTable
              coupons={coupons}
              isProcessing={isProcessing}
              updatingStatusId={updatingStatusId}
              onEdit={openEditModal}
              onToggleStatus={openStatusModal}
              onViewRedemptions={openRedemptionsModal}
            />

            <CouponPagination
              pagination={pagination}
              disabled={isLoading || isProcessing}
              onPageChange={changePage}
            />
          </>
        )}
      </div>

      {/* ============================================
          CREATE / EDIT COUPON MODAL
      ============================================ */}

      <CouponFormModal
        open={isFormOpen}
        coupon={editingCoupon}
        isSaving={isSaving}
        onClose={closeModal}
        onCreate={createCoupon}
        onUpdate={updateCoupon}
      />

      {/* ============================================
          STATUS CONFIRMATION MODAL
      ============================================ */}

      {modal.type === "status" && (
        <CouponStatusModal
          coupon={modal.coupon}
          processing={isProcessing}
          onClose={closeModal}
          onConfirm={() => void handleConfirmStatus()}
        />
      )}

      {/* ============================================
    REDEMPTION HISTORY MODAL
============================================ */}

      {modal.type === "redemptions" && (
        <CouponRedemptionModal
          key={modal.coupon.couponId}
          coupon={modal.coupon}
          onClose={closeModal}
        />
      )}
    </>
  );
}
